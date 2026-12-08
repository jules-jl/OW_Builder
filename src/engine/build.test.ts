import { describe, expect, it } from "vitest";
import { BuildEvaluator, bestBuild, cashNeeded } from "./build";
import { context, fixture, item } from "./fixtures.test-helpers";

const wp = (value: number) => [{ stat: "weaponPower", label: "Weapon Power", value, unit: "percent" as const }];
const limits = { cash: 0, maxItems: 6, maxGadgets: 1, sellRefund: 1 };

function evaluator(items: ReturnType<typeof item>[]) {
  return new BuildEvaluator(context(fixture({ items })), []);
}

describe("bestBuild", () => {
  it("stays within the cash available", () => {
    const ev = evaluator([item("big", { cost: 10000, buffs: wp(30) }), item("small", { cost: 1000, buffs: wp(5) })]);
    expect(bestBuild(ev, [], { ...limits, cash: 3500 })).toEqual({ items: ["small"], value: 3, cash: 2500 });
  });

  it("respects the item slots and the gadget limit", () => {
    const many = Array.from({ length: 8 }, (_, i) => item(`i${i}`, { buffs: wp(5 + i) }));
    const gadgets = [item("g1", { category: "gadget", buffs: wp(20) }), item("g2", { category: "gadget", buffs: wp(20) })];
    const result = bestBuild(evaluator([...many, ...gadgets]), [], { ...limits, cash: 100000 });
    expect(result.items).toHaveLength(6);
    expect(result.items.filter((id) => id.startsWith("g"))).toHaveLength(1);
  });

  it("sells an item to afford a better one", () => {
    const ev = evaluator([item("old", { cost: 1000, buffs: wp(5) }), item("new", { cost: 4000, buffs: wp(15) })]);
    // 3500 in cash + 1000 back from "old" pays for "new".
    const result = bestBuild(ev, ["old"], { ...limits, maxItems: 1, cash: 3500 });
    expect(result).toEqual({ items: ["new"], value: 9, cash: 500 });
  });

  it("does not sell when items only sell for half and the upgrade is not worth it", () => {
    const ev = evaluator([item("old", { cost: 4000, buffs: wp(10) }), item("new", { cost: 4000, buffs: wp(11) })]);
    const result = bestBuild(ev, ["old"], { ...limits, maxItems: 1, cash: 1000, sellRefund: 0.5 });
    expect(result.items).toEqual(["old"]);
  });

  it("counts the cash of a change of build", () => {
    const ev = evaluator([item("a", { cost: 1000 }), item("b", { cost: 4000 })]);
    expect(cashNeeded(ev, ["a"], ["b"], 1)).toBe(3000);
    expect(cashNeeded(ev, ["a"], ["b"], 0.5)).toBe(3500);
  });
});
