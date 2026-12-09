import type { Hero, HeroTags, Item, ItemTag, Matchups, Power, PowerTags, Profile, Rules, TagsFile } from "../data/schema";

/** Everything the engine reads, as found in public/data/. */
export interface GameData {
  items: Item[];
  powers: Power[];
  heroes: Hero[];
  tags: TagsFile;
  profiles: Record<string, Profile>;
  rules: Rules;
  /** Hero against hero ratings (resolved, symmetric). */
  matchups: Matchups;
}

/** GameData with lookups, built once. */
export interface Indexed extends GameData {
  item(id: string): Item;
  power(id: string): Power;
  hero(id: string): Hero;
  heroTags(id: string): HeroTags;
  itemTags(id: string): ItemTag[];
  powerTags(id: string): PowerTags;
}

function lookup<T extends { id: string }>(entries: T[], kind: string): (id: string) => T {
  const byId = new Map(entries.map((e) => [e.id, e]));
  return (id) => {
    const found = byId.get(id);
    if (!found) throw new Error(`Unknown ${kind} "${id}"`);
    return found;
  };
}

export function indexData(data: GameData): Indexed {
  return {
    ...data,
    item: lookup(data.items, "item"),
    power: lookup(data.powers, "power"),
    hero: lookup(data.heroes, "hero"),
    heroTags: (id) => {
      const tags = data.tags.heroes[id];
      if (!tags) throw new Error(`No tags for hero "${id}"`);
      return tags;
    },
    itemTags: (id) => data.tags.items[id] ?? [],
    powerTags: (id) => data.tags.powers[id] ?? { counters: [], adds: {} },
  };
}
