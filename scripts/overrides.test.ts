import { describe, expect, it } from "vitest";
import { applyOverrides, loadOverrides, OverridesFile } from "./overrides";

describe("overrides", () => {
  const items = [
    { id: "a", cost: 1000, rarity: "" },
    { id: "b", cost: 4000, rarity: "rare" },
  ];

  it("patches the listed entries and leaves the rest untouched", () => {
    const out = applyOverrides(items, { a: { rarity: "common", reason: "missing on wiki" } as never }, "item");
    expect(out).toEqual([
      { id: "a", cost: 1000, rarity: "common" },
      { id: "b", cost: 4000, rarity: "rare" },
    ]);
    expect(items[0]?.rarity).toBe("");
  });

  it("fails on an override for an unknown id", () => {
    expect(() => applyOverrides(items, { zzz: { reason: "typo" } }, "item")).toThrow(/unknown item "zzz"/);
  });

  it("requires a reason and known fields", () => {
    expect(() => OverridesFile.parse({ items: { a: { cost: 1 } } })).toThrow();
    expect(() => OverridesFile.parse({ items: { a: { costt: 1, reason: "x" } } })).toThrow();
    expect(() => OverridesFile.parse({ items: { a: { cost: 1, reason: "x" } } })).not.toThrow();
  });

  it("the committed overrides are valid", async () => {
    await expect(loadOverrides()).resolves.toBeInstanceOf(Array);
  });
});
