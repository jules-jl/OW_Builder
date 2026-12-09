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
  image: z.string().min(1).optional(),
});

export const Power = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  hero: z.string().min(1),
  description: z.string().min(1),
  details: z.string().optional(),
  affectedAbility: z.string().optional(),
  image: z.string().min(1).optional(),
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
  /** Portrait, downloaded to /icons. */
  image: z.string().min(1).optional(),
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

// ---------------------------------------------------------------------------
// Rules, tags and profiles (hand-written in data/, copied to public/data/).

const ModeRules = z.object({
  maxRounds: z.number().int().positive(),
  winsNeeded: z.number().int().positive(),
  /** Rounds at which a power slot unlocks. */
  powerRounds: z.array(z.number().int().positive()),
  /** Cash granted at the end of round 1, 2, …; the last value repeats. */
  roundCompletionCash: z.array(z.number().int().nonnegative()).min(1),
  /** Estimated cash earned during a round from damage, healing and eliminations. */
  estimatedPerformanceCash: z.number().nonnegative(),
  /** Most heroes of each role in a team (the tank is required). */
  roleLimits: z.object({ tank: z.number().int().positive(), damage: z.number().int().positive(), support: z.number().int().positive() }),
});

export const Rules = z.object({
  startingCash: z.number().int().nonnegative(),
  maxItems: z.number().int().positive(),
  maxGadgets: z.number().int().nonnegative(),
  maxPowers: z.number().int().positive(),
  /** Share of the price given back when selling. */
  sellRefund: z.number().min(0).max(1),
  mvpBonus: z.number().int().nonnegative(),
  bonusHealth: z.object({
    cashPerHealth: z.object({ tank: z.number().positive(), damage: z.number().positive(), support: z.number().positive() }),
    max: z.number().nonnegative(),
  }),
  modes: z.object({ quickplay: ModeRules, competitive: ModeRules }),
  /** Where each value comes from, keyed by its path. */
  sources: z.record(z.string(), z.string()),
  /** Values still to be checked in game. */
  verify: z.array(z.string()),
});

/** What an item is good against (or requires). */
export const ItemTag = z.enum([
  "antiHeal",
  "antiOverhealth",
  "antiArmor",
  "antiShield",
  "antiBarrier",
  "antiAir",
  "antiDive",
  "crowdControl",
  "antiCC",
  "antiBurst",
  "antiCrit",
  "antiTank",
  /** Only useful to a hero that heals allies. */
  "requiresHealing",
]);

/** What an enemy hero brings, rated 1 (a bit) to 3 (a lot). */
export const HeroTag = z.enum([
  "healer",
  "selfSustain",
  "overhealth",
  "armor",
  "shields",
  "barrier",
  "deployables",
  "flying",
  "dive",
  "mobile",
  "melee",
  "cc",
  "burst",
  "crit",
  /** Threatens from far away (hitscan, snipers, poke). */
  "longRange",
  /** Kills with ability damage that needs little aim (Juno, Moira with ability power). */
  "abilityDamage",
]);

export const Role = z.enum(["tank", "damage", "support"]);

export const HeroTags = z.object({
  role: Role,
  tags: z.partialRecord(HeroTag, z.number().int().min(1).max(3)),
  /** Counters the hero's kit already provides to its team (Ana's grenade → antiHeal). */
  provides: z.array(ItemTag),
});

/** Tag levels a power adds to its hero (an enemy's power can make them heal more, fly…). */
export const HeroTagLevels = z.partialRecord(HeroTag, z.number().int().min(1).max(3));

export const PowerTags = z.object({
  /** What the power counters, like item tags (Zip Grease → antiAir). */
  counters: z.array(ItemTag),
  /** What the power adds to its hero, used when an enemy has taken it. */
  adds: HeroTagLevels,
});

export const TagsFile = z.object({
  items: z.record(z.string(), z.array(ItemTag)),
  powers: z.record(z.string(), PowerTags),
  heroes: z.record(z.string(), HeroTags),
  /**
   * How much each enemy tag (per level) or enemy role (once per hero) raises the
   * value of items with an item tag.
   */
  counters: z.partialRecord(z.enum([...HeroTag.options, ...Role.options]), z.partialRecord(ItemTag, z.number().positive())),
});

