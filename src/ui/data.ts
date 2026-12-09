import type { HeroesFile, ItemsFile, MatchupsFile, PowersFile, ProfilesFile, Rules, TagsFile } from "../data/schema";
import type { GameData } from "../engine/data";
import type { z } from "zod";

/** Freshness of the data, shown in the footer. */
export interface DataMeta {
  generatedAt: string;
  wikiDate: string | null;
  officialPatch: { date: string; title: string } | null;
  license: string;
  source: string;
}

async function get<T>(file: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${file}`);
  if (!res.ok) throw new Error(`Impossible de charger data/${file} (${res.status})`);
  return (await res.json()) as T;
}

/**
 * Loads public/data/. The files are validated when they are generated
 * (npm run data:update), so they are not parsed again here: zod stays out of the bundle.
 */
export async function loadGameData(): Promise<{ data: GameData; meta: DataMeta }> {
  const [items, powers, heroes, tags, profiles, rules, matchups] = await Promise.all([
    get<z.infer<typeof ItemsFile>>("items.json"),
    get<z.infer<typeof PowersFile>>("powers.json"),
    get<z.infer<typeof HeroesFile>>("heroes.json"),
    get<z.infer<typeof TagsFile>>("tags.json"),
    get<z.infer<typeof ProfilesFile>>("profiles.json"),
    get<Rules>("rules.json"),
    get<z.infer<typeof MatchupsFile>>("matchups.json"),
  ]);
  return {
    data: { items: items.items, powers: powers.powers, heroes: heroes.heroes, tags, profiles, rules, matchups },
    meta: {
      generatedAt: items.meta.generatedAt,
      wikiDate: items.meta.patch.wiki,
      officialPatch: items.meta.patch.official,
      license: items.meta.license,
      source: items.meta.source,
    },
  };
}
