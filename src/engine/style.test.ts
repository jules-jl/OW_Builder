import { describe, expect, it } from "vitest";
import type { Style } from "../data/schema";
import { TUNING } from "./constants";
import { enemyTags } from "./context";
import { indexData } from "./data";
import { fixture, power } from "./fixtures.test-helpers";
import { matchupFit, styledProfile } from "./style";

const style = (p: Partial<Style>): Style => ({
  id: "s",
  name: "S",
  description: "",
  stats: {},
  abilities: {},
  powers: [],
  matchups: {},
  sources: "",
  ...p,
});

describe("styledProfile", () => {
  it("overrides the stats it lists, and the ability shares when it has some", () => {
    const base = fixture().profiles.me!;
    const styled = styledProfile(base, style({ stats: { weaponPower: 0.9 }, abilities: { Gun: 0.9, Grenade: 0.1 } }));
    expect(styled.stats).toEqual({ weaponPower: 0.9, abilityPower: 0.4, health: 0.1 });
    expect(styled.abilities).toEqual({ Gun: 0.9, Grenade: 0.1 });
    expect(styledProfile(base, style({})).abilities).toEqual(base.abilities);
    expect(styledProfile(base, null)).toBe(base);
  });

  it("burst raises the damage weights and lowers the survival ones, in proportion", () => {
    const base = fixture().profiles.me!;
    const none = styledProfile(base, style({}));
    const half = styledProfile(base, style({ burst: 0.5 }));
    const full = styledProfile(base, style({ burst: 1 }));
    const { damageGain, sustainLoss } = TUNING.burst;
    expect(full.stats.weaponPower).toBeCloseTo(base.stats.weaponPower! * (1 + damageGain));
    expect(full.stats.health).toBeCloseTo(base.stats.health! * (1 - sustainLoss));
    expect(half.stats.weaponPower).toBeCloseTo(base.stats.weaponPower! * (1 + damageGain / 2));
    expect(none.stats).toEqual(base.stats);
    // Stats outside both groups do not change.
    const other = styledProfile({ ...base, stats: { ...base.stats, moveSpeed: 0.2 } }, style({ burst: 1 }));
    expect(other.stats.moveSpeed).toBe(0.2);
  });
});

describe("enemyTags", () => {
  const data = indexData({
    ...fixture({ powers: [power("heal-more", { hero: "healer" }), power("tank-power", { hero: "tank" })] }),
  });
  data.tags.powers["heal-more"] = { counters: [], adds: { healer: 1, flying: 1 } };

  it("adds what the enemy's known powers bring", () => {
    expect(enemyTags(data, "healer")).toEqual({ healer: 3 });
    expect(enemyTags(data, "healer", { healer: ["heal-more"] })).toEqual({ healer: 4, flying: 1 });
  });

  it("refuses a power of another hero", () => {
    expect(() => enemyTags(data, "healer", { healer: ["tank-power"] })).toThrow(/not a power of "healer"/);
  });
});

describe("matchupFit", () => {
  const data = indexData(fixture());

  it("sums matchups over enemy tag levels", () => {
    // healer 3 × +0.02, armor 2 × -0.05
    const fit = matchupFit(data, style({ matchups: { healer: 0.02, armor: -0.05 } }), ["healer", "tank", "other"]);
    expect(fit.factor).toBeCloseTo(1 + 0.06 - 0.1);
    expect(fit.reasons).toEqual([
      { tag: "armor", delta: -0.1, enemies: ["tank"] },
      { tag: "healer", delta: expect.closeTo(0.06), enemies: ["healer"] },
    ]);
  });

  it("stays within the allowed range", () => {
    const [min, max] = TUNING.fitRange;
    expect(matchupFit(data, style({ matchups: { healer: 1 } }), ["healer"]).factor).toBe(max);
    expect(matchupFit(data, style({ matchups: { healer: -1 } }), ["healer"]).factor).toBe(min);
  });

  it("is neutral without a style", () => {
    expect(matchupFit(data, null, ["healer"])).toEqual({ factor: 1, reasons: [] });
  });
});
