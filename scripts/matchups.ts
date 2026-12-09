/** Hero-against-hero matchup ratings (data/matchups.json): resolving and cross-checks. */
import type { Matchups, MatchupsSource } from "../src/data/schema";

const key = (a: string, b: string) => [a, b].sort().join(">");

/**
 * Symmetric matrix from what each hero's page reports. A duel reported by both pages is the average of the two
 * (the second one with its sign flipped); a duel reported by one page gets its opposite on the other side.
 * A pair listed as unreliable counts for half.
 */
export function resolveMatchups(source: MatchupsSource): Matchups {
  const unreliable = new Set(source.unreliable.map(([a, b]) => key(a, b)));
  const heroes = new Set([...Object.keys(source.ratings), ...Object.values(source.ratings).flatMap((r) => Object.keys(r))]);
  const out: Matchups = {};
  for (const a of heroes) out[a] = {};
  for (const a of heroes) {
    for (const b of heroes) {
      if (a >= b) continue;
      const ab = source.ratings[a]?.[b];
      const ba = source.ratings[b]?.[a];
      if (ab === undefined && ba === undefined) continue;
      const values = [ab, ba === undefined ? undefined : -ba].filter((v): v is number => v !== undefined);
      const mean = values.reduce((s, v) => s + v, 0) / values.length;
      const rating = Math.round((unreliable.has(key(a, b)) ? mean / 2 : mean) * 100) / 100;
      out[a]![b] = rating;
      out[b]![a] = -rating;
    }
  }
  return out;
}

/** Errors for unknown heroes, warnings for two pages that disagree about a duel. */
export function checkMatchups(source: MatchupsSource, heroIds: string[]): { errors: string[]; warnings: string[] } {
  const known = new Set(heroIds);
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const [a, row] of Object.entries(source.ratings)) {
    if (!known.has(a)) errors.push(`data/matchups.json: unknown hero "${a}"`);
    for (const [b, x] of Object.entries(row)) {
      if (!known.has(b)) errors.push(`data/matchups.json: unknown enemy "${b}" in ${a}`);
      if (a === b) errors.push(`data/matchups.json: ${a} against itself`);
      const y = source.ratings[b]?.[a];
      if (y !== undefined && a < b && Math.abs(x + y) > 4) warnings.push(`data/matchups.json: ${a} and ${b} disagree (${x} against ${y})`);
    }
  }
  for (const [a, b] of source.unreliable) {
    if (!known.has(a) || !known.has(b)) errors.push(`data/matchups.json: unknown hero in unreliable pair ${a}, ${b}`);
  }
  for (const id of heroIds) if (!source.ratings[id]) warnings.push(`data/matchups.json: no ratings for ${id}`);
  return { errors, warnings };
}
