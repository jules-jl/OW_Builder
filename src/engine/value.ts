import type { Buff, Item, ItemTag, Power, Profile, Style } from "../data/schema";
import { TUNING } from "./constants";
import type { Needs } from "./context";
import type { Indexed } from "./data";

/** Why something is worth its points. Formatted for display by explain.ts. */
export type Reason =
  | { kind: "stat"; buff: Buff; points: number }
  | { kind: "effect"; points: number }
  | { kind: "counter"; tag: ItemTag; enemies: string[]; coveredBy: string[]; points: number }
  | { kind: "synergy"; power: string; ability: string; points: number }
  | { kind: "ability"; ability: string; share: number; points: number }
  | { kind: "example"; build: string; points: number }
  | { kind: "style"; style: string; points: number }
  | { kind: "styleBuild"; style: string; phase: "early" | "late" | "flex"; points: number };

export interface Valued {
  points: number;
  reasons: Reason[];
}

export interface Context {
  data: Indexed;
  hero: string;
  /** The hero's profile, with the style played already applied. */
  profile: Profile;
  style: Style | null;
  needs: Needs;
  /** The hero heals allies (needed by "requiresHealing" items). */
  healsAllies: boolean;
  /** Round being planned and the game's length: the late items of a style's build count only late. */
  timing?: { round: number; rounds: number };
}

export function abilityShare(profile: Profile, ability: string | undefined): number {
  if (!ability) return TUNING.unknownAbilityShare;
  return profile.abilities[ability] ?? TUNING.unknownAbilityShare;
}

/** Items this hero can buy: general items and its own. */
export function buyableItems(ctx: Context): Item[] {
  return ctx.data.items.filter((i) => i.hero === null || i.hero === ctx.hero);
}

/** Value of an item on its own: stats, special effect and synergy with held powers. Counters are added per build. */
export function itemBaseValue(ctx: Context, item: Item, powers: Power[]): Valued {
  const reasons: Reason[] = [];
  for (const buff of item.buffs) {
    const points = buff.ability
      ? buff.value * abilityShare(ctx.profile, buff.ability) * TUNING.scopedBuffFactor
      : buff.value * (ctx.profile.stats[buff.stat] ?? 0);
    if (points !== 0) reasons.push({ kind: "stat", buff, points });
  }

  const tags = ctx.data.itemTags(item.id);
  const usable = !tags.includes("requiresHealing") || ctx.healsAllies;
  if (item.description && usable) {
    const relevance = item.hero
      ? item.affectedAbility
        ? TUNING.effectAbilityBase + abilityShare(ctx.profile, item.affectedAbility)
        : 1
      : TUNING.generalEffectFactor;
    reasons.push({ kind: "effect", points: TUNING.effectPoints[item.rarity] * relevance });
  }

  const touched = new Set([item.affectedAbility, ...item.buffs.map((b) => b.ability)].filter(Boolean));
  for (const power of powers) {
    if (power.affectedAbility && touched.has(power.affectedAbility)) {
      reasons.push({ kind: "synergy", power: power.id, ability: power.affectedAbility, points: TUNING.powerSynergyPoints });
    }
  }
  const build = ctx.style?.build;
  const phase = build && (["early", "late", "flex"] as const).find((p) => build[p].includes(item.id));
  const tooSoon = phase === "late" && ctx.timing !== undefined && ctx.timing.round / ctx.timing.rounds < TUNING.lateFrom;
  if (ctx.style && phase && !tooSoon) {
    reasons.push({ kind: "styleBuild", style: ctx.style.name, phase, points: (item.cost / 1000) * TUNING.styleBuild[phase] });
  }
  return { points: sum(reasons), reasons };
}

export interface BuildValue {
  total: number;
  items: Map<string, Valued>;
}

/**
 * Value of a set of items: each item's base value, plus counter points scaled by the
 * item's rarity. The first item covering a need gets the full points, later ones
 * only a share of them.
 */
export function buildValue(
  ctx: Context,
  itemIds: string[],
  powers: Power[],
  baseOf: (id: string) => Valued = (id) => itemBaseValue(ctx, ctx.data.item(id), powers),
): BuildValue {
  const items = new Map<string, Valued>();
  for (const id of itemIds) {
    const base = baseOf(id);
    items.set(id, { points: base.points, reasons: [...base.reasons] });
  }

  const byBase = [...itemIds].sort((a, b) => items.get(b)!.points - items.get(a)!.points || a.localeCompare(b));
  const covered = new Map<ItemTag, number>();
  for (const id of byBase) {
    for (const tag of ctx.data.itemTags(id)) {
      const need = ctx.needs[tag];
      if (!need || need.amount <= 0) continue;
      const n = covered.get(tag) ?? 0;
      covered.set(tag, n + 1);
      const strength = TUNING.counterStrength[ctx.data.item(id).rarity];
      const points = need.amount * TUNING.contextPoints * strength * (n === 0 ? 1 : TUNING.extraCoverFactor);
      const v = items.get(id)!;
      v.reasons.push({ kind: "counter", tag, enemies: need.enemies, coveredBy: need.coveredBy, points });
      v.points += points;
    }
  }

  let total = 0;
  for (const v of items.values()) total += v.points;
  return { total, items };
}

function sum(reasons: Reason[]): number {
  return reasons.reduce((a, r) => a + r.points, 0);
}
