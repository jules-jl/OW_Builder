/**
 * Writes data/profiles/<hero>.json for every hero without a profile, and refreshes the ones still
 * marked `reviewed: false`. A profile without that mark (or with `reviewed: true`) is never touched.
 *
 *   npm run data:update && npm run profiles:generate
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { HeroesFile, ItemsFile, PowersFile, Profile, StyleMatchupsFile, CustomStylesFile } from "../src/data/schema";
import { generateProfile } from "./profiles/generate";

const ROOT = join(import.meta.dirname, "..");
const read = async (path: string) => JSON.parse(await readFile(join(ROOT, path), "utf8"));

async function main(): Promise<void> {
  const { heroes } = HeroesFile.parse(await read("public/data/heroes.json"));
  const { items } = ItemsFile.parse(await read("public/data/items.json"));
  const { powers } = PowersFile.parse(await read("public/data/powers.json"));
  const powerIds = new Set(powers.map((p) => p.id));
  const styleMatchups = StyleMatchupsFile.parse(await read("data/style-matchups.json"));
  const custom = CustomStylesFile.parse(await read("data/custom-styles.json"));
  const roles = (await read("data/tags/heroes.json")) as Record<string, { role: "tank" | "damage" | "support" }>;

  let written = 0;
  let kept = 0;
  for (const hero of heroes) {
    const file = join(ROOT, "data", "profiles", `${hero.id}.json`);
    const existing = await readFile(file, "utf8").then((t) => Profile.parse(JSON.parse(t)), () => null);
    if (existing && existing.reviewed !== false) {
      kept++;
      continue;
    }
    const role = roles[hero.id]?.role;
    if (!role) throw new Error(`data/tags/heroes.json has no role for "${hero.id}"`);
    await writeFile(file, JSON.stringify(generateProfile(hero, role, items, powerIds, styleMatchups, custom), null, 2) + "\n");
    written++;
  }
  console.log(`${written} profiles generated, ${kept} reviewed ones kept.`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
