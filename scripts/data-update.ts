/**
 * Builds public/data/{items,powers,heroes}.json from the Overwatch Fandom wiki.
 *
 *   npm run data:update              # uses data/raw/ cache when present
 *   npm run data:update -- --refresh # fetches every page again
 */
import { mkdir, writeFile } from "node:fs/promises";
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
} from "../src/data/schema";
import { applyOverrides, loadOverrides } from "./overrides";
import { type CachedPage, fetchPage, listCategory } from "./wiki/client";
import {
  lastPatchDate,
  parseAbilityPage,
  parseExampleBuilds,
  parseStatInteractions,
  slugify,
} from "./wiki/stadium";

const OUT_DIR = join(import.meta.dirname, "..", "public", "data");
const ITEMS_PAGE = "Stadium/Items";
const HERO_CATEGORY = "Stadium_hero_pages";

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

async function writeJson<T>(file: string, schema: z.ZodType<T>, data: T): Promise<void> {
  const parsed = schema.parse(data);
  await writeFile(join(OUT_DIR, file), JSON.stringify(parsed, null, 2) + "\n");
}

async function main(): Promise<void> {
  const opts = { refresh: process.argv.includes("--refresh") };

  const heroTitles = (await listCategory(HERO_CATEGORY, opts)).filter((t) => t.endsWith("/Stadium"));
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
  const heroes: Hero[] = [];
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

  let finalItems = items;
  let finalPowers = powers;
  for (const o of await loadOverrides()) {
    finalItems = applyOverrides(finalItems, o.items, "item");
    finalPowers = applyOverrides(finalPowers, o.powers, "power");
  }
  warnings.push(...priceWarnings(finalItems));

  const meta: DataMeta = {
    generatedAt: pages.map((p) => p.fetchedAt).sort().at(-1)!,
    source: "https://overwatch.fandom.com/wiki/Stadium",
    license: "CC BY-SA 3.0 — Overwatch Wiki contributors (overwatch.fandom.com)",
    revisions: Object.fromEntries(pages.map((p) => [p.title, p.revid])),
  };

  await mkdir(OUT_DIR, { recursive: true });
  await writeJson("items.json", ItemsFile, { meta, items: finalItems });
  await writeJson("powers.json", PowersFile, { meta, powers: finalPowers });
  await writeJson("heroes.json", HeroesFile, { meta, heroes });

  for (const w of warnings) console.warn(`warning: ${w}`);
  console.log(`${heroes.length} heroes, ${finalPowers.length} powers, ${finalItems.length} items written to public/data/`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
