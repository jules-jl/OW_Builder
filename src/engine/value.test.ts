import { describe, expect, it } from "vitest";
import { TUNING } from "./constants";
import { computeNeeds } from "./context";
import { indexData } from "./data";
import { context, fixture, item, power, withTags } from "./fixtures.test-helpers";
import { buildValue, itemBaseValue } from "./value";

const pct = (stat: string, value: number, ability?: string) => ({
  stat,
  label: stat,
  value,
  unit: "percent" as const,
  ...(ability ? { ability } : {}),
});

describe("computeNeeds", () => {
  it("adds enemy tag levels × counter weights, and roles once per enemy", () => {
    const data = indexData(fixture());
    expect(computeNeeds(data, { hero: "me", enemies: ["healer", "tank"] })).toEqual({
      antiHeal: { amount: 3, enemies: ["healer"], coveredBy: [] },
      antiArmor: { amount: 2, enemies: ["tank"], coveredBy: [] },
      antiTank: { amount: 1, enemies: ["tank"], coveredBy: [] },
    });
  });

  it("lowers a need an ally already covers", () => {
    const data = indexData(fixture());
    const needs = computeNeeds(data, { hero: "me", enemies: ["healer"], allies: ["ana"] });
    expect(needs.antiHeal).toEqual({ amount: 3 * TUNING.allyCoverFactor, enemies: ["healer"], coveredBy: ["ana"] });
  });
});

describe("itemBaseValue with a style build", () => {
  const style = {
    id: "s",
    name: "S",
    description: "",
    stats: {},
    abilities: {},
    powers: [],
    matchups: {},
    build: { early: ["a"], late: ["b"], flex: ["c"] },
    sources: "",
  };
  const base = context(fixture());
  const bonus = (id: string, ctx = { ...base, style }) =>
    itemBaseValue(ctx, item(id, { cost: 4000 }), []).reasons.filter((r) => r.kind === "styleBuild");

  it("adds points per 1000 credits to the items of the build, by phase", () => {
    expect(bonus("a")).toEqual([{ kind: "styleBuild", style: "S", phase: "early", points: 4 * TUNING.styleBuild.early }]);
    expect(bonus("c")).toEqual([{ kind: "styleBuild", style: "S", phase: "flex", points: 4 * TUNING.styleBuild.flex }]);
    expect(bonus("other")).toEqual([]);
    expect(bonus("a", { ...base, style: null as never })).toEqual([]);
  });

  it("counts the late items only from the second half of the game", () => {
    const at = (round: number) => ({ ...base, style, timing: { round, rounds: 7 } });
    expect(bonus("b", at(3))).toEqual([]);
    expect(bonus("b", at(4))).toHaveLength(1);
    expect(bonus("a", at(1))).toHaveLength(1);
  });
});

describe("itemBaseValue", () => {
  it("weights stats with the profile, scoped buffs with the ability share", () => {
    const ctx = context(fixture());
    const v = itemBaseValue(ctx, item("x", { buffs: [pct("weaponPower", 5), pct("bounce", 20, "Gun")] }), []);
    expect(v.points).toBeCloseTo(5 * 0.6 + 20 * 0.6 * TUNING.scopedBuffFactor);
  });

  it("ignores stats the profile does not weight", () => {
    const ctx = context(fixture());
    expect(itemBaseValue(ctx, item("x", { buffs: [pct("criticalDamage", 15)] }), []).points).toBe(0);
  });

  it("values effects by rarity, less for general items", () => {
    const ctx = context(fixture());
    const general = itemBaseValue(ctx, item("g", { rarity: "epic", description: "effect" }), []);
    const own = itemBaseValue(ctx, item("h", { hero: "me", rarity: "epic", description: "effect" }), []);
    expect(general.points).toBeCloseTo(TUNING.effectPoints.epic * TUNING.generalEffectFactor);
    expect(own.points).toBeCloseTo(TUNING.effectPoints.epic);
  });

  it("gives no effect value to healing items for a hero that does not heal", () => {
    const data = withTags(fixture(), { nano: ["requiresHealing"] });
    const nano = item("nano", { description: "After healing an ally…" });
    expect(itemBaseValue(context(data), nano, []).points).toBe(0);
    expect(itemBaseValue({ ...context(data), healsAllies: true }, nano, []).points).toBeGreaterThan(0);
  });

  it("adds a synergy with a held power on the same ability", () => {
    const ctx = context(fixture());
    const x = item("x", { affectedAbility: "Grenade" });
    const v = itemBaseValue(ctx, x, [power("p", { affectedAbility: "Grenade" }), power("q", { affectedAbility: "Gun" })]);
    expect(v.reasons).toEqual([{ kind: "synergy", power: "p", ability: "Grenade", points: TUNING.powerSynergyPoints }]);
  });
});

describe("buildValue", () => {
  const items = [
    item("venom", { rarity: "epic", cost: 10000, buffs: [pct("abilityPower", 10)] }),
    item("snippet", { rarity: "rare", cost: 4000 }),
    item("plain", { buffs: [pct("weaponPower", 5)] }),
  ];
  const data = withTags(fixture({ items }), { venom: ["antiHeal"], snippet: ["antiHeal"] });

  it("adds counter points scaled by rarity, only when the enemy calls for them", () => {
    const vsHealer = buildValue(context(data, ["healer"]), ["venom"], []);
    const vsNobody = buildValue(context(data, ["other"]), ["venom"], []);
    expect(vsHealer.total - vsNobody.total).toBeCloseTo(3 * TUNING.counterStrength.epic);
    expect(vsHealer.items.get("venom")!.reasons).toContainEqual({
      kind: "counter",
      tag: "antiHeal",
      enemies: ["healer"],
      coveredBy: [],
      points: 3,
    });
  });

  it("gives a second item covering the same need only a share of the points", () => {
    const ctx = context(data, ["healer"]);
    const both = buildValue(ctx, ["venom", "snippet"], []);
    const snippet = both.items.get("snippet")!;
    expect(snippet.points).toBeCloseTo(3 * TUNING.counterStrength.rare * TUNING.extraCoverFactor);
  });

  it("is lower when an ally covers the need", () => {
    const alone = buildValue(context(data, ["healer"]), ["venom"], []).total;
    const withAna = buildValue(context(data, ["healer"], ["ana"]), ["venom"], []).total;
    expect(withAna).toBeLessThan(alone);
  });
});
