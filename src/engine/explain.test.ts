import { describe, expect, it } from "vitest";
import { explain, formatMatchup, formatReason } from "./explain";
import { realData } from "./fixtures.test-helpers";

const data = realData();

describe("formatReason", () => {
  it("writes counters with enemy names, and the ally cover", () => {
    expect(
      formatReason(data, { kind: "counter", tag: "antiHeal", enemies: ["moira", "juno"], coveredBy: [], points: 3 }),
    ).toBe("anti-soin : Moira, Juno en face");
    expect(
      formatReason(data, {
        kind: "counter",
        tag: "antiHeal",
        enemies: ["moira", "juno", "ana", "mercy"],
        coveredBy: ["ana"],
        points: 3,
      }),
    ).toBe("anti-soin : Moira, Juno, Ana… en face (déjà en partie couvert par Ana)");
  });

  it("writes stats, scoped buffs, synergies and power reasons", () => {
    const pct = { label: "Weapon Power", stat: "weaponPower", value: 5, unit: "percent" as const };
    expect(formatReason(data, { kind: "stat", buff: pct, points: 1 })).toBe("Weapon Power +5 %");
    expect(formatReason(data, { kind: "stat", buff: { ...pct, ability: "Steel Trap", label: "Health" }, points: 1 })).toBe(
      "[Steel Trap] Health +5 %",
    );
    expect(formatReason(data, { kind: "synergy", power: "junkrat-bango", ability: "Frag Launcher", points: 1 })).toBe(
      "synergie avec Bango! (Frag Launcher)",
    );
    expect(formatReason(data, { kind: "ability", ability: "Frag Launcher", share: 0.55, points: 1 })).toBe(
      "renforce Frag Launcher (55 % de ton impact)",
    );
  });
});

describe("formatMatchup", () => {
  it("says whether the style is good or weak against a tag, and how much", () => {
    expect(formatMatchup(data, { tag: "barrier", delta: 0.08, enemies: ["reinhardt", "brigitte"] })).toBe(
      "bon contre les barrières (Reinhardt, Brigitte) : +8 %",
    );
    expect(formatMatchup(data, { tag: "flying", delta: -0.04, enemies: ["juno"] })).toBe("faible contre les héros volants (Juno) : -4 %");
  });

  it("writes the style reason of a power", () => {
    expect(formatReason(data, { kind: "style", style: "Mines", points: 4 })).toBe("pouvoir clé du style Mines");
  });
});

describe("explain", () => {
  it("keeps the strongest positive reasons", () => {
    const reasons = [
      { kind: "effect" as const, points: 1 },
      { kind: "counter" as const, tag: "antiAir" as const, enemies: ["pharah"], coveredBy: [], points: 5 },
      { kind: "effect" as const, points: 0 },
    ];
    expect(explain(data, reasons, 1)).toEqual(["anti-aérien : Pharah en face"]);
  });
});
