import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { Item, Power } from "../src/data/schema";

/**
 * Manual corrections applied on top of the wiki data.
 * Every entry must say why it exists, so it can be dropped once the wiki is fixed,
 * and, when it comes from a patch, which one (the stale report then knows it is covered).
 */
const reason = {
  reason: z.string().min(1),
  /** Official patch the correction comes from (YYYY-MM-DD). */
  patch: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  /** The patch removed this entry from the game. */
  removed: z.literal(true).optional(),
};
const ItemOverride = Item.omit({ id: true }).partial().extend(reason).strict();
const PowerOverride = Power.omit({ id: true }).partial().extend(reason).strict();

export const OverridesFile = z
  .object({
    items: z.record(z.string(), ItemOverride).optional(),
    powers: z.record(z.string(), PowerOverride).optional(),
  })
  .strict();
export type OverridesFile = z.infer<typeof OverridesFile>;

export const OVERRIDES_DIR = join(import.meta.dirname, "..", "data", "overrides");

export async function loadOverrides(dir = OVERRIDES_DIR): Promise<OverridesFile[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  return Promise.all(
    files.map(async (f) => {
      try {
        return OverridesFile.parse(JSON.parse(await readFile(join(dir, f), "utf8")));
      } catch (e) {
        throw new Error(`data/overrides/${f}: ${(e as Error).message}`);
      }
    }),
  );
}

type OverrideMeta = { reason: string; patch?: string; removed?: true };

/** Returns a copy of `entries` with the overrides merged in, removed entries dropped. Unknown ids are an error. */
export function applyOverrides<T extends { id: string }>(
  entries: T[],
  overrides: Record<string, OverrideMeta> | undefined,
  kind: string,
): T[] {
  if (!overrides) return entries;
  const ids = new Set(entries.map((e) => e.id));
  for (const id of Object.keys(overrides)) {
    if (!ids.has(id)) throw new Error(`Override for unknown ${kind} "${id}"`);
  }
  return entries.flatMap((e) => {
    const o = overrides[e.id];
    if (!o) return [e];
    if (o.removed) return [];
    const { reason: _reason, patch: _patch, removed: _removed, ...values } = o;
    return [{ ...e, ...values }];
  });
}

/** Every override, flattened, for the stale report. */
export function overrideRefs(files: OverridesFile[]): { kind: "item" | "power"; id: string; patch?: string }[] {
  return files.flatMap((f) => [
    ...Object.entries(f.items ?? {}).map(([id, o]) => ({ kind: "item" as const, id, patch: o.patch })),
    ...Object.entries(f.powers ?? {}).map(([id, o]) => ({ kind: "power" as const, id, patch: o.patch })),
  ]);
}
