import { describe, expect, it } from "vitest";
import type { MatchupsSource } from "../src/data/schema";
import matchupsJson from "../data/matchups.json";
import { MatchupsSource as Schema } from "../src/data/schema";
import { checkMatchups, resolveMatchups } from "./matchups";

const source = (p: Partial<MatchupsSource> = {}): MatchupsSource => ({ sources: "", convention: "", unreliable: [], verify: [], ratings: {}, ...p });

describe("resolveMatchups", () => {
  it("gives the opposite to the other side of a one-sided duel", () => {
    const m = resolveMatchups(source({ ratings: { a: { b: 8 } } }));
    expect(m.a!.b).toBe(8);
    expect(m.b!.a).toBe(-8);
  });

  it("averages a duel both pages report, the second with its sign flipped", () => {
    const m = resolveMatchups(source({ ratings: { a: { b: 8 }, b: { a: -6 } } }));
    expect(m.a!.b).toBe(7);
    expect(m.b!.a).toBe(-7);
  });

  it("halves an unreliable pair, whichever order it is written in", () => {
    const m = resolveMatchups(source({ ratings: { a: { b: -12 } }, unreliable: [["b", "a"]] }));
    expect(m.a!.b).toBe(-6);
    expect(m.b!.a).toBe(6);
  });

  it("leaves unknown duels out", () => {
    const m = resolveMatchups(source({ ratings: { a: { b: 1 }, c: {} } }));
    expect(m.a!.c).toBeUndefined();
    expect(m.c).toEqual({});
  });
});

describe("checkMatchups", () => {
  it("rejects unknown heroes and self matchups, and warns about disagreeing pages", () => {
    const r = checkMatchups(source({ ratings: { a: { b: 9, a: 1, z: 2 }, b: { a: 9 } } }), ["a", "b"]);
    expect(r.errors).toEqual(['data/matchups.json: unknown enemy "z" in a', "data/matchups.json: a against itself"].sort((x, y) => r.errors.indexOf(x) - r.errors.indexOf(y)));
    expect(r.warnings.some((w) => w.includes("a and b disagree"))).toBe(true);
  });
});

describe("data/matchups.json", () => {
  const data = Schema.parse(matchupsJson);

  it("covers every hero without contradicting itself", () => {
    const heroes = Object.keys(data.ratings);
    expect(heroes.length).toBe(33);
    expect(checkMatchups(data, heroes)).toEqual({ errors: [], warnings: [] });
  });

  it("agrees with the sources on well-known duels", () => {
    const m = resolveMatchups(data);
    expect(m.junkrat!.pharah!).toBeGreaterThan(5); // Pharah counters Junkrat
    expect(m.junkrat!.vendetta!).toBeLessThan(-5); // Junkrat counters Vendetta
    expect(m["d-va"]!.freja!).toBeLessThan(-15);
  });
});
