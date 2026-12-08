import { describe, expect, it } from "vitest";
import { explain } from "./explain";
import { realData } from "./fixtures.test-helpers";
import { type Plan, planMatch } from "./plan";

const data = realData();
const anti = (plan: Plan, tag: string) =>
  plan.rounds.flatMap((r) => r.items).filter((id) => data.itemTags(id).includes(tag as never));

// Scenarios on the real data (public/data/, 2026-12-08).
const junkratVsHeal = planMatch(data, {
  hero: "junkrat",
  mode: "competitive",
  enemies: ["cassidy", "d-va", "torbjorn", "juno", "moira"],
});
const soldierQuickplay = planMatch(data, {
  hero: "soldier-76",
  mode: "quickplay",
  enemies: ["reinhardt", "ana", "genji", "pharah", "mercy"],
});

describe("planMatch: rules of the game", () => {
  it.each([
    ["Junkrat, competitive", junkratVsHeal, [1, 2, 3, 4, 5, 6, 7], [1, 2, 4, 6]],
    ["Soldier: 76, quick play", soldierQuickplay, [1, 2, 3, 4, 5], [1, 2, 3, 5]],
  ])("%s: every round, powers on the power rounds", (_, plan, rounds, powerRounds) => {
    expect(plan.rounds.map((r) => r.round)).toEqual(rounds);
    expect(plan.rounds.filter((r) => r.power).map((r) => r.round)).toEqual(powerRounds);
    expect(new Set(plan.rounds.flatMap((r) => (r.power ? [r.power.id] : []))).size).toBe(4);
  });

  it.each([junkratVsHeal, soldierQuickplay])("never spends more than it has, nor holds more than 6 items or 1 gadget", (plan) => {
    for (const r of plan.rounds) {
      expect(r.cashLeft, `round ${r.round}`).toBeGreaterThanOrEqual(0);
      expect(r.items.length).toBeLessThanOrEqual(6);
      expect(r.items.filter((id) => data.item(id).category === "gadget").length).toBeLessThanOrEqual(1);
      const own = r.items.every((id) => [null, plan.hero].includes(data.item(id).hero));
      expect(own, `round ${r.round}: another hero's item`).toBe(true);
    }
  });

  it("starts with the starting cash: nothing above 3500 credits in round 1", () => {
    for (const plan of [junkratVsHeal, soldierQuickplay]) {
      const first = plan.rounds[0]!;
      expect(first.cashAvailable).toBe(3500);
      expect(first.buy.reduce((a, b) => a + data.item(b.id).cost, 0)).toBeLessThanOrEqual(3500);
    }
  });

  it("weights rounds by how likely they are played", () => {
    expect(soldierQuickplay.rounds.map((r) => r.probability)).toEqual([1, 1, 1, 0.75, 0.375]);
  });

  it("is deterministic", () => {
    const again = planMatch(data, { hero: "junkrat", mode: "competitive", enemies: ["cassidy", "d-va", "torbjorn", "juno", "moira"] });
    expect(again).toEqual(junkratVsHeal);
  });
});

describe("planMatch: scenarios", () => {
  it("Junkrat against Cassidy / D.Va / Torbjörn / Juno / Moira over 7 rounds gets anti-heal, and says why", () => {
    expect(anti(junkratVsHeal, "antiHeal").length).toBeGreaterThan(0);
    const firstAntiHeal = junkratVsHeal.rounds.flatMap((r) => r.buy).find((b) => data.itemTags(b.id).includes("antiHeal"))!;
    expect(explain(data, firstAntiHeal.reasons)).toContain("anti-soin : Moira, Juno en face");
  });

  it("buys no anti-heal against a team without healing", () => {
    const plan = planMatch(data, { hero: "junkrat", mode: "competitive", enemies: ["reinhardt", "ashe", "genji", "tracer", "pharah"] });
    expect(anti(plan, "antiHeal")).toEqual([]);
  });

  it("gets anti-air against Pharah, Mercy and Juno", () => {
    const plan = planMatch(data, { hero: "soldier-76", mode: "competitive", enemies: ["winston", "pharah", "freja", "mercy", "juno"] });
    expect(anti(plan, "antiAir").length).toBeGreaterThan(0);
  });

  it("values anti-heal less when an allied Ana already brings it", () => {
    const input = { hero: "junkrat", mode: "competitive" as const, enemies: ["cassidy", "d-va", "torbjorn", "juno", "moira"] };
    const withAna = planMatch(data, { ...input, allies: ["ana"] });
    const points = (plan: Plan) =>
      plan.rounds
        .flatMap((r) => r.details)
        .flatMap((d) => d.reasons)
        .filter((r) => r.kind === "counter" && r.tag === "antiHeal")
        .reduce((a, r) => Math.max(a, r.points), 0);
    expect(points(withAna)).toBeLessThan(points(junkratVsHeal));
  });

  it("plans a match in progress from the current round, cash, items and powers", () => {
    const plan = planMatch(data, {
      hero: "junkrat",
      mode: "quickplay",
      enemies: ["cassidy", "d-va", "torbjorn", "juno", "moira"],
      state: {
        round: 3,
        cash: 2000,
        items: ["compensator", "power-playbook"],
        powers: ["junkrat-bango", "junkrat-zip-grease"],
        score: { us: 1, them: 1 },
      },
    });
    expect(plan.rounds.map((r) => [r.round, r.probability])).toEqual([
      [3, 1],
      [4, 1],
      [5, 0.5],
    ]);
    expect(plan.rounds[0]!.cashAvailable).toBe(2000);
    const picked = plan.rounds.flatMap((r) => (r.power ? [[r.round, r.power.id]] : []));
    expect(picked.map(([round]) => round)).toEqual([3, 5]);
    expect(picked.map(([, id]) => id)).not.toContain("junkrat-bango");
  });

  it("sells less when items sell below their price", () => {
    const input = { hero: "junkrat", mode: "competitive" as const, enemies: ["cassidy", "d-va", "torbjorn", "juno", "moira"] };
    const halfRefund = planMatch({ ...data, rules: { ...data.rules, sellRefund: 0.5 } }, input);
    const sold = (plan: Plan) => plan.rounds.reduce((a, r) => a + r.sell.length, 0);
    expect(sold(halfRefund)).toBeLessThan(sold(junkratVsHeal));
    for (const r of halfRefund.rounds) expect(r.cashLeft).toBeGreaterThanOrEqual(0);
  });

  it("refuses a score that does not match the round", () => {
    expect(() =>
      planMatch(data, {
        hero: "junkrat",
        mode: "quickplay",
        enemies: ["ana"],
        state: { round: 3, cash: 0, items: [], powers: [], score: { us: 0, them: 0 } },
      }),
    ).toThrow(/does not match round 3/);
  });

  it("refuses a hero without a profile", () => {
    expect(() => planMatch(data, { hero: "ana", mode: "quickplay", enemies: ["moira"] })).toThrow(/No profile for hero "ana"/);
  });
});
