import { describe, expect, it } from "vitest";
import { monthRange } from "./client";
import type { PatchNote } from "./parse";
import { analyzeStaleness, type KnownEntity, kindOfType, nameKey, renderStaleReport } from "./stale";

const heroes = [
  { id: "junkrat", name: "Junkrat", lastPatchDate: "2026-07-14" },
  { id: "d-va", name: "D.Va", lastPatchDate: "2026-06-16" },
];
const entities: KnownEntity[] = [
  { id: "junkrat-zip-grease", name: "Zip Grease", hero: "junkrat", kind: "power" },
  { id: "junkrat-bango", name: "Bango!", hero: "junkrat", kind: "power" },
  { id: "d-va-solo-spec", name: "Solo Spec", hero: "d-va", kind: "item" },
  { id: "three-tap-tommy-gun", name: "Three Tap Tommy Gun", hero: null, kind: "item" },
  { id: "biolight-overflow", name: "Biolight Overflow", hero: null, kind: "item" },
  { id: "d-va-nano-cola-nitrous", name: "Nano Cola™ Nitrous", hero: "d-va", kind: "power" },
];

const patch = (date: string, stadium: PatchNote["stadium"]): PatchNote => ({
  date,
  title: `Patch ${date}`,
  url: `https://example.test/#patch-${date}`,
  stadium,
});

const patches: PatchNote[] = [
  // Already on the wiki for Junkrat (same date).
  patch("2026-07-14", [
    { section: "Tank", group: "Junkrat", hero: "Junkrat", bugfix: false, entries: [{ target: "Bango!", targetType: "Power", lines: ["Old."] }] },
  ]),
  patch("2026-08-11", [
    {
      section: "Stadium Updates",
      group: "Junkrat",
      hero: "Junkrat",
      bugfix: false,
      entries: [
        { target: "Zip Grease", targetType: "Power", lines: ["Damage increased to 30%."] },
        { target: null, targetType: null, lines: ["Currency from damage and healing increased by 14.3%."] },
      ],
    },
    {
      section: "Stadium Updates",
      group: "D.Va",
      hero: "D.Va",
      bugfix: false,
      entries: [
        { target: "Solo Spec", targetType: "Rare Survival Hero Item", lines: ["Removed."] },
        { target: "Robo-Bowling", targetType: "Epic Ability Hero Item", lines: ["New", "9000 Cost"] },
        { target: "Nano Cola™ Nitrous", targetType: "Rare Weapon Hero Item", lines: ["25 Health.", "5000 Cost."] },
        { target: "D.Mon's Detonator", targetType: "Epic Ability Hero Item", lines: ["Reworked from Dae-Hyun's Detonator."] },
      ],
    },
    { section: "Stadium Updates", group: "Ramattra", hero: "Ramattra", bugfix: false, entries: [{ target: "Vengeful Vortex", targetType: null, lines: ["x"] }] },
  ]),
  patch("2026-10-06", [
    {
      section: "Stadium Updates",
      group: "Item Changes",
      hero: null,
      bugfix: false,
      entries: [
        { target: "Three Tap Tommygun", targetType: "Epic Weapon General Item", lines: ["Cost increased to 10500."] },
        { target: "Biolight Overflow", targetType: "Rare Survival General Item", lines: ["Removed."] },
      ],
    },
    { section: "Stadium Updates", group: "General Changes", hero: null, bugfix: false, entries: [{ target: null, targetType: null, lines: ["Passive Health from Currency has been reduced by 50%."] }] },
    { section: "Bug Fixes", group: "Stadium", hero: null, bugfix: true, entries: [{ target: null, targetType: null, lines: ["Fixed a thing."] }] },
  ]),
];

describe("nameKey", () => {
  it("matches names written differently in the wiki and the patch notes", () => {
    expect(nameKey("Three Tap Tommygun")).toBe(nameKey("Three Tap Tommy-Gun"));
    expect(nameKey("Gachabomb (Power)")).toBe(nameKey("gachabomb"));
    expect(nameKey("Lúcio")).toBe("lucio");
  });
});

describe("kindOfType", () => {
  it("reads the kind from the patch notes label", () => {
    expect(kindOfType("Power")).toBe("power");
    expect(kindOfType("Epic Weapon Hero Item.")).toBe("item");
    expect(kindOfType("Gadget")).toBe("item");
    expect(kindOfType(null)).toBeNull();
  });
});

