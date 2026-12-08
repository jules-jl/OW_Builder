import { describe, expect, it } from "vitest";
import rulesJson from "../../data/rules.json";
import { Rules } from "../data/schema";
import { getMode, roundCompletionCash } from "./modes";

const rules = Rules.parse(rulesJson);

describe("getMode", () => {
  it("gives 4 power rounds in quick play: 1, 2, 3, 5", () => {
    expect(getMode(rules, "quickplay")).toEqual({
      id: "quickplay",
      label: "Partie rapide",
      maxRounds: 5,
      winsNeeded: 3,
      powerRounds: [1, 2, 3, 5],
    });
  });

  it("gives 4 power rounds in competitive: 1, 2, 4, 6", () => {
    const mode = getMode(rules, "competitive");
    expect([mode.maxRounds, mode.winsNeeded, mode.powerRounds]).toEqual([7, 4, [1, 2, 4, 6]]);
  });

  it("drops power rounds beyond the last round", () => {
    const short = { ...rules, modes: { ...rules.modes, quickplay: { ...rules.modes.quickplay, maxRounds: 3 } } };
    expect(getMode(short, "quickplay").powerRounds).toEqual([1, 2, 3]);
  });
});

describe("roundCompletionCash", () => {
  it("follows the listed values, then repeats the last one", () => {
    expect([1, 2, 3, 4, 7].map((r) => roundCompletionCash(rules, "competitive", r))).toEqual([5000, 4000, 3500, 3500, 3500]);
  });
});
