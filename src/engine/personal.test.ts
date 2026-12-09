import { describe, expect, it } from "vitest";
import { TUNING } from "./constants";
import { type PersonalResults, personalFactor } from "./personal";
import { planMatch } from "./plan";
import { realData } from "./fixtures.test-helpers";

describe("personalFactor", () => {
  it("is neutral without games or at 50%", () => {
    expect(personalFactor(undefined)).toBe(1);
    expect(personalFactor({ wins: 0, games: 0 })).toBe(1);
    expect(personalFactor({ wins: 5, games: 10 })).toBe(1);
  });

  it("moves little after a few games and more after many", () => {
    const few = personalFactor({ wins: 3, games: 3 });
    const many = personalFactor({ wins: 30, games: 40 });
    expect(few).toBeGreaterThan(1);
    expect(few).toBeLessThan(1.07);
    expect(many).toBeGreaterThan(few);
  });

  it("penalises a losing style and stays within the range", () => {
    expect(personalFactor({ wins: 0, games: 4 })).toBeLessThan(1);
    expect(personalFactor({ wins: 0, games: 1000 })).toBe(TUNING.personal.range[0]);
    expect(personalFactor({ wins: 1000, games: 1000 })).toBe(TUNING.personal.range[1]);
  });
});

describe("planMatch with personal results", () => {
  const data = realData();
  const enemies = ["reinhardt", "brigitte", "juno", "cassidy", "torbjorn"];
  const run = (personal?: PersonalResults) => planMatch(data, { hero: "junkrat", mode: "competitive", enemies, personal });

  it("multiplies a style's score by its personal factor and can change the pick", () => {
    const base = run();
    const best = base.style!.id;
    expect(base.styles.every((s) => s.personal === 1)).toBe(true);

    const losing = run({ [best]: { wins: 0, games: 200 } });
    const after = losing.styles.find((s) => s.id === best)!;
    expect(after.personal).toBe(TUNING.personal.range[0]);
    expect(after.score).toBeCloseTo(base.styles.find((s) => s.id === best)!.score * after.personal, 6);
    // Mines lead by ~6% over Grenadier: a 10% penalty hands the pick to another style.
    expect(losing.style!.id).not.toBe(best);
  }, 30_000);
});
