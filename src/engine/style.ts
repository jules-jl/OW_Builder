import type { HeroTag, Profile, Style } from "../data/schema";
import { TUNING } from "./constants";
import { type EnemyPowers, enemyTags } from "./context";
import type { Indexed } from "./data";

/** The profile played with a style: the style's weights and shares replace the base ones. */
export function styledProfile(profile: Profile, style: Style | null): Profile {
  if (!style) return profile;
  const styled = {
    ...profile,
    stats: { ...profile.stats, ...style.stats },
    abilities: Object.keys(style.abilities).length ? style.abilities : profile.abilities,
  };
  return style.burst ? withBurst(styled, style.burst) : styled;
}

/** Stats that kill fast. */
const DAMAGE_STATS = ["weaponPower", "abilityPower", "attackSpeed", "criticalDamage", "cooldownReduction"];
/** Stats that sustain a long fight: survival and lifesteal. */
const SUSTAIN_STATS = [
  "health", "armor", "shields", "healthArmorShields", "abilityDamageReduction", "weaponDamageReduction", "criticalDamageReduction",
  "weaponLifesteal", "abilityLifesteal",
];

/** The profile with the damage weights raised and the sustain weights lowered by `burst` (0 to 1). */
export function withBurst(profile: Profile, burst: number): Profile {
  const { damageGain, sustainLoss } = TUNING.burst;
  const stats = { ...profile.stats };
  for (const s of DAMAGE_STATS) if (s in stats) stats[s] = stats[s]! * (1 + damageGain * burst);
  for (const s of SUSTAIN_STATS) if (s in stats) stats[s] = stats[s]! * (1 - sustainLoss * burst);
  return { ...profile, stats };
}

export interface MatchupReason {
  tag: HeroTag;
  /** Change of effectiveness from this tag, summed over enemies (0.06 = +6 %). */
  delta: number;
  /** Enemies carrying the tag, strongest first. */
  enemies: string[];
}

export interface Fit {
  /** Multiplier of the style's value against these enemies. */
  factor: number;
  reasons: MatchupReason[];
}

/** How well a style fares against the enemy team, from its matchups and the enemies' tags. */
export function matchupFit(data: Indexed, style: Style | null, enemies: string[], enemyPowers: EnemyPowers = {}): Fit {
  if (!style) return { factor: 1, reasons: [] };
  const byTag = new Map<HeroTag, { delta: number; enemies: [string, number][] }>();
  for (const enemy of enemies) {
    for (const [tag, level] of Object.entries(enemyTags(data, enemy, enemyPowers)) as [HeroTag, number][]) {
      const perLevel = style.matchups[tag];
      if (!perLevel) continue;
      const entry = byTag.get(tag) ?? { delta: 0, enemies: [] };
      entry.delta += perLevel * level;
      entry.enemies.push([enemy, level]);
      byTag.set(tag, entry);
    }
  }
  const reasons = [...byTag.entries()]
    .map(([tag, e]) => ({ tag, delta: e.delta, enemies: e.enemies.sort((a, b) => b[1] - a[1]).map(([id]) => id) }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.tag.localeCompare(b.tag));
  const total = reasons.reduce((a, r) => a + r.delta, 0);
  const [min, max] = TUNING.fitRange;
  return { factor: Math.min(max, Math.max(min, 1 + total)), reasons };
}
