import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { type Item, ItemTag } from "../../src/data/schema";
import { suggestItemTags } from "./suggest";

export const ITEM_TAGS_FILE = join(import.meta.dirname, "..", "..", "data", "tags", "items.json");

/**
 * data/tags/items.json: tags of every item. `reviewed: true` entries were checked
 * by hand and are never overwritten; the others are re-suggested on each run.
 */
export const ItemTagsSource = z.record(
  z.string(),
  z.object({ tags: z.array(ItemTag), reviewed: z.boolean(), note: z.string().optional() }).strict(),
);
export type ItemTagsSource = z.infer<typeof ItemTagsSource>;

export async function loadItemTags(file = ITEM_TAGS_FILE): Promise<ItemTagsSource> {
  try {
    return ItemTagsSource.parse(JSON.parse(await readFile(file, "utf8")));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw new Error(`data/tags/items.json: ${(e as Error).message}`);
  }
}

/**
 * Suggests tags for every item not reviewed yet, keeps reviewed ones,
 * and drops entries of items that no longer exist (reported in `dropped`).
 */
export function refreshItemTags(items: Item[], current: ItemTagsSource): { tags: ItemTagsSource; dropped: string[] } {
  const tags: ItemTagsSource = {};
  for (const item of [...items].sort((a, b) => a.id.localeCompare(b.id))) {
    const existing = current[item.id];
    tags[item.id] = existing?.reviewed ? existing : { tags: suggestItemTags(item), reviewed: false };
  }
  const dropped = Object.keys(current).filter((id) => !tags[id]);
  return { tags, dropped };
}

export async function saveItemTags(tags: ItemTagsSource, file = ITEM_TAGS_FILE): Promise<void> {
  // One line per item keeps the file easy to review and to diff.
  const lines = Object.entries(tags).map(([id, t]) => `  ${JSON.stringify(id)}: ${JSON.stringify(t)}`);
  await writeFile(file, `{\n${lines.join(",\n")}\n}\n`);
}
