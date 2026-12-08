import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { type Power, PowerTags } from "../../src/data/schema";
import { suggestPowerTags } from "./suggest";

export const POWER_TAGS_FILE = join(import.meta.dirname, "..", "..", "data", "tags", "powers.json");

/**
 * data/tags/powers.json: what each power counters and adds to its hero.
 * `reviewed: true` entries are never overwritten; the others are re-suggested.
 */
export const PowerTagsSource = z.record(
  z.string(),
  PowerTags.extend({ reviewed: z.boolean(), note: z.string().optional() }).strict(),
);
export type PowerTagsSource = z.infer<typeof PowerTagsSource>;

export async function loadPowerTags(file = POWER_TAGS_FILE): Promise<PowerTagsSource> {
  try {
    return PowerTagsSource.parse(JSON.parse(await readFile(file, "utf8")));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw new Error(`data/tags/powers.json: ${(e as Error).message}`);
  }
}

export function refreshPowerTags(powers: Power[], current: PowerTagsSource): { tags: PowerTagsSource; dropped: string[] } {
  const tags: PowerTagsSource = {};
  for (const power of [...powers].sort((a, b) => a.id.localeCompare(b.id))) {
    const existing = current[power.id];
    tags[power.id] = existing?.reviewed ? existing : { ...suggestPowerTags(power), reviewed: false };
  }
  return { tags, dropped: Object.keys(current).filter((id) => !tags[id]) };
}

export async function savePowerTags(tags: PowerTagsSource, file = POWER_TAGS_FILE): Promise<void> {
  const lines = Object.entries(tags).map(([id, t]) => `  ${JSON.stringify(id)}: ${JSON.stringify(t)}`);
  await writeFile(file, `{\n${lines.join(",\n")}\n}\n`);
}
