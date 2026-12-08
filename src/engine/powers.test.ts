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
