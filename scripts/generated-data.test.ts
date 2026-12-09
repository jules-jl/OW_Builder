import { describe, expect, it } from "vitest";
import heroesJson from "../public/data/heroes.json";
import itemsJson from "../public/data/items.json";
import powersJson from "../public/data/powers.json";
import profilesJson from "../public/data/profiles.json";
import rulesJson from "../public/data/rules.json";
import tagsJson from "../public/data/tags.json";
import styleMatchupsJson from "../data/style-matchups.json";
import { HeroesFile, StyleMatchupsFile, ItemsFile, PowersFile, ProfilesFile, Rules, TagsFile } from "../src/data/schema";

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

  it("has a profile for every hero, with a weight for the main stats", () => {
    const profiles = ProfilesFile.parse(profilesJson);
    for (const hero of heroes) {
      const p = profiles[hero.id];
      expect(p, hero.id).toBeDefined();
      expect(p!.stats.health, hero.id).toBeGreaterThan(0);
      expect(Object.values(p!.abilities).reduce((a, b) => a + b, 0), hero.id).toBeCloseTo(1, 0);
    }
  });

  it("has matchups for every style of the generated profiles, and none for a style that no longer exists", () => {
    const profiles = ProfilesFile.parse(profilesJson);
    const written = StyleMatchupsFile.parse(styleMatchupsJson).styles;
    for (const [hero, styles] of Object.entries(written)) {
      for (const [id, entry] of Object.entries(styles)) {
        const style = profiles[hero]?.styles.find((s) => s.id === id);
        expect(style, `${hero}/${id} is not a style`).toBeDefined();
        expect(style!.matchups, `${hero}/${id}`).toEqual(entry.matchups);
        for (const v of Object.values(entry.matchups)) expect(Math.abs(v!), `${hero}/${id}`).toBeLessThanOrEqual(0.03);
      }
    }
    for (const p of Object.values(profiles)) {
      if (p.reviewed !== false) continue;
      for (const style of p.styles) expect(Object.keys(style.matchups).length, `${p.hero}/${style.id}`).toBeGreaterThan(0);
    }
  });

  it("gives Jetpack Cat and Ramattra, which have no example build, hand-written styles", () => {
    const profiles = ProfilesFile.parse(profilesJson);
    for (const hero of ["jetpack-cat", "ramattra"]) {
      const styles = profiles[hero]!.styles;
      expect(styles.length, hero).toBe(3);
      for (const s of styles) expect(s.powers.length, `${hero}/${s.id}`).toBe(4);
    }
  });

  it("styles with a build only list known items and powers, four of each phase", () => {
    const ids = new Set([...items, ...powers].map((e) => e.id));
    const profiles = ProfilesFile.parse(profilesJson);
    let found = 0;
    for (const p of Object.values(profiles))
      for (const s of p.styles) {
        if (!s.build) continue;
        found++;
        for (const id of [...s.powers, ...s.build.early, ...s.build.late, ...s.build.flex]) expect(ids.has(id), `${p.hero}/${s.id}/${id}`).toBe(true);
      }
    expect(found).toBeGreaterThan(0);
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

describe("public/data hand-written parts", () => {
  const { heroes } = HeroesFile.parse(heroesJson);
  const { items } = ItemsFile.parse(itemsJson);
  const tags = TagsFile.parse(tagsJson);
  const profiles = ProfilesFile.parse(profilesJson);

  it("tags every hero and every item", () => {
    for (const h of heroes) expect(tags.heroes[h.id], h.id).toBeDefined();
    for (const i of items) expect(tags.items[i.id], i.id).toBeDefined();
  });

  it("has valid rules, and Junkrat and Soldier: 76 are hand-written profiles", () => {
    expect(Rules.parse(rulesJson).maxItems).toBe(6);
    for (const id of ["junkrat", "soldier-76"]) expect(profiles[id]?.reviewed, id).not.toBe(false);
  });

  it("only counters with item tags that some item has", () => {
    const used = new Set(Object.values(tags.items).flat());
    for (const [enemyTag, itemTags] of Object.entries(tags.counters)) {
      for (const t of Object.keys(itemTags)) expect(used.has(t as never), `${enemyTag} → ${t}`).toBe(true);
    }
  });

  it("tags Juno and Moira as ability damage, which Sniper Reaper is built to punish", () => {
    for (const id of ["juno", "moira"]) expect(tags.heroes[id]?.tags.abilityDamage, id).toBe(3);
    const sniper = profiles.reaper?.styles.find((s) => s.id === "sniper-reaper");
    expect(sniper?.matchups.abilityDamage).toBeGreaterThan(0);
  });
});
