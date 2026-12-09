/** Hand-written data (data/rules.json, data/tags/, data/profiles/): loading and cross-checks. */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { type Hero, HeroTags, type Item, MatchupsSource, type Power, Profile, Rules, TagsFile } from "../src/data/schema";
import { suggestItemTags, suggestPowerTags } from "./tags/suggest";
import type { ItemTagsSource } from "./tags/items-file";
import type { PowerTagsSource } from "./tags/powers-file";

const DATA_DIR = join(import.meta.dirname, "..", "data");

async function readJson<T>(file: string, schema: z.ZodType<T>): Promise<T> {
  try {
    return schema.parse(JSON.parse(await readFile(join(DATA_DIR, file), "utf8")));
  } catch (e) {
    throw new Error(`data/${file}: ${(e as Error).message}`);
  }
}

export async function loadManualData(): Promise<{
  rules: Rules;
  heroTags: Record<string, HeroTags>;
  counters: TagsFile["counters"];
  profiles: Profile[];
  matchups: MatchupsSource;
}> {
  const profileFiles = (await readdir(join(DATA_DIR, "profiles"))).filter((f) => f.endsWith(".json")).sort();
  return {
    rules: await readJson("rules.json", Rules),
    heroTags: await readJson("tags/heroes.json", z.record(z.string(), HeroTags)),
    counters: await readJson("tags/counters.json", TagsFile.shape.counters),
    profiles: await Promise.all(profileFiles.map((f) => readJson(`profiles/${f}`, Profile))),
    matchups: await readJson("matchups.json", MatchupsSource),
  };
}

/** Item tags for the app: reviewed or suggested tags from the file, a fresh suggestion for items it lacks. */
export function resolveItemTags(items: Item[], source: ItemTagsSource): { tags: TagsFile["items"]; missing: string[] } {
  const tags: TagsFile["items"] = {};
  const missing: string[] = [];
  for (const item of items) {
    const entry = source[item.id];
    if (!entry) missing.push(item.id);
    tags[item.id] = entry ? entry.tags : suggestItemTags(item);
  }
  return { tags, missing };
}

/** Power tags for the app: the file's, or a fresh suggestion for powers it lacks. */
export function resolvePowerTags(powers: Power[], source: PowerTagsSource): { tags: TagsFile["powers"]; missing: string[] } {
  const tags: TagsFile["powers"] = {};
  const missing: string[] = [];
  for (const power of powers) {
    const entry = source[power.id];
    if (!entry) missing.push(power.id);
    tags[power.id] = entry ? { counters: entry.counters, adds: entry.adds } : suggestPowerTags(power);
  }
  return { tags, missing };
}

/**
 * Errors make the data update fail (a typo would silently weaken the engine);
 * warnings are reported.
 */
export function checkManualData(input: {
  heroes: Hero[];
  items: Item[];
  powers?: Power[];
  itemTagSource: ItemTagsSource;
  powerTagSource?: PowerTagsSource;
  heroTags: Record<string, HeroTags>;
  profiles: Profile[];
}): { errors: string[]; warnings: string[] } {
  const { heroes, items, itemTagSource, heroTags, profiles, powers = [], powerTagSource = {} } = input;
  const errors: string[] = [];
  const warnings: string[] = [];
  const heroIds = new Set(heroes.map((h) => h.id));
  const itemIds = new Set(items.map((i) => i.id));

  for (const id of Object.keys(heroTags)) if (!heroIds.has(id)) errors.push(`data/tags/heroes.json: unknown hero "${id}"`);
  for (const h of heroes) if (!heroTags[h.id]) warnings.push(`data/tags/heroes.json: no tags for "${h.id}"`);

  for (const id of Object.keys(itemTagSource)) {
    if (!itemIds.has(id)) warnings.push(`data/tags/items.json: unknown item "${id}" (run npm run tags:suggest)`);
  }

  const powerIds = new Set(powers.map((p) => p.id));
  for (const id of Object.keys(powerTagSource)) {
    if (!powerIds.has(id)) warnings.push(`data/tags/powers.json: unknown power "${id}" (run npm run tags:suggest)`);
  }

  const seen = new Set<string>();
  for (const p of profiles) {
    const where = `data/profiles/${p.hero}.json`;
    const hero = heroes.find((h) => h.id === p.hero);
    if (!hero) {
      errors.push(`${where}: unknown hero "${p.hero}"`);
      continue;
    }
    if (seen.has(p.hero)) errors.push(`${where}: duplicate profile`);
    seen.add(p.hero);

    const abilities = new Set(hero.statInteractions.map((s) => s.ability));
    for (const a of Object.keys(p.abilities)) if (!abilities.has(a)) errors.push(`${where}: unknown ability "${a}"`);
    for (const a of abilities) if (!(a in p.abilities)) warnings.push(`${where}: no share for ability "${a}"`);
    const share = Object.values(p.abilities).reduce((sum, v) => sum + v, 0);
    if (Math.abs(share - 1) > 0.05) warnings.push(`${where}: ability shares add up to ${share.toFixed(2)}, expected about 1`);

    for (const style of p.styles) {
      const at = `${where}, style "${style.id}"`;
      for (const a of Object.keys(style.abilities)) if (!abilities.has(a)) errors.push(`${at}: unknown ability "${a}"`);
      for (const id of style.powers) {
        const power = powers.find((x) => x.id === id);
        if (!power || power.hero !== p.hero) errors.push(`${at}: "${id}" is not a power of ${p.hero}`);
      }
    }
    if (new Set(p.styles.map((s) => s.id)).size !== p.styles.length) errors.push(`${where}: duplicate style ids`);

    // Unscoped stats this hero can buy, without a weight.
    const buyable = items.filter((i) => i.hero === null || i.hero === p.hero);
    const stats = new Set(buyable.flatMap((i) => i.buffs.filter((b) => !b.ability).map((b) => b.stat)));
    for (const s of stats) if (!(s in p.stats)) warnings.push(`${where}: no weight for stat "${s}"`);
  }
  return { errors, warnings };
}
