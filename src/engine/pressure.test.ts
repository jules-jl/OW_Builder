import { describe, expect, it } from "vitest";
import { TUNING } from "./constants";
import { fixture, realData } from "./fixtures.test-helpers";
import { indexData } from "./data";
import { planMatch } from "./plan";
import { matchupPressure, survivalFactor, withSurvivalFactor } from "./pressure";

const data = realData();

describe("survivalFactor", () => {
  it("is neutral at 0, grows with a lost matchup, shrinks with a won one, and stays in range", () => {
    expect(survivalFactor(0)).toBe(1);
    expect(survivalFactor(10)).toBeCloseTo(1.15);
    expect(survivalFactor(-10)).toBeCloseTo(0.85);
    expect(survivalFactor(500)).toBe(TUNING.pressure.range[1]);
    expect(survivalFactor(-500)).toBe(TUNING.pressure.range[0]);
  });
});

describe("matchupPressure", () => {
  it("lists the enemies that counter the hero and those it counters, strongest first", () => {
    const p = matchupPressure(data, "junkrat", ["pharah", "ashe", "vendetta", "tracer", "mercy"]);
    // Mercy's page lists Junkrat among the heroes she counters.
    expect(p.threats.map((t) => t.enemy)).toEqual(["pharah", "ashe", "mercy"]);
    expect(p.prey.map((t) => t.enemy)).toEqual(["vendetta", "tracer"]);
    expect(p.total).toBeCloseTo(8.9 + 7.5 + 3.7 - 8.7 - 8.2, 0); // pages that report a duel twice are averaged
  });

  it("is neutral for a hero or duel without data", () => {
    expect(matchupPressure(indexData(fixture()), "me", ["healer"])).toMatchObject({ total: 0, survivalFactor: 1, threats: [], prey: [] });
  });
});

describe("withSurvivalFactor", () => {
  it("scales the survival weights only", () => {
    const base = data.profiles.junkrat!;
    const scaled = withSurvivalFactor(base, 1.2);
    expect(scaled.stats.health).toBeCloseTo(base.stats.health! * 1.2);
    expect(scaled.stats.abilityPower).toBe(base.stats.abilityPower);
    expect(withSurvivalFactor(base, 1)).toBe(base);
  });
});

describe("planMatch with matchups", () => {
  it("reports the pressure, and buys more survival against a team that counters the hero", () => {
    const survivalPoints = (enemies: string[]) => {
      const plan = planMatch(data, { hero: "junkrat", mode: "competitive", enemies });
      const items = plan.rounds.flatMap((r) => r.items);
      return { plan, survival: items.filter((id) => data.item(id).category === "survival").length };
    };
    const hard = survivalPoints(["pharah", "ashe", "freja", "jetpack-cat", "juno"]);
    expect(hard.plan.pressure.total).toBeGreaterThan(30);
    expect(hard.plan.pressure.survivalFactor).toBe(TUNING.pressure.range[1]);
    const easy = survivalPoints(["vendetta", "tracer", "reinhardt", "brigitte", "junker-queen"]);
    expect(easy.plan.pressure.survivalFactor).toBeLessThan(1);
    expect(hard.survival).toBeGreaterThanOrEqual(easy.survival);
  }, 30_000);
});
