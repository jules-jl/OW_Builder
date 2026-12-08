import { describe, expect, it } from "vitest";
import { MODES, powerRounds } from "./modes";

describe("powerRounds", () => {
  it("gives 3 power rounds in quick play", () => {
    expect(powerRounds(MODES.quickplay)).toEqual([1, 3, 5]);
  });
  it("gives 4 power rounds in competitive", () => {
    expect(powerRounds(MODES.competitive)).toEqual([1, 3, 5, 7]);
  });
});
