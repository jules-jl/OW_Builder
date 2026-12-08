import { describe, expect, it } from "vitest";
import type { Buff } from "../../src/data/schema";
import { refreshItemTags } from "./items-file";
import { suggestItemTags, suggestPowerTags } from "./suggest";

const item = (description: string, buffs: Buff[] = [], details?: string) => ({ description, buffs, details });
const buff = (stat: string, value = 10): Buff => ({ stat, label: stat, value, unit: "percent" });

// Descriptions of real items (public/data/items.json, 2026-12-08).
describe("suggestItemTags", () => {
  it.each([
    ["Dealing Ability damage applies 40% healing reduction for 2s.", ["antiHeal"]],
    ["Damage reduces the enemy's existing Overhealth by 40% and applies 40% Overhealth reduction for 5s.", ["antiOverhealth"]],
    ["Ignore 50% of Armor's damage reduction.", ["antiArmor", "antiBurst"]],
    ["After dealing damage to Shields or Armor, gain 15% Attack Speed for 1s.", ["antiArmor", "antiShield"]],
    ["Weapon damage to airborne enemies deal 30% bonus damage over 3s.", ["antiAir"]],
    ["On Use: Knockback all enemies within 8m.", ["antiDive"]],
    ["Dealing Ability Damage slows the target's Move Speed by 10% and their bonus Move Speed by 15% for 3s.", ["crowdControl"]],
    ["On Use: Cleanse yourself of most negative effects, restore 75 Life.", ["antiCC"]],
    ["Once per life, if you take damage that would reduce you below 30% Max Life, first gain 150 decaying Overhealth.", ["antiBurst"]],
    ["Deal 6% increase Weapon Damage for every 100 Bonus Max Life the target has, up to 30%.", ["antiTank"]],
    ["After healing an ally, gain 10% Attack Speed for 3s.", ["requiresHealing"]],
    ["", []],
  ])("%s", (description, tags) => {
    expect(suggestItemTags(item(description))).toEqual(tags);
  });

  it("reads buff stats too", () => {
    expect(suggestItemTags(item("", [buff("increasedDamageToBarriersAndDeployables", 60)]))).toEqual(["antiBarrier"]);
    expect(suggestItemTags(item("", [buff("negativeEffectDuration", -40)]))).toEqual(["antiCC"]);
    expect(suggestItemTags(item("", [buff("criticalDamageReduction", 20)]))).toEqual(["antiCrit"]);
    expect(suggestItemTags(item("", [buff("weaponDamageReduction")]))).toEqual(["antiBurst"]);
  });

  it("reads the details", () => {
    expect(suggestItemTags(item("", [], "* Also applies Healing Reduction."))).toEqual(["antiHeal"]);
  });
});

describe("refreshItemTags", () => {
  const items = [
    { id: "b", description: "Weapon damage to airborne enemies deal 30% bonus damage.", buffs: [] },
    { id: "a", description: "Dealing Ability damage applies 40% healing reduction.", buffs: [] },
  ] as never;

  it("keeps reviewed entries, re-suggests the others, sorts by id and reports dropped items", () => {
    const { tags, dropped } = refreshItemTags(items, {
      a: { tags: [], reviewed: true, note: "checked" },
      b: { tags: ["antiTank"], reviewed: false },
      gone: { tags: [], reviewed: true },
    });
    expect(tags).toEqual({
      a: { tags: [], reviewed: true, note: "checked" },
      b: { tags: ["antiAir"], reviewed: false },
    });
    expect(Object.keys(tags)).toEqual(["a", "b"]);
    expect(dropped).toEqual(["gone"]);
  });
});

// Descriptions of real powers (public/data/powers.json, 2026-12-08).
describe("suggestPowerTags", () => {
  it("guesses what an enemy power adds to its hero", () => {
    expect(suggestPowerTags({ description: "Allies affected by [Hyper Ring] gain 85 Overhealth." }).adds).toEqual({ overhealth: 1 });
    expect(suggestPowerTags({ description: "[Hyper Ring] deploys sideways and grants you 250% Jump Height." }).adds).toEqual({ flying: 1 });
    expect(suggestPowerTags({ description: "Allies affected by [Hyper Ring] are healed for 40% of the damage you do." }).adds).toMatchObject({
      healer: 1,
    });
  });

  it("reuses the item rules for counters, without buying conditions", () => {
    const zip = "After detonating [Concussion Mine], your next [Frag Launcher] shot deals 25% increased damage to airborne enemies.";
    expect(suggestPowerTags({ description: zip }).counters).toEqual(["antiAir"]);
    expect(suggestPowerTags({ description: "Every 75 Weapon Damage or every 100 Weapon Healing you deal" }).counters).toEqual([]);
  });
});
