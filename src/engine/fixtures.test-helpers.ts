/** Small hand-made data set for the engine's unit tests. */
import heroesJson from "../../public/data/heroes.json";
import itemsJson from "../../public/data/items.json";
import matchupsJson from "../../public/data/matchups.json";
import powersJson from "../../public/data/powers.json";
import profilesJson from "../../public/data/profiles.json";
import rulesJson from "../../public/data/rules.json";
import tagsJson from "../../public/data/tags.json";
import { HeroesFile, type Item, ItemsFile, MatchupsFile, type Power, PowersFile, ProfilesFile, Rules, TagsFile } from "../data/schema";
import { computeNeeds } from "./context";
import { type GameData, type Indexed, indexData } from "./data";
import type { Context } from "./value";

/** The real data in public/data/. */
export function realData(): Indexed {
  return indexData({
    items: ItemsFile.parse(itemsJson).items,
    powers: PowersFile.parse(powersJson).powers,
    heroes: HeroesFile.parse(heroesJson).heroes,
    tags: TagsFile.parse(tagsJson),
    profiles: ProfilesFile.parse(profilesJson),
    rules: Rules.parse(rulesJson),
    matchups: MatchupsFile.parse(matchupsJson),
  });
}

export function item(id: string, p: Partial<Item> = {}): Item {
  return { id, name: id, hero: null, category: "weapon", rarity: "common", cost: 1000, buffs: [], description: "", ...p };
}

export function power(id: string, p: Partial<Power> = {}): Power {
  return { id, name: id, hero: "me", description: "d", ...p };
}

const hero = (id: string) => ({
  id,
  name: id.toUpperCase(),
  wikiPage: id,
  lastPatchDate: null,
  statInteractions: [],
  passives: [],
  exampleBuilds: [],
  staleSince: null,
});

/**
 * Hero "me" (weapon 60 %, ability 40 %), enemies "healer" (healer 3) and "tank"
 * (armor 2, role tank), ally "ana" (provides antiHeal).
 */
export function fixture(extra: { items?: Item[]; powers?: Power[] } = {}): GameData {
  const rules = Rules.parse(rulesJson);
  return {
    items: extra.items ?? [],
    powers: extra.powers ?? [],
    heroes: [hero("me"), hero("healer"), hero("tank"), hero("ana"), hero("other")],
    tags: {
      items: {},
      powers: {},
      heroes: {
        me: { role: "damage", tags: {}, provides: [] },
        healer: { role: "support", tags: { healer: 3 }, provides: [] },
        tank: { role: "tank", tags: { armor: 2 }, provides: [] },
        ana: { role: "support", tags: { healer: 3 }, provides: ["antiHeal"] },
        other: { role: "damage", tags: {}, provides: [] },
      },
      counters: { healer: { antiHeal: 1 }, armor: { antiArmor: 1 }, tank: { antiTank: 1 } },
    },
    profiles: {
      me: {
        hero: "me",
        notes: "",
        stats: { weaponPower: 0.6, abilityPower: 0.4, health: 0.1 },
        abilities: { Gun: 0.6, Grenade: 0.4 },
        styles: [],
      },
    },
    rules,
    matchups: {},
  };
}

export function withTags(data: GameData, tags: Record<string, GameData["tags"]["items"][string]>): GameData {
  return { ...data, tags: { ...data.tags, items: { ...data.tags.items, ...tags } } };
}

export function context(data: GameData, enemies: string[] = [], allies: string[] = []): Context {
  const indexed = indexData(data);
  return {
    data: indexed,
    hero: "me",
    profile: data.profiles.me!,
    style: null,
    needs: computeNeeds(indexed, { hero: "me", enemies, allies }),
    healsAllies: false,
  };
}
