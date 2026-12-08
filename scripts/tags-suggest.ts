/**
 * Refreshes data/tags/items.json and data/tags/powers.json from public/data/:
 * suggests tags for entries not reviewed yet, keeps the reviewed ones.
 *
 *   npm run data:update && npm run tags:suggest
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ItemsFile, PowersFile } from "../src/data/schema";
import { loadItemTags, refreshItemTags, saveItemTags } from "./tags/items-file";
import { loadPowerTags, refreshPowerTags, savePowerTags } from "./tags/powers-file";

const read = async (file: string) => JSON.parse(await readFile(join(import.meta.dirname, "..", "public", "data", file), "utf8"));

function report(kind: string, entries: { reviewed: boolean }[], dropped: string[]): void {
  const reviewed = entries.filter((t) => t.reviewed).length;
  console.log(`${entries.length} ${kind}: ${reviewed} reviewed, ${entries.length - reviewed} suggested.`);
  for (const id of dropped) console.warn(`dropped tags of ${kind} "${id}" (no longer exists)`);
}

async function main(): Promise<void> {
  const { items } = ItemsFile.parse(await read("items.json"));
  const itemTags = refreshItemTags(items, await loadItemTags());
  await saveItemTags(itemTags.tags);
  report("items", Object.values(itemTags.tags), itemTags.dropped);

  const { powers } = PowersFile.parse(await read("powers.json"));
  const powerTags = refreshPowerTags(powers, await loadPowerTags());
  await savePowerTags(powerTags.tags);
  report("powers", Object.values(powerTags.tags), powerTags.dropped);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
