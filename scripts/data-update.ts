/**
 * Builds public/data/{items,powers,heroes}.json from the Overwatch Fandom wiki,
 * applies data/overrides/, and compares the wiki with the official patch notes
 * (data/reports/stale.md). Also validates and copies the hand-written rules, tags
 * and profiles (data/rules.json, data/tags/, data/profiles/).
 *
 *   npm run data:update              # uses data/raw/ cache when present
 *   npm run data:update -- --refresh # fetches every page again
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { z } from "zod";
import {
  type DataMeta,
  type Hero,
  HeroesFile,
  type Item,
  ItemsFile,
  type Power,
  PowersFile,
  MatchupsFile,
  ProfilesFile,
  Rules,
  TagsFile,
} from "../src/data/schema";
import { checkMatchups, resolveMatchups } from "./matchups";
import { checkManualData, loadManualData, resolveItemTags, resolvePowerTags } from "./manual-data";
import { loadItemTags } from "./tags/items-file";
import { loadPowerTags } from "./tags/powers-file";
import { applyAllOverrides, loadOverrides, overrideRefs } from "./overrides";
import { fetchMonth, monthRange, monthUrl } from "./patchnotes/client";
import { type PatchNote, parsePatchNotes } from "./patchnotes/parse";
import { analyzeStaleness, renderStaleReport } from "./patchnotes/stale";
import { type CachedPage, downloadIcons, fetchPage, listCategory, listEmbeddedIn } from "./wiki/client";
import {
  fileOfImageUrl,
  heroIconFile,
  lastPatchDate,
  parseAbilityPage,
  parseExampleBuilds,
  parseStatInteractions,
  slugify,
} from "./wiki/stadium";

const OUT_DIR = join(import.meta.dirname, "..", "public", "data");
const ICON_DIR = join(import.meta.dirname, "..", "public", "icons");
const REPORT_FILE = join(import.meta.dirname, "..", "data", "reports", "stale.md");
const ITEMS_PAGE = "Stadium/Items";
const HERO_CATEGORY = "Stadium_hero_pages";
const HERO_TEMPLATE = "StadiumAbilityInteractions/header";

/** Usual price range of each rarity; outliers are reported, they may be wiki typos. */
const PRICE_RANGE: Record<Item["rarity"], [number, number]> = {
  common: [500, 2500],
  rare: [3000, 7000],
  epic: [7000, 15000],
};

function priceWarnings(items: Item[]): string[] {
  return items.flatMap((item) => {
    const range = PRICE_RANGE[item.rarity];
    if (!range) return [];
    const [min, max] = range;
    return item.cost < min || item.cost > max
      ? [`${item.id}: ${item.rarity} item costs ${item.cost} (usual ${min}-${max}), check in game`]
      : [];
  });
}

function ensureUniqueIds(entries: { id: string; name: string; hero: string | null }[], kind: string): void {
  const seen = new Map<string, string>();
  for (const e of entries) {
    const other = seen.get(e.id);
    if (other) throw new Error(`Duplicate ${kind} id "${e.id}" (${other} and ${e.hero ?? "general"}/${e.name})`);
    seen.set(e.id, `${e.hero ?? "general"}/${e.name}`);
  }
}

function uniqueById<T extends { id: string }>(entries: T[]): T[] {
  return [...new Map(entries.map((e) => [e.id, e])).values()];
}

async function writeJson<T>(file: string, schema: z.ZodType<T>, data: T): Promise<void> {
  const parsed = schema.parse(data);
  await writeFile(join(OUT_DIR, file), JSON.stringify(parsed, null, 2) + "\n");
}