/**
 * How much a hero gains from each stat, in "% of overall effectiveness" per unit:
 * weaponPower 0.6 means +1% Weapon Power ≈ +0.6% effectiveness.
 */
/**
 * A way to play the hero (Junkrat: grenades, mines or traps). It overrides some
 * stat weights and ability shares, prefers some powers, and fares better or worse
 * against some enemy tags.
 */
export const Style = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  stats: z.record(z.string(), z.number()).default({}),
  abilities: z.record(z.string(), z.number().min(0).max(1)).default({}),
  /** Power ids that make the style. */
  powers: z.array(z.string()),
  /** Change of effectiveness per enemy tag level: barrier -0.02 means each barrier level costs 2 %. */
  matchups: z.partialRecord(HeroTag, z.number()),
  /**
   * 0 to 1: how much the style trades staying power for damage dealt fast (fights end quickly).
   * Damage stats weigh more, survival and lifesteal weigh less (see TUNING.burst).
   */
  burst: z.number().min(0).max(1).optional(),
  /** Items of the build the style is played with: the planner favours them, ordered by what the build says. */
  build: z.object({ early: z.array(z.string()), late: z.array(z.string()), flex: z.array(z.string()) }).optional(),
  /** Where the matchups come from. */
  sources: z.string(),
});

export const Profile = z.object({
  hero: z.string().min(1),
  notes: z.string(),
  /** False for a profile generated by npm run profiles:generate and not read yet; absent means reviewed. */
  reviewed: z.boolean().optional(),
  /** Weight per unit of each stat id. Negative for stats whose buffs are negative numbers (negativeEffectDuration: -40). */
  stats: z.record(z.string(), z.number()),
  /** Share of the hero's impact coming from each ability, for buffs scoped to one ability. */
  abilities: z.record(z.string(), z.number().min(0).max(1)),
  /** Ways to play the hero; the engine plans each one and keeps the best. */
  styles: z.array(Style).default([]),
});

export type Rules = z.infer<typeof Rules>;
export type ItemTag = z.infer<typeof ItemTag>;
export type HeroTag = z.infer<typeof HeroTag>;
export type Role = z.infer<typeof Role>;
export type HeroTags = z.infer<typeof HeroTags>;
export type TagsFile = z.infer<typeof TagsFile>;
export type Profile = z.infer<typeof Profile>;
export type Style = z.infer<typeof Style>;
export type PowerTags = z.infer<typeof PowerTags>;
export type HeroTagLevels = z.infer<typeof HeroTagLevels>;

/** public/data/profiles.json, keyed by hero id. */
export const ProfilesFile = z.record(z.string(), Profile);

/** data/matchups.json, written by hand from Counterwatch's Stadium pages. */
export const MatchupsSource = z.object({
  sources: z.string(),
  convention: z.string(),
  /** Pairs [a, b] only one of the two pages reports and the other contradicts: their rating counts for half. */
  unreliable: z.array(z.tuple([z.string(), z.string()])),
  verify: z.array(z.string()),
  ratings: z.record(z.string(), z.record(z.string(), z.number())),
});

/**
 * public/data/matchups.json, resolved and symmetric: matchups[hero][enemy] is positive when the enemy
 * counters the hero (about -20 to +20, 0 when unknown), and matchups[enemy][hero] is its opposite.
 */
export const MatchupsFile = z.record(z.string(), z.record(z.string(), z.number()));

export type MatchupsSource = z.infer<typeof MatchupsSource>;
export type Matchups = z.infer<typeof MatchupsFile>;

/** data/style-matchups.json: matchups of the styles npm run profiles:generate writes, kept apart so regenerating does not lose them. */
export const StyleMatchupsFile = z.object({
  sources: z.string(),
  /** hero id → style id → matchups, with a short reason. */
  styles: z.record(z.string(), z.record(z.string(), z.object({ matchups: z.partialRecord(HeroTag, z.number()), why: z.string(), burst: z.number().min(0).max(1).optional() }))),
});
export type StyleMatchupsFile = z.infer<typeof StyleMatchupsFile>;

/** data/custom-styles.json: styles written by hand, added to the ones generated from the wiki's example builds. */
export const CustomStylesFile = z.object({ sources: z.string(), styles: z.record(z.string(), z.array(Style)) });
export type CustomStylesFile = z.infer<typeof CustomStylesFile>;
