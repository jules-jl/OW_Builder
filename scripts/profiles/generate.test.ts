import { describe, expect, it } from "vitest";
import type { Hero, Item } from "../../src/data/schema";
import { abilityShares, generateProfile, statWeights, styleFromBuild } from "./generate";

const interactions: Hero["statInteractions"] = [
  { ability: "Gun", stats: ["weaponPower", "attackSpeed", "weaponLifesteal"] },
  { ability: "Alt", stats: ["weaponPower"] },
  { ability: "Bomb", stats: ["abilityPower", "cooldownReduction"] },
  { ability: "Ult", stats: ["abilityPower"] },
  { ability: "Shield", stats: [] },
];

const hero = (p: Partial<Hero> = {}): Hero => ({
  id: "h", name: "H", wikiPage: "H/Stadium", lastPatchDate: null, statInteractions: interactions, passives: [], exampleBuilds: [], ...p,
}) as Hero;

const item = (id: string, stats: string[], p: Partial<Item> = {}): Item => ({
  id, name: id, hero: null, category: "weapon", rarity: "common", cost: 1000, description: "",
  buffs: stats.map((stat) => ({ stat, label: stat, value: 10, unit: "percent" as const })), ...p,
}) as Item;

describe("abilityShares", () => {
  it("adds up to about 1, gives the first weapon most of the weapon part and the ultimate half a skill", () => {
    const s = abilityShares(interactions);
    expect(Object.values(s).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 1);
    expect(s.Gun!).toBeGreaterThan(s.Alt!);
    expect(s.Bomb!).toBeGreaterThan(s.Ult!);
    expect(s.Shield!).toBeLessThan(0.05);
  });

  it("handles a hero with weapons only and one with skills only", () => {
    expect(abilityShares([{ ability: "Gun", stats: ["weaponPower"] }])).toEqual({ Gun: 1 });
    expect(abilityShares([{ ability: "A", stats: ["abilityPower"] }, { ability: "B", stats: ["abilityPower"] }]).A!).toBeGreaterThan(0.4);
  });
});

describe("statWeights", () => {
  const shares = abilityShares(interactions);

  it("follows the weapon/ability split and the role", () => {
    const damage = statWeights(hero(), "damage", shares, []);
    const tank = statWeights(hero(), "tank", shares, []);
    expect(damage.weaponPower!).toBeGreaterThan(damage.abilityPower!);
    expect(tank.health!).toBeGreaterThan(damage.health!);
    expect(damage.negativeEffectDuration!).toBeLessThan(0);
  });

  it("zeroes a stat no ability of the hero accepts, and covers every buyable stat", () => {
    const w = statWeights(hero({ statInteractions: [{ ability: "Gun", stats: ["weaponPower"] }] }), "damage", { Gun: 1 }, ["duration", "weaponPower"]);
    expect(w.abilityPower).toBe(0);
    expect(w.attackSpeed).toBe(0);
    expect(w.maxAmmo).toBe(0);
    expect(w.duration).toBe(0);
    expect(w.weaponPower!).toBeGreaterThan(0.5);
  });
});

describe("styleFromBuild", () => {
  const items = [item("w1", ["weaponPower", "attackSpeed"], { affectedAbility: "Gun" }), item("w2", ["weaponPower"]), item("a1", ["abilityPower", "cooldownReduction"], { affectedAbility: "bomb" })];
  const profile = generateProfile(hero(), "damage", items);
  const byId = new Map(items.map((i) => [i.id, i]));
  const build = (ids: string[]) => ({ name: "Big Bomb!", description: "d", powers: ["h-p"], early: ids, late: [], flex: [] });

  it("shifts weight to weapons or abilities with the items bought, and raises the abilities they affect", () => {
    const weapons = styleFromBuild(hero(), build(["w1", "w2"]), profile, byId);
    const skills = styleFromBuild(hero(), build(["a1"]), profile, byId);
    expect(weapons.stats.weaponPower!).toBeGreaterThan(skills.stats.weaponPower!);
    expect(skills.stats.abilityPower!).toBeGreaterThan(weapons.stats.abilityPower!);
    expect(skills.abilities.Bomb!).toBeGreaterThan(profile.abilities.Bomb!);
  });

  it("keeps the build's powers, writes no matchups and names its source", () => {
    const s = styleFromBuild(hero(), build(["w1"]), profile, byId);
    expect(s.id).toBe("big-bomb");
    expect(s.powers).toEqual(["h-p"]);
    expect(s.matchups).toEqual({});
    expect(s.sources).toContain("H/Stadium");
  });

  it("leaves the base stats alone when no item says anything", () => {
    const s = styleFromBuild(hero(), build(["missing"]), profile, byId);
    expect(s.stats).toEqual({});
    expect(s.abilities).toEqual({});
  });
});

describe("generateProfile", () => {
  it("drops example-build powers that no longer exist", () => {
    const build = { name: "A", description: "", powers: ["h-old", "h-new"], early: [], late: [], flex: [] };
    expect(generateProfile(hero({ exampleBuilds: [build] }), "damage", [], new Set(["h-new"])).styles[0]!.powers).toEqual(["h-new"]);
  });

  it("applies the matchups written for a style and says where they come from", () => {
    const build = { name: "A", description: "", powers: [], early: [], late: [], flex: [] };
    const written = { sources: "", styles: { h: { a: { matchups: { flying: -0.02 }, why: "pas d'arme à distance" } } } };
    const [style, other] = generateProfile(hero({ exampleBuilds: [build, { ...build, name: "B" }] }), "damage", [], undefined, written).styles;
    expect(style!.matchups).toEqual({ flying: -0.02 });
    expect(style!.sources).toContain("pas d'arme à distance");
    expect(other!.matchups).toEqual({});
  });

  it("adds the hand-written styles after the generated ones", () => {
    const written = { id: "mine", name: "Mine", description: "", stats: {}, abilities: {}, powers: [], matchups: {}, sources: "" };
    const build = { name: "A", description: "", powers: [], early: [], late: [], flex: [] };
    const profile = generateProfile(hero({ exampleBuilds: [build] }), "damage", [], undefined, undefined, { sources: "", styles: { h: [written] } });
    expect(profile.styles.map((s) => s.id)).toEqual(["a", "mine"]);
  });

  it("is marked as not reviewed and has one style per example build", () => {
    const p = generateProfile(hero({ exampleBuilds: [{ name: "A", description: "", powers: [], early: [], late: [], flex: [] }] }), "support", []);
    expect(p.reviewed).toBe(false);
    expect(p.styles.map((s) => s.id)).toEqual(["a"]);
  });
});
