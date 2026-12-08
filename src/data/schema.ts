import { z } from "zod";

/** Shape of the JSON files in public/data/, shared by the data scripts and the app. */

export const ItemCategory = z.enum(["weapon", "ability", "survival", "gadget"]);
export const Rarity = z.enum(["common", "rare", "epic"]);

export const Buff = z.object({
  /** camelCase stat id, e.g. "weaponPower", or "duration" when scoped to an ability. */
  stat: z.string().min(1),
  /** Label as written on the wiki, without the ability prefix. */
  label: z.string().min(1),
  /** Ability the buff applies to, for "[Steel Trap] Health;;75%" style buffs. */
  ability: z.string().optional(),
  value: z.number(),
  unit: z.enum(["flat", "percent", "seconds"]),
});

export const Item = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Hero id for hero-specific items, null for general items. */
  hero: z.string().nullable(),
  category: ItemCategory,
  rarity: Rarity,
  cost: z.number().int().positive(),
  buffs: z.array(Buff),
  description: z.string(),
  details: z.string().optional(),
  affectedAbility: z.string().optional(),
  image: z.url().optional(),
});

export const Power = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  hero: z.string().min(1),
  description: z.string().min(1),
  details: z.string().optional(),
  affectedAbility: z.string().optional(),
  image: z.url().optional(),
});

export const ExampleBuild = z.object({
  name: z.string().min(1),
  description: z.string(),
  /** Power and item ids. Unknown names (removed from the game) are dropped. */
  powers: z.array(z.string()),
  early: z.array(z.string()),
  late: z.array(z.string()),
  flex: z.array(z.string()),
});

export const Hero = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  wikiPage: z.string().min(1),
  /** Date of the latest balance change listed on the hero's wiki page (YYYY-MM-DD). */
  lastPatchDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  /** Which stats each ability scales with, e.g. { ability: "Frag Launcher", stats: ["weaponPower", …] }. */
  statInteractions: z.array(z.object({ ability: z.string().min(1), stats: z.array(z.string()) })),
  /** Stadium-only passive rules ("Stadium Passive" entries). */
  passives: z.array(z.object({ name: z.string(), description: z.string() })),
  exampleBuilds: z.array(ExampleBuild),
  /** Date of the oldest official patch that changed this hero after its wiki page; null when up to date. */
  staleSince: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
});

export const DataMeta = z.object({
  generatedAt: z.string(),
  source: z.string(),
  license: z.string(),
  /** Wiki revision id of every page used, keyed by page title. */
  revisions: z.record(z.string(), z.number()),
  patch: z.object({
    /** Latest balance change date found on the wiki pages. */
    wiki: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    /** Latest official patch read when the data was generated. */
    official: z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), title: z.string() }).nullable(),
  }),
});

export const ItemsFile = z.object({ meta: DataMeta, items: z.array(Item) });
export const PowersFile = z.object({ meta: DataMeta, powers: z.array(Power) });
export const HeroesFile = z.object({ meta: DataMeta, heroes: z.array(Hero) });

export type ItemCategory = z.infer<typeof ItemCategory>;
export type Rarity = z.infer<typeof Rarity>;
export type Buff = z.infer<typeof Buff>;
export type Item = z.infer<typeof Item>;
export type Power = z.infer<typeof Power>;
export type ExampleBuild = z.infer<typeof ExampleBuild>;
export type Hero = z.infer<typeof Hero>;
export type DataMeta = z.infer<typeof DataMeta>;
