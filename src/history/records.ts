import type { PersonalResults } from "../engine/personal";

/** A finished game, recorded by the user. */
export interface MatchRecord {
  id: string;
  /** ISO date-time. */
  date: string;
  hero: string;
  mode: "quickplay" | "competitive";
  /** Style the plan recommended or the user played; null for a hero without styles. */
  style: string | null;
  result: "win" | "loss";
  enemies: string[];
  allies: string[];
  /** Build held at the end of the game. */
  items: string[];
  powers: string[];
}

const FORMAT_VERSION = 1;

const strings = (v: unknown): string[] | null =>
  Array.isArray(v) && v.every((x) => typeof x === "string" && x.length > 0) ? (v as string[]) : null;

/** The record when `v` has the right shape, else null. Unknown fields are dropped. */
export function readRecord(v: unknown): MatchRecord | null {
  if (typeof v !== "object" || v === null) return null;
  const r = v as Record<string, unknown>;
  const { id, date, hero, mode, style, result } = r;
  const enemies = strings(r.enemies);
  const allies = strings(r.allies);
  const items = strings(r.items);
  const powers = strings(r.powers);
  if (typeof id !== "string" || !id || typeof date !== "string" || Number.isNaN(Date.parse(date))) return null;
  if (typeof hero !== "string" || !hero) return null;
  if (mode !== "quickplay" && mode !== "competitive") return null;
  if (style !== null && typeof style !== "string") return null;
  if (result !== "win" && result !== "loss") return null;
  if (!enemies || !allies || !items || !powers) return null;
  return { id, date, hero, mode, style, result, enemies, allies, items, powers };
}

/** Reads a stored list, silently dropping malformed entries. */
export function readRecords(v: unknown): MatchRecord[] {
  return Array.isArray(v) ? v.flatMap((x) => readRecord(x) ?? []) : [];
}

/** JSON file the user can keep and import elsewhere. */
export function exportRecords(records: MatchRecord[]): string {
  return JSON.stringify({ version: FORMAT_VERSION, matches: records }, null, 2) + "\n";
}

export interface ImportResult {
  records: MatchRecord[];
  added: number;
  /** Entries that were malformed or already present. */
  skipped: number;
}

/** Merges an exported file into `existing`; a record already present (same id) is kept as it is. Throws when the text is not an export. */
export function importRecords(text: string, existing: MatchRecord[]): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Ce fichier n'est pas du JSON valide.");
  }
  const matches = (parsed as { matches?: unknown } | null)?.matches;
  if (!Array.isArray(matches)) throw new Error("Ce fichier n'est pas un export de parties.");
  const known = new Set(existing.map((r) => r.id));
  const added: MatchRecord[] = [];
  for (const m of matches) {
    const r = readRecord(m);
    if (r && !known.has(r.id)) {
      known.add(r.id);
      added.push(r);
    }
  }
  const records = [...existing, ...added].sort((a, b) => a.date.localeCompare(b.date));
  return { records, added: added.length, skipped: matches.length - added.length };
}

/** Wins and games per style of `hero`, in the shape the engine takes. Games without a style do not count. */
export function styleResults(records: MatchRecord[], hero: string): PersonalResults {
  const out: PersonalResults = {};
  for (const r of records) {
    if (r.hero !== hero || r.style === null) continue;
    const entry = (out[r.style] ??= { wins: 0, games: 0 });
    entry.games++;
    if (r.result === "win") entry.wins++;
  }
  return out;
}

export interface Tally {
  wins: number;
  games: number;
}

/** Record per hero, most played first. */
export function heroTallies(records: MatchRecord[]): [string, Tally][] {
  const by = new Map<string, Tally>();
  for (const r of records) {
    const t = by.get(r.hero) ?? { wins: 0, games: 0 };
    t.games++;
    if (r.result === "win") t.wins++;
    by.set(r.hero, t);
  }
  return [...by].sort((a, b) => b[1].games - a[1].games || a[0].localeCompare(b[0]));
}

/** A new id, unique enough for a personal log. */
export function newId(now = new Date()): string {
  return `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