describe("analyzeStaleness", () => {
  const report = analyzeStaleness({ patches, heroes, entities, itemsPageDate: "2026-07-14", overrides: [] });

  it("lists hero changes newer than the hero's wiki page", () => {
    const junkrat = report.heroes.find((h) => h.id === "junkrat")!;
    expect(junkrat.changes.map((c) => [c.date, c.entry.target, c.id, c.status])).toEqual([
      ["2026-08-11", "Zip Grease", "junkrat-zip-grease", "changed"],
      ["2026-08-11", null, null, "other"],
    ]);
    expect(report.staleSince).toEqual({ junkrat: "2026-08-11", "d-va": "2026-08-11" });
  });

  it("flags removed and new entries", () => {
    const dva = report.heroes.find((h) => h.id === "d-va")!;
    expect(dva.changes.map((c) => [c.entry.target, c.status])).toEqual([
      ["Solo Spec", "removed"],
      ["Robo-Bowling", "new"],
      // Only a power has this name: the patch turns it into an item.
      ["Nano Cola™ Nitrous", "new"],
      ["D.Mon's Detonator", "new"],
    ]);
  });

  it("compares general items and rules with the items page", () => {
    expect(report.generalItems.map((c) => [c.id, c.status])).toEqual([
      ["three-tap-tommy-gun", "changed"],
      ["biolight-overflow", "removed"],
    ]);
    expect(report.rules.map((c) => c.entry.lines[0])).toEqual(["Passive Health from Currency has been reduced by 50%."]);
  });

  it("reports heroes the wiki does not have, and bug fixes apart", () => {
    expect(report.unknownHeroes.map((u) => [u.name, u.changes.length])).toEqual([["Ramattra", 1]]);
    expect(report.bugfixes.map((c) => c.entry.lines[0])).toEqual(["Fixed a thing."]);
    expect(report.latestPatch).toEqual({ date: "2026-10-06", title: "Patch 2026-10-06" });
  });

  it("marks changes covered by an override from the same patch or later", () => {
    const covered = analyzeStaleness({
      patches,
      heroes,
      entities,
      itemsPageDate: "2026-07-14",
      overrides: [
        { kind: "power", id: "junkrat-zip-grease", patch: "2026-08-11" },
        { kind: "item", id: "biolight-overflow", patch: "2026-09-01" }, // older than the change: not covered
      ],
    });
    expect(covered.heroes.find((h) => h.id === "junkrat")!.changes[0]!.status).toBe("covered");
    expect(covered.generalItems[1]!.status).toBe("removed");
    // The "other" currency line still keeps Junkrat stale.
    expect(covered.staleSince.junkrat).toBe("2026-08-11");
  });

  it("lists the override values to check in game", () => {
    const r = analyzeStaleness({
      patches: [],
      heroes,
      entities,
      itemsPageDate: "2026-07-14",
      overrides: [
        { kind: "item", id: "d-va-robo-bowling", patch: "2026-08-11", verify: "cost estimated" },
        { kind: "item", id: "biolight-overflow", patch: "2026-10-06" },
      ],
    });
    expect(r.toVerify).toEqual([{ kind: "item", id: "d-va-robo-bowling", patch: "2026-08-11", verify: "cost estimated" }]);
    expect(renderStaleReport(r, "2026-12-08")).toContain("- item `d-va-robo-bowling` : cost estimated");
  });

  it("reports overrides the wiki has caught up with", () => {
    const r = analyzeStaleness({
      patches: [],
      heroes,
      entities,
      itemsPageDate: "2026-07-14",
      overrides: [
        { kind: "power", id: "junkrat-bango", patch: "2026-06-25" },
        { kind: "item", id: "three-tap-tommy-gun", patch: "2026-10-06" },
        { kind: "item", id: "d-va-solo-spec" },
      ],
    });
    expect(r.obsoleteOverrides).toEqual([{ kind: "power", id: "junkrat-bango", patch: "2026-06-25", wikiDate: "2026-07-14" }]);
  });

  it("renders a markdown report", () => {
    const md = renderStaleReport(report, "2026-12-08T00:00:00Z");
    expect(md).toContain("Héros en retard sur les patchnotes : 2 / 2");
    expect(md).toContain("## Ramattra (absent du wiki)");
    expect(md).toContain("**Solo Spec** (Rare Survival Hero Item) `d-va-solo-spec` — **retiré**");
  });
});

describe("monthRange", () => {
  it("spans years", () => {
    expect(monthRange("2025-11", "2026-02")).toEqual(["2025-11", "2025-12", "2026-01", "2026-02"]);
    expect(monthRange("2026-03", "2026-03")).toEqual(["2026-03"]);
  });
});
