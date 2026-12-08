import { describe, expect, it } from "vitest";
import { roundProbabilities } from "./probability";

const quickplay = { maxRounds: 5, winsNeeded: 3 };
const competitive = { maxRounds: 7, winsNeeded: 4 };
const values = (m: Map<number, number>) => [...m.entries()];

describe("roundProbabilities", () => {
  it("quick play at 50/50: rounds 4 and 5 are not always played", () => {
    // Round 4 is skipped after 3-0 or 0-3 (2/8); round 5 needs 2-2 (6/16).
    expect(values(roundProbabilities(quickplay))).toEqual([
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 0.75],
      [5, 0.375],
    ]);
  });

  it("competitive at 50/50", () => {
    expect(values(roundProbabilities(competitive))).toEqual([
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
      [5, 0.875],
      [6, 0.625],
      [7, 0.3125],
    ]);
  });

  it("starts from the current score", () => {
    // 2-0 in quick play: round 3 is played; round 4 only if we lose round 3.
    expect(values(roundProbabilities(quickplay, { us: 2, them: 0 }))).toEqual([
      [3, 1],
      [4, 0.5],
      [5, 0.25],
    ]);
  });

  it("uses the win chance", () => {
    const sure = roundProbabilities(quickplay, { us: 0, them: 0 }, 1);
    expect(values(sure)).toEqual([
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 0],
      [5, 0],
    ]);
  });
});
