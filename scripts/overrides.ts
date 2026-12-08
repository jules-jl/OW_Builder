import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { Item, Power } from "../src/data/schema";

/**
 * Manual corrections applied on top of the wiki data.
 * Every entry must say why it exists, so it can be dropped once the wiki is fixed,
 * and, when it comes from a patch, which one (the stale report then knows it is covered).
 */
const meta = {
  reason: z.string().min(1),
  /** Official patch the correction comes from (YYYY-MM-DD). */
  patch: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  /** What could not be sourced and must be checked in game (listed in the stale report). */
  verify: z.string().min(1).optional(),
};
const removed = { removed: z.literal(true).optional() };

const ItemPatch = Item.omit({ id: true }).partial().extend(meta).extend(removed).strict();
const PowerPatch = Power.omit({ id: true }).partial().extend(meta).extend(removed).strict();
const NewItem = Item.omit({ id: true }).extend(meta).strict();
const NewPower = Power.omit({ id: true }).extend(meta).strict();

export const OverridesFile = z
  .object({
    /** Changes to entries from the wiki, keyed by id. `removed: true` drops the entry. */
    items: z.record(z.string(), ItemPatch).optional(),
    powers: z.record(z.string(), PowerPatch).optional(),
    /** Entries the wiki does not have yet, keyed by their new id. */
    newItems: z.record(z.string(), NewItem).optional(),
    newPowers: z.record(z.string(), NewPower).optional(),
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

type Meta = { reason: string; patch?: string; verify?: string; removed?: true };

function stripMeta<T extends Meta>(o: T): Omit<T, keyof Meta> {
  const { reason: _r, patch: _p, verify: _v, removed: _d, ...values } = o;
  return values;
}

/** Returns a copy of `entries` with the overrides merged in, removed entries dropped. Unknown ids are an error. */
export function applyOverrides<T extends { id: string }>(
  entries: T[],
  overrides: Record<string, Meta> | undefined,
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
    return [{ ...e, ...stripMeta(o) }];
  });
}

/**
 * Appends entries the wiki does not have. When the wiki already has the id,
 * the wiki wins and a warning says the override can go.
 */
export function addEntries<T extends { id: string }>(
  entries: T[],
  additions: Record<string, Omit<T, "id"> & Meta> | undefined,
  kind: string,
  warnings: string[],
): T[] {
  if (!additions) return entries;
  const ids = new Set(entries.map((e) => e.id));
  const added: T[] = [];
  for (const [id, a] of Object.entries(additions)) {
    if (ids.has(id)) {
      warnings.push(`new ${kind} "${id}" is now on the wiki: remove it from data/overrides/`);
      continue;
    }
    ids.add(id);
    added.push({ id, ...stripMeta(a) } as unknown as T);
  }
  return [...entries, ...added];
}

/** Applies every override file: additions first, so a later file can patch an added entry. */
export function applyAllOverrides(
  files: OverridesFile[],
  data: { items: Item[]; powers: Power[] },
): { items: Item[]; powers: Power[]; warnings: string[] } {
  const warnings: string[] = [];
  let { items, powers } = data;
  for (const f of files) {
    items = addEntries(items, f.newItems, "item", warnings);
    powers = addEntries(powers, f.newPowers, "power", warnings);
  }
  for (const f of files) {
    items = applyOverrides(items, f.items, "item");
    powers = applyOverrides(powers, f.powers, "power");
  }
  return { items, powers, warnings };
}

export interface OverrideRef {
  kind: "item" | "power";
  id: string;
  patch?: string;
  verify?: string;
  /** The override adds this entry (it is not on the wiki). */
  added: boolean;
}

/** Every override, flattened, for the stale report. */
export function overrideRefs(files: OverridesFile[]): OverrideRef[] {
  const refs = (kind: "item" | "power", added: boolean, record: Record<string, Meta> | undefined) =>
    Object.entries(record ?? {}).map(([id, o]) => ({ kind, id, patch: o.patch, verify: o.verify, added }));
  return files.flatMap((f) => [
    ...refs("item", false, f.items),
    ...refs("power", false, f.powers),
    ...refs("item", true, f.newItems),
    ...refs("power", true, f.newPowers),
  ]);
}