async function main(): Promise<void> {
  const opts = { refresh: process.argv.includes("--refresh") };
  const now = new Date();

  // Some hero pages miss the category (Ramattra did), so pages using the stat table template count too.
  const heroTitles = [
    ...new Set([...(await listCategory(HERO_CATEGORY, opts)), ...(await listEmbeddedIn(HERO_TEMPLATE, opts))]),
  ]
    .filter((t) => t.endsWith("/Stadium"))
    .sort();
  const pages: CachedPage[] = [];
  for (const title of [ITEMS_PAGE, ...heroTitles]) {
    pages.push(await fetchPage(title, opts));
    process.stdout.write(".");
  }
  process.stdout.write("\n");

  const [itemsPage, ...heroPages] = pages as [CachedPage, ...CachedPage[]];
  const general = parseAbilityPage(itemsPage.wikitext, null);
  const items: Item[] = [...general.items];
  const powers: Power[] = [];
  const heroes: Omit<Hero, "staleSince">[] = [];
  const warnings: string[] = [];

  for (const page of heroPages) {
    const name = page.title.replace(/\/Stadium$/, "");
    const id = slugify(name);
    const content = parseAbilityPage(page.wikitext, id);
    items.push(...content.items);
    powers.push(...content.powers);

    const known = new Map<string, string>();
    for (const e of [...general.items, ...content.items, ...content.powers]) known.set(e.name.toLowerCase(), e.id);
    const removed = new Set([...general.removed, ...content.removed].map((n) => n.toLowerCase()));

    heroes.push({
      id,
      name,
      wikiPage: page.title,
      lastPatchDate: lastPatchDate(page.wikitext),
      statInteractions: parseStatInteractions(page.wikitext),
      passives: content.passives,
      exampleBuilds: parseExampleBuilds(page.wikitext, (n) => {
        const found = known.get(n.toLowerCase());
        if (!found && !removed.has(n.toLowerCase())) warnings.push(`${name}: example build entry "${n}" not found`);
        return found ?? null;
      }),
    });

    if (content.powers.length === 0) warnings.push(`${name}: no powers found`);
  }

  ensureUniqueIds(items, "item");
  ensureUniqueIds(powers, "power");

  const overrides = await loadOverrides();
  const final = applyAllOverrides(overrides, { items, powers });
  let finalItems = final.items;
  let finalPowers = final.powers;
  warnings.push(...final.warnings, ...priceWarnings(finalItems));

  // Official patch notes, from the month of the oldest wiki update to now.
  const itemsPageDate = lastPatchDate(itemsPage.wikitext);
  const wikiDates = [itemsPageDate, ...heroes.map((h) => h.lastPatchDate)].filter((d): d is string => !!d).sort();
  const patches: PatchNote[] = [];
  for (const month of monthRange((wikiDates[0] ?? "2025-04").slice(0, 7), now.toISOString().slice(0, 7))) {
    patches.push(...parsePatchNotes(await fetchMonth(month, { refresh: opts.refresh, now }), monthUrl(month)));
  }
  const report = analyzeStaleness({
    patches,
    heroes,
    // Wiki entries, even those an override removes, plus the entries overrides add.
    entities: [
      ...uniqueById([...items, ...finalItems]).map((i) => ({ ...i, kind: "item" as const })),
      ...uniqueById([...powers, ...finalPowers]).map((p) => ({ ...p, kind: "power" as const })),
    ],
    itemsPageDate,
    overrides: overrideRefs(overrides),
  });
  await mkdir(join(REPORT_FILE, ".."), { recursive: true });
  await writeFile(REPORT_FILE, renderStaleReport(report, now.toISOString()));

  const meta: DataMeta = {
    generatedAt: pages.map((p) => p.fetchedAt).sort().at(-1)!,
    source: "https://overwatch.fandom.com/wiki/Stadium",
    license: "CC BY-SA 3.0 — Overwatch Wiki contributors (overwatch.fandom.com)",
    revisions: Object.fromEntries(pages.map((p) => [p.title, p.revid])),
    patch: { wiki: wikiDates.at(-1) ?? null, official: report.latestPatch },
  };

  // Icons: downloaded to public/icons; entries whose file the wiki does not have lose their icon.
  const files = [...finalItems, ...finalPowers].map((e) => fileOfImageUrl(e.image)).filter((f): f is string => f !== null);
  const heroFiles = new Map(heroes.map((h) => [h.id, heroIconFile(h.id, h.name)]));
  const present = await downloadIcons([...files, ...heroFiles.values()], ICON_DIR, opts);
  const withIcon = <T extends { image?: string }>(e: T): T => {
    const file = fileOfImageUrl(e.image);
    if (file === null) return e;
    const { image: _old, ...rest } = e;
    return (present.has(file) ? { ...rest, image: `/icons/${file}` } : rest) as T;
  };
  finalItems = finalItems.map(withIcon);
  finalPowers = finalPowers.map(withIcon);
  const missingIcons = files.filter((f) => !present.has(f)).length;
  if (missingIcons) warnings.push(`${missingIcons} icons not found on the wiki`);

  const finalIds = new Set([...finalItems, ...finalPowers].map((e) => e.id));
  await mkdir(OUT_DIR, { recursive: true });
  await writeJson("items.json", ItemsFile, { meta, items: finalItems });
  await writeJson("powers.json", PowersFile, { meta, powers: finalPowers });
  await writeJson("heroes.json", HeroesFile, {
    meta,
    heroes: heroes.map((h) => ({
      ...h,
      // Overrides may remove entries the wiki's example builds still list.
      exampleBuilds: h.exampleBuilds.map((b) => ({
        ...b,
        powers: b.powers.filter((id) => finalIds.has(id)),
        early: b.early.filter((id) => finalIds.has(id)),
        late: b.late.filter((id) => finalIds.has(id)),
        flex: b.flex.filter((id) => finalIds.has(id)),
      })),
      staleSince: report.staleSince[h.id] ?? null,
      ...(present.has(heroFiles.get(h.id)!) ? { image: `/icons/${heroFiles.get(h.id)}` } : {}),
    })),
  });

  // Hand-written data, checked against the generated data.
  const manual = await loadManualData();
  const itemTagSource = await loadItemTags();
  const powerTagSource = await loadPowerTags();
  const finalHeroes = HeroesFile.parse(JSON.parse(await readFile(join(OUT_DIR, "heroes.json"), "utf8"))).heroes;
  const checks = checkManualData({
    heroes: finalHeroes,
    items: finalItems,
    powers: finalPowers,
    itemTagSource,
    powerTagSource,
    heroTags: manual.heroTags,
    profiles: manual.profiles,
  });
  const matchupChecks = checkMatchups(manual.matchups, finalHeroes.map((h) => h.id));
  const errors = [...checks.errors, ...matchupChecks.errors];
  if (errors.length) throw new Error(errors.join("\n"));
  warnings.push(...checks.warnings, ...matchupChecks.warnings);
  const itemTags = resolveItemTags(finalItems, itemTagSource);
  if (itemTags.missing.length) {
    warnings.push(`${itemTags.missing.length} items have no entry in data/tags/items.json (run npm run tags:suggest)`);
  }
  await writeJson("rules.json", Rules, manual.rules);
  const powerTags = resolvePowerTags(finalPowers, powerTagSource);
  if (powerTags.missing.length) {
    warnings.push(`${powerTags.missing.length} powers have no entry in data/tags/powers.json (run npm run tags:suggest)`);
  }
  await writeJson("tags.json", TagsFile, {
    items: itemTags.tags,
    powers: powerTags.tags,
    heroes: manual.heroTags,
    counters: manual.counters,
  });
  await writeJson("matchups.json", MatchupsFile, resolveMatchups(manual.matchups));
  await writeJson("profiles.json", ProfilesFile, Object.fromEntries(manual.profiles.map((p) => [p.hero, p])));

  for (const w of warnings) console.warn(`warning: ${w}`);
  console.log(`${heroes.length} heroes, ${finalPowers.length} powers, ${finalItems.length} items written to public/data/`);
  const staleCount = Object.keys(report.staleSince).length;
  console.log(
    `Patch notes up to ${report.latestPatch?.date ?? "?"}: ${staleCount} heroes behind the wiki, ` +
      `${report.unknownHeroes.length} heroes missing from it. See data/reports/stale.md`,
  );
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
