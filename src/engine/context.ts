import type { ItemTag } from "../data/schema";
import { TUNING } from "./constants";
import type { Indexed } from "./data";

export interface Need {
  /** Enemy need (sum of tag levels × counter weights), after ally cover. */
  amount: number;
  /** Enemy hero ids that create the need, strongest first. */
  enemies: string[];
  /** Your hero or allies whose kit already covers it. */
  coveredBy: string[];
}

export type Needs = Partial<Record<ItemTag, Need>>;

/**
 * What the enemy team calls for: each enemy tag (and role) raises the need for the
 * item tags that counter it. Heroes on your side that already provide a counter
 * (Ana's grenade → antiHeal) lower that need.
 */
export function computeNeeds(data: Indexed, input: { hero: string; enemies: string[]; allies?: string[] }): Needs {
  const contributions = new Map<ItemTag, Map<string, number>>();
  for (const enemy of input.enemies) {
    const t = data.heroTags(enemy);
    const sources: [string, number][] = [...Object.entries(t.tags), [t.role, 1]];
    for (const [tag, level] of sources) {
      const counters = data.tags.counters[tag as keyof typeof data.tags.counters] ?? {};
      for (const [itemTag, weight] of Object.entries(counters) as [ItemTag, number][]) {
        const byEnemy = contributions.get(itemTag) ?? new Map<string, number>();
        byEnemy.set(enemy, (byEnemy.get(enemy) ?? 0) + level * weight);
        contributions.set(itemTag, byEnemy);
      }
    }
  }

  const ownSide = [input.hero, ...(input.allies ?? [])];
  const needs: Needs = {};
  for (const [itemTag, byEnemy] of contributions) {
    const coveredBy = ownSide.filter((h) => data.heroTags(h).provides.includes(itemTag));
    const total = [...byEnemy.values()].reduce((a, b) => a + b, 0);
    needs[itemTag] = {
      amount: total * TUNING.allyCoverFactor ** coveredBy.length,
      enemies: [...byEnemy.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id),
      coveredBy,
    };
  }
  return needs;
}
