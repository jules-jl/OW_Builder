import { describe, expect, it } from "vitest";
import heroesJson from "../public/data/heroes.json";
import itemsJson from "../public/data/items.json";
import powersJson from "../public/data/powers.json";
import { HeroesFile, ItemsFile, PowersFile } from "../src/data/schema";

/** Checks on the committed output of `npm run data:update`. */
describe("public/data", () => {
  const { items } = ItemsFile.parse(itemsJson);
  const { powers } = PowersFile.parse(powersJson);
  const { heroes } = HeroesFile.parse(heroesJson);

  it("matches the schemas and has every hero", () => {
    expect(heroes.length).toBeGreaterThanOrEqual(30);
    expect(heroes.map((h) => h.id)).toEqual(expect.arrayContaining(["junkrat", "soldier-76"]));
  });

  it("gives every hero powers and items", () => {
    for (const hero of heroes) {
      expect(powers.filter((p) => p.hero === hero.id).length, hero.id).toBeGreaterThanOrEqual(10);
      expect(items.filter((i) => i.hero === hero.id).length, hero.id).toBeGreaterThan(0);
    }
  });

  it("only references known ids", () => {
    const heroIds = new Set(heroes.map((h) => h.id));
    const ids = new Set([...items, ...powers].map((e) => e.id));
    for (const e of [...items, ...powers]) if (e.hero) expect(heroIds.has(e.hero), e.id).toBe(true);
    for (const h of heroes)
      for (const b of h.exampleBuilds)
        for (const id of [...b.powers, ...b.early, ...b.late, ...b.flex]) expect(ids.has(id), `${h.id}/${b.name}/${id}`).toBe(true);
  });

  it("has general items in every category", () => {
    const general = items.filter((i) => i.hero === null);
    expect(new Set(general.map((i) => i.category))).toEqual(new Set(["weapon", "ability", "survival", "gadget"]));
  });
});
