import type { Power } from "../data/schema";
import { TUNING } from "./constants";
import { abilityShare, type Context, type Reason, type Valued } from "./value";

/**
 * Value of a power for the hero. Powers have no numbers in the data, so the score
 * relies on how much the affected ability matters to the hero, and on the wiki's
 * example builds (Blizzard's own suggestions).
 */
export function powerValue(ctx: Context, power: Power): Valued {
  const share = abilityShare(ctx.profile, power.affectedAbility);
  const reasons: Reason[] = [
    { kind: "ability", ability: power.affectedAbility ?? "?", share, points: share * TUNING.powerAbilityPoints },
  ];
  for (const build of ctx.data.hero(ctx.hero).exampleBuilds) {
    if (build.powers.includes(power.id)) reasons.push({ kind: "example", build: build.name, points: TUNING.examplePowerPoints });
  }
  return { points: reasons.reduce((a, r) => a + r.points, 0), reasons };
}

export interface PowerPick {
  round: number;
  power: string;
  value: Valued;
}

/**
 * Best power at each power round still to come. Powers already taken stay and are
 * not offered again. Ties are broken by name, so the result is stable.
 */
export function choosePowers(ctx: Context, rounds: number[], taken: string[] = []): PowerPick[] {
  const available = ctx.data.powers
    .filter((p) => p.hero === ctx.hero && !taken.includes(p.id))
    .map((p) => ({ power: p, value: powerValue(ctx, p) }))
    .sort((a, b) => b.value.points - a.value.points || a.power.name.localeCompare(b.power.name));
  return rounds.slice(0, available.length).map((round, i) => ({ round, power: available[i]!.power.id, value: available[i]!.value }));
}
