/**
 * Refreshes data/tags/items.json from public/data/items.json:
 * suggests tags for items not reviewed yet, keeps the reviewed ones.
 *
 *   npm run data:update && npm run tags:suggest
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ItemsFile } from "../src/data/schema";
import { loadItemTags, refreshItemTags, saveItemTags } from "./tags/items-file";

async function main(): Promise<void> {
  const raw = await readFile(join(import.meta.dirname, "..", "public", "data", "items.json"), "utf8");
  const { items } = ItemsFile.parse(JSON.parse(raw));
  const { tags, dropped } = refreshItemTags(items, await loadItemTags());
  await saveItemTags(tags);

  const entries = Object.values(tags);
  const reviewed = entries.filter((t) => t.reviewed).length;
  console.log(`${entries.length} items: ${reviewed} reviewed, ${entries.length - reviewed} suggested.`);
  for (const id of dropped) console.warn(`dropped tags of "${id}" (item no longer exists)`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
