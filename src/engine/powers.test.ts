import { describe, expect, it } from "vitest";
import { TUNING } from "./constants";
import { context, fixture, power } from "./fixtures.test-helpers";
import { choosePowers, powerValue } from "./powers";

const powers = [
  power("gun-a", { affectedAbility: "Gun" }),
  power("gun-b", { affectedAbility: "Gun" }),
  power("nade", { affectedAbility: "Grenade" }),
  power("odd", { affectedAbility: "Unknown" }),
  power("not-mine", { hero: "tank", affectedAbility: "Gun" }),
];

describe("powerValue", () => {
  it("follows the share of the affected ability, and example builds", () => {
    const data = fixture({ powers });
    data.heroes[0]!.exampleBuilds = [{ name: "Grenadier", description: "", powers: ["nade"], early: [], late: [], flex: [] }];
    const ctx = context(data);
    expect(powerValue(ctx, powers[0]!).points).toBeCloseTo(0.6 * TUNING.powerAbilityPoints);
    expect(powerValue(ctx, powers[2]!).points).toBeCloseTo(0.4 * TUNING.powerAbilityPoints + TUNING.examplePowerPoints);
    expect(powerValue(ctx, powers[3]!).points).toBeCloseTo(TUNING.unknownAbilityShare * TUNING.powerAbilityPoints);
  });
});

describe("powerValue: style and enemies", () => {
  it("favours the powers of the style played", () => {
    const ctx = context(fixture({ powers }));
    const styled = { ...ctx, style: { id: "s", name: "Grenades", description: "", stats: {}, abilities: {}, powers: ["nade"], matchups: {}, sources: "" } };
    expect(powerValue(styled, powers[2]!).reasons).toContainEqual({ kind: "style", style: "Grenades", points: TUNING.stylePowerPoints });
    expect(powerValue(styled, powers[0]!).reasons.some((r) => r.kind === "style")).toBe(false);
  });

  it("is worth more when it counters the enemy team", () => {
    const data = fixture({ powers });
    data.tags.powers["gun-b"] = { counters: ["antiHeal"], adds: {} };
    const vsHealer = powerValue(context(data, ["healer"]), powers[1]!).points;
    const vsOther = powerValue(context(data, ["other"]), powers[1]!).points;
    expect(vsHealer - vsOther).toBeCloseTo(3 * TUNING.powerCounterPoints);
  });
});

describe("choosePowers", () => {
  it("takes the best remaining power of the hero at each power round", () => {
    const ctx = context(fixture({ powers }));
    expect(choosePowers(ctx, [1, 2, 4, 6]).map((p) => [p.round, p.power])).toEqual([
      [1, "gun-a"],
      [2, "gun-b"],
      [4, "nade"],
      [6, "odd"],
    ]);
  });

  it("skips powers already taken", () => {
    const ctx = context(fixture({ powers }));
    expect(choosePowers(ctx, [4, 6], ["gun-a", "nade"]).map((p) => p.power)).toEqual(["gun-b", "odd"]);
  });
});
