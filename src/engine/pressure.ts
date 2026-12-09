import type { Profile } from "../data/schema";
import { TUNING } from "./constants";
import type { Indexed } from "./data";

/** How the enemy team matches up against the hero, from Counterwatch's hero-against-hero ratings. */
export interface Pressure {
  /** Sum of the ratings: positive when the enemies counter the hero, negative when the hero counters them. */
  total: number;
  /** Multiplier of the survival stats' weights. */
  survivalFactor: number;
  /** Enemies that counter the hero, worst first (rating above 0). */
  threats: { enemy: string; rating: number }[];
  /** Enemies the hero counters, best first (rating below 0). */
  prey: { enemy: string; rating: number }[];
}

/** Stats that keep the hero alive. */
const SURVIVAL_STATS = ["health", "armor", "shields", "healthArmorShields", "abilityDamageReduction", "weaponDamageReduction", "criticalDamageReduction"];

export function survivalFactor(total: number): number {
  const { gain, range } = TUNING.pressure;
  return Math.min(range[1]!, Math.max(range[0]!, 1 + gain * total));
}

/** Rating of each listed enemy against the hero (unknown duels count 0). The same enemy twice counts twice. */
export function matchupPressure(data: Indexed, hero: string, enemies: string[]): Pressure {
  const ratings = enemies.map((enemy) => ({ enemy, rating: data.matchups[hero]?.[enemy] ?? 0 }));
  const total = ratings.reduce((sum, r) => sum + r.rating, 0);
  const sorted = [...ratings].sort((a, b) => b.rating - a.rating);
  return {
    total,
    survivalFactor: survivalFactor(total),
    threats: sorted.filter((r) => r.rating > 0),
    prey: sorted.filter((r) => r.rating < 0).reverse(),
  };
}

/** The profile with its survival weights scaled: a lost matchup asks for more survival, a won one for less. */
export function withSurvivalFactor(profile: Profile, factor: number): Profile {
  if (factor === 1) return profile;
  const stats = { ...profile.stats };
  for (const s of SURVIVAL_STATS) if (s in stats) stats[s] = stats[s]! * factor;
  return { ...profile, stats };
}
