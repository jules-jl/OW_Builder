import { describe, expect, it } from "vitest";
import { exportRecords, heroTallies, importRecords, type MatchRecord, readRecord, readRecords, styleResults } from "./records";

const match = (p: Partial<MatchRecord> = {}): MatchRecord => ({
  id: "a",
  date: "2026-12-09T10:00:00.000Z",
  hero: "junkrat",
  mode: "competitive",
  style: "mines",
  result: "win",
  enemies: ["reinhardt", "juno"],
  allies: [],
  items: ["compensator"],
  powers: ["junkrat-x"],
  ...p,
});

describe("readRecord", () => {
  it("accepts a valid record and drops unknown fields", () => {
    expect(readRecord({ ...match(), extra: 1 })).toEqual(match());
  });

  it("refuses wrong shapes", () => {
    for (const bad of [null, 3, { ...match(), result: "draw" }, { ...match(), mode: "arcade" }, { ...match(), date: "yesterday" }, { ...match(), enemies: [1] }, { ...match(), id: "" }, { ...match(), style: 4 }]) {
      expect(readRecord(bad)).toBeNull();
    }
  });

  it("keeps a null style", () => {
    expect(readRecord(match({ style: null }))?.style).toBeNull();
  });
});

describe("readRecords", () => {
  it("skips malformed entries and tolerates non-arrays", () => {
    expect(readRecords([match(), { nope: true }])).toEqual([match()]);
    expect(readRecords("garbage")).toEqual([]);
  });
});

describe("export and import", () => {
  it("round-trips", () => {
    const records = [match({ id: "a" }), match({ id: "b", result: "loss" })];
    const back = importRecords(exportRecords(records), []);
    expect(back.records).toEqual(records);
    expect(back.added).toBe(2);
  });

  it("keeps existing records and counts duplicates and bad entries as skipped", () => {
    const text = JSON.stringify({ version: 1, matches: [match({ id: "a", result: "loss" }), match({ id: "c", date: "2026-12-08T10:00:00.000Z" }), { bad: 1 }] });
    const result = importRecords(text, [match({ id: "a" })]);
    expect(result.added).toBe(1);
    expect(result.skipped).toBe(2);
    expect(result.records.map((r) => r.id)).toEqual(["c", "a"]); // sorted by date
    expect(result.records.find((r) => r.id === "a")!.result).toBe("win");
  });

  it("explains a file that is not an export", () => {
    expect(() => importRecords("{{", [])).toThrow(/JSON/);
    expect(() => importRecords("[]", [])).toThrow(/export/);
    expect(() => importRecords('{"matches": 3}', [])).toThrow(/export/);
  });
});

describe("styleResults", () => {
  it("counts wins and games per style of one hero", () => {
    const records = [
      match({ id: "1" }),
      match({ id: "2", result: "loss" }),
      match({ id: "3", style: "trapper", result: "loss" }),
      match({ id: "4", style: null }),
      match({ id: "5", hero: "soldier-76", style: "mines" }),
    ];
    expect(styleResults(records, "junkrat")).toEqual({ mines: { wins: 1, games: 2 }, trapper: { wins: 0, games: 1 } });
  });
});

describe("heroTallies", () => {
  it("lists heroes by games played", () => {
    const records = [match({ id: "1", hero: "a" }), match({ id: "2", hero: "b" }), match({ id: "3", hero: "b", result: "loss" })];
    expect(heroTallies(records)).toEqual([["b", { wins: 1, games: 2 }], ["a", { wins: 1, games: 1 }]]);
  });
});
