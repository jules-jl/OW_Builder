import { describe, expect, it } from "vitest";
import type { Hero, Item, Profile } from "../src/data/schema";
import { checkManualData, loadManualData, resolveItemTags } from "./manual-data";

const hero = (id: string, abilities: string[]): Hero => ({
  id,
  name: id,
  wikiPage: `${id}/Stadium`,
  lastPatchDate: null,
  statInteractions: abilities.map((ability) => ({ ability, stats: [] })),
  passives: [],
  exampleBuilds: [],
  staleSince: null,
});

const item = (id: string, heroId: string | null, stats: string[], description = ""): Item => ({
  id,
  name: id,
  hero: heroId,
  category: "weapon",
  rarity: "rare",
  cost: 4000,
  buffs: stats.map((stat) => ({ stat, label: stat, value: 5, unit: "percent" as const })),
  description,
});

const profile = (p: Partial<Profile>): Profile => ({
  hero: "junkrat",
  notes: "",
  styles: [],
  stats: { weaponPower: 0.5 },
  abilities: { "Frag Launcher": 0.6, "Concussion Mine": 0.4 },
  ...p,
});

const heroes = [hero("junkrat", ["Frag Launcher", "Concussion Mine"]), hero("ana", ["Biotic Rifle"])];
const items = [item("compensator", null, ["weaponPower"]), item("ana-thing", "ana", ["abilityPower"])];
const heroTags = {
  junkrat: { role: "damage" as const, tags: { burst: 2 as const }, provides: [] },
  ana: { role: "support" as const, tags: { healer: 3 as const }, provides: ["antiHeal" as const] },
};

describe("checkManualData", () => {
  it("accepts consistent data", () => {
    expect(checkManualData({ heroes, items, itemTagSource: {}, heroTags, profiles: [profile({})] })).toEqual({
      errors: [],
      warnings: [],
    });
  });

  it("fails on unknown heroes and abilities", () => {
    const { errors } = checkManualData({
      heroes,
      items,
      itemTagSource: {},
      heroTags: { ...heroTags, widowmaker: heroTags.ana },
      profiles: [profile({ hero: "nobody" }), profile({ abilities: { "Frag Launcher": 0.6, "Concussion Mien": 0.4 } })],
    });
    expect(errors).toEqual([
      'data/tags/heroes.json: unknown hero "widowmaker"',
      'data/profiles/nobody.json: unknown hero "nobody"',
      'data/profiles/junkrat.json: unknown ability "Concussion Mien"',
    ]);
  });

  it("warns about missing tags, shares and weights", () => {
    const { warnings } = checkManualData({
      heroes,
      items: [...items, item("power-playbook", null, ["abilityPower"])],
      itemTagSource: { removed: { tags: [], reviewed: true } },
      heroTags: { junkrat: heroTags.junkrat },
      profiles: [profile({ abilities: { "Frag Launcher": 0.6 } })],
    });
    expect(warnings).toEqual([
      'data/tags/heroes.json: no tags for "ana"',
      'data/tags/items.json: unknown item "removed" (run npm run tags:suggest)',
      'data/profiles/junkrat.json: no share for ability "Concussion Mine"',
      "data/profiles/junkrat.json: ability shares add up to 0.60, expected about 1",
      // Ana's own item does not count for Junkrat, the general one does.
      'data/profiles/junkrat.json: no weight for stat "abilityPower"',
    ]);
  });
});

describe("checkManualData: styles", () => {
  it("fails on a style with an unknown ability or another hero's power", () => {
    const style = { id: "s", name: "S", description: "", stats: {}, abilities: { Gunn: 1 }, powers: ["ana-power"], matchups: {}, sources: "" };
    const { errors } = checkManualData({
      heroes,
      items,
      powers: [{ id: "ana-power", name: "P", hero: "ana", description: "d" }],
      itemTagSource: {},
      heroTags,
      profiles: [profile({ styles: [style, style] })],
    });
    expect(errors).toEqual([
      'data/profiles/junkrat.json, style "s": unknown ability "Gunn"',
      'data/profiles/junkrat.json, style "s": "ana-power" is not a power of junkrat',
      'data/profiles/junkrat.json, style "s": unknown ability "Gunn"',
      'data/profiles/junkrat.json, style "s": "ana-power" is not a power of junkrat',
      "data/profiles/junkrat.json: duplicate style ids",
    ]);
  });
});

describe("resolveItemTags", () => {
  it("uses the file, and suggests for items it lacks", () => {
    const withText = item("cybervenom", null, [], "Dealing Ability damage applies 40% healing reduction for 2s.");
    const out = resolveItemTags([items[0]!, withText], { compensator: { tags: ["antiTank"], reviewed: true } });
    expect(out).toEqual({ tags: { compensator: ["antiTank"], cybervenom: ["antiHeal"] }, missing: ["cybervenom"] });
  });
});

describe("committed hand-written data", () => {
  it("is valid", async () => {
    const data = await loadManualData();
    expect(data.rules.modes.competitive.powerRounds).toEqual([1, 2, 4, 6]);
    expect(data.profiles.map((p) => p.hero)).toEqual(expect.arrayContaining(["junkrat", "soldier-76"]));
  });
});
