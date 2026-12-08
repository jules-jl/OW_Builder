/** Hand-written data (data/rules.json, data/tags/, data/profiles/): loading and cross-checks. */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { type Hero, HeroTags, type Item, Profile, Rules, TagsFile } from "../src/data/schema";
import { suggestItemTags } from "./tags/suggest";
import type { ItemTagsSource } from "./tags/items-file";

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
}> {
  const profileFiles = (await readdir(join(DATA_DIR, "profiles"))).filter((f) => f.endsWith(".json")).sort();
  return {
    rules: await readJson("rules.json", Rules),
    heroTags: await readJson("tags/heroes.json", z.record(z.string(), HeroTags)),
    counters: await readJson("tags/counters.json", TagsFile.shape.counters),
    profiles: await Promise.all(profileFiles.map((f) => readJson(`profiles/${f}`, Profile))),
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

/**
 * Errors make the data update fail (a typo would silently weaken the engine);
 * warnings are reported.
 */
export function checkManualData(input: {
  heroes: Hero[];
  items: Item[];
  itemTagSource: ItemTagsSource;
  heroTags: Record<string, HeroTags>;
  profiles: Profile[];
}): { errors: string[]; warnings: string[] } {
  const { heroes, items, itemTagSource, heroTags, profiles } = input;
  const errors: string[] = [];
  const warnings: string[] = [];
  const heroIds = new Set(heroes.map((h) => h.id));
  const itemIds = new Set(items.map((i) => i.id));

  for (const id of Object.keys(heroTags)) if (!heroIds.has(id)) errors.push(`data/tags/heroes.json: unknown hero "${id}"`);
  for (const h of heroes) if (!heroTags[h.id]) warnings.push(`data/tags/heroes.json: no tags for "${h.id}"`);

  for (const id of Object.keys(itemTagSource)) {
    if (!itemIds.has(id)) warnings.push(`data/tags/items.json: unknown item "${id}" (run npm run tags:suggest)`);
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

    // Unscoped stats this hero can buy, without a weight.
    const buyable = items.filter((i) => i.hero === null || i.hero === p.hero);
    const stats = new Set(buyable.flatMap((i) => i.buffs.filter((b) => !b.ability).map((b) => b.stat)));
    for (const s of stats) if (!(s in p.stats)) warnings.push(`${where}: no weight for stat "${s}"`);
  }
  return { errors, warnings };
}
