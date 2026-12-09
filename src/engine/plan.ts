import type { Power, Style } from "../data/schema";
import { BuildEvaluator, bestBuild, type BuildLimits } from "./build";
import { TUNING } from "./constants";
import { computeNeeds, type EnemyPowers } from "./context";
import { type GameData, type Indexed, indexData } from "./data";
import { getMode, type ModeId, roundCompletionCash } from "./modes";
import { type PersonalResults, personalFactor } from "./personal";
import { matchupPressure, type Pressure, withSurvivalFactor } from "./pressure";
import { choosePowers } from "./powers";
import { roundProbabilities, type Score } from "./probability";
import { type Fit, matchupFit, styledProfile } from "./style";
import type { Context, Reason, Valued } from "./value";

export interface PlanInput {
  hero: string;
  /** Enemy hero ids (usually 5). */
  enemies: string[];
  /** Allied hero ids, optional. */
  allies?: string[];
  /** Powers the enemies have taken, when known: { juno: ["juno-marswalking"] }. */
  enemyPowers?: EnemyPowers;
  /** Force a style of the hero's profile instead of picking the best one. */
  style?: string;
  mode: ModeId;
  /** Results of the user's own games with this hero, by style id; nudges the style choice. */
  personal?: PersonalResults;
  /** Match in progress: the round about to start (in the Armory), cash, items and powers held, score. */
  state?: { round: number; cash: number; items: string[]; powers: string[]; score?: Score };
  /** Chance to win each round; 0.5 by default. */
  winChance?: number;
}

export interface Pick {
  id: string;
  points: number;
  reasons: Reason[];
}

export interface RoundPlan {
  round: number;
  /** Probability that this round is played at all. */
  probability: number;
  /** Cash in the Armory before buying. */
  cashAvailable: number;
  power: Pick | null;
  buy: Pick[];
  sell: string[];
  /** Items held during the round. */
  items: string[];
  /** Cash left after the Armory. */
  cashLeft: number;
  /** Value of the build during this round, every held item with its reasons. */
  value: number;
  details: Pick[];
}

export interface StyleSummary {
  id: string;
  name: string;
  description: string;
  /** Sum over rounds of probability × build value. */
  expectedValue: number;
  /** How the style fares against this enemy team. */
  fit: Fit;
  /** Multiplier from the user's own results with this style (1 without any). */
  personal: number;
  /** expectedValue × fit factor × personal: how styles are compared. */
  score: number;
}

export interface Plan {
  hero: string;
  mode: ModeId;
  rounds: RoundPlan[];
  /** Sum over rounds of probability × build value: what the search maximises. */
  expectedValue: number;
  /** The style played (null for a hero without styles), and all styles compared, best first. */
  style: StyleSummary | null;
  styles: StyleSummary[];
  /** How the enemy team matches up against the hero (ratings from Counterwatch), which shifts the build towards survival or damage. */
  pressure: Pressure;
}

interface BeamState {
  items: string[];
  cash: number;
  expected: number;
  rounds: RoundPlan[];
}

function makeContext(data: Indexed, input: PlanInput, style: Style | null): Context {
  const profile = data.profiles[input.hero]!;
  return {
    data,
    hero: input.hero,
    profile: withSurvivalFactor(styledProfile(profile, style), matchupPressure(data, input.hero, input.enemies).survivalFactor),
    style,
    needs: computeNeeds(data, input),
    healsAllies: (data.heroTags(input.hero).tags.healer ?? 0) > 0,
  };
}

const toPick = (id: string, v: Valued): Pick => ({ id, points: v.points, reasons: [...v.reasons].sort((a, b) => b.points - a.points) });

/**
 * Plan of a match, round by round: the power to take at each power round, and the
 * items to buy and sell in the Armory. When the hero has styles (Junkrat: grenades,
 * mines, traps), each style is planned and the best one against the enemy team
 * is kept: its plan's value times its matchup factor.
 */
export function planMatch(gameData: GameData | Indexed, input: PlanInput): Plan {
  const data = "item" in gameData ? gameData : indexData(gameData);
  const profile = data.profiles[input.hero];
  if (!profile) throw new Error(`No profile for hero "${input.hero}"`);
  for (const enemy of input.enemies) data.heroTags(enemy); // fails early on an unknown enemy

  let styles: (Style | null)[] = profile.styles.length ? profile.styles : [null];
  if (input.style) {
    const forced = profile.styles.find((s) => s.id === input.style);
    if (!forced) throw new Error(`Unknown style "${input.style}" for hero "${input.hero}"`);
    styles = [forced];
  }

  const planned = styles.map((style) => {
    const plan = planStyle(data, input, style);
    const fit = matchupFit(data, style, input.enemies, input.enemyPowers);
    const personal = style ? personalFactor(input.personal?.[style.id]) : 1;
    const score = plan.expectedValue * fit.factor * personal;
    const summary: StyleSummary | null = style && {
      id: style.id,
      name: style.name,
      description: style.description,
      expectedValue: plan.expectedValue,
      fit,
      personal,
      score,
    };
    return { plan, summary, score };
  });
  planned.sort((a, b) => b.score - a.score);
  const best = planned[0]!;
  return {
    ...best.plan,
    pressure: matchupPressure(data, input.hero, input.enemies),
    style: best.summary,
    styles: planned.flatMap((p) => (p.summary ? [p.summary] : [])),
  };
}

/**
 * Plan for one style. Each round's build counts as much as the round is likely
 * to be played. A beam search keeps several plans per round (spending all the
 * cash, or saving part of it), which matters when items sell below their price.
 */
function planStyle(data: Indexed, input: PlanInput, style: Style | null): Omit<Plan, "style" | "styles" | "pressure"> {
  const { rules } = data;
  const mode = getMode(rules, input.mode);
  const ctx = makeContext(data, input, style);

  const start = input.state ?? { round: 1, cash: rules.startingCash, items: [], powers: [] };
  const score = input.state?.score ?? { us: 0, them: 0 };
  if (score.us + score.them !== start.round - 1) {
    throw new Error(`Score ${score.us}-${score.them} does not match round ${start.round}`);
  }
  const probabilities = roundProbabilities(mode, score, input.winChance ?? TUNING.roundWinChance);
  const rounds = [...probabilities.keys()];

  // Powers: the ones held, then the best ones for the power rounds still to come.
  const slotsLeft = Math.max(0, rules.maxPowers - start.powers.length);
  const nextPowerRounds = slotsLeft ? mode.powerRounds.filter((r) => r >= start.round).slice(-slotsLeft) : [];
  const picks = choosePowers(ctx, nextPowerRounds, start.powers);
  const powersAt = (round: number): Power[] => [
    ...start.powers.map((id) => data.power(id)),
    ...picks.filter((p) => p.round <= round).map((p) => data.power(p.power)),
  ];

  const limitsFor = (cash: number): BuildLimits => ({
    cash,
    maxItems: rules.maxItems,
    maxGadgets: rules.maxGadgets,
    sellRefund: rules.sellRefund,
  });
  const income = (round: number) => roundCompletionCash(rules, input.mode, round) + rules.modes[input.mode].estimatedPerformanceCash;

  let beam: BeamState[] = [{ items: [...start.items].sort(), cash: start.cash, expected: 0, rounds: [] }];
  for (const round of rounds) {
    const p = probabilities.get(round)!;
    const ev = new BuildEvaluator({ ...ctx, timing: { round, rounds: rules.modes[input.mode].maxRounds } }, powersAt(round));
    // Value of a credit kept for later rounds: average value per credit of a full build.
    const later = rounds.filter((r) => r > round).reduce((a, r) => a + probabilities.get(r)!, 0);
    const pick = picks.find((x) => x.round === round);

    const next: (BeamState & { rank: number })[] = [];
    const seen = new Set<string>();
    for (const state of beam) {
      for (const share of [1, 0.6, 0.3, 0]) {
        const build = bestBuild(ev, state.items, limitsFor(state.cash * share));
        const items = build.items;
        const cashLeft = state.cash - (state.cash * share - build.cash);
        const key = `${items.join(",")}|${Math.round(cashLeft)}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const details = ev.details(items);
        const plan: RoundPlan = {
          round,
          probability: p,
          cashAvailable: state.cash,
          power: pick ? toPick(pick.power, pick.value) : null,
          buy: items.filter((id) => !state.items.includes(id)).map((id) => toPick(id, details.items.get(id)!)),
          sell: state.items.filter((id) => !items.includes(id)),
          items,
          cashLeft,
          value: details.total,
          details: items.map((id) => toPick(id, details.items.get(id)!)),
        };
        const expected = state.expected + p * details.total;
        const cashAfter = cashLeft + income(round);
        next.push({
          items,
          cash: cashAfter,
          expected,
          rounds: [...state.rounds, plan],
          // Optimistic rank: the build stays, and saved cash buys value at the reference rate.
          rank: expected + later * (details.total + cashAfter * referenceRate(ev, rules.maxItems)),
        });
      }
    }
    next.sort((a, b) => b.rank - a.rank || b.expected - a.expected);
    beam = next.slice(0, TUNING.beamWidth);
  }

  const best = [...beam].sort((a, b) => b.expected - a.expected)[0]!;
  // Styles are compared on the value of what they buy, without the bonus a style build gives its own items.
  const plain = style?.build ? { ...ctx, style: { ...style, build: undefined } } : ctx;
  const expectedValue = style?.build
    ? best.rounds.reduce((sum, r) => {
        const ev = new BuildEvaluator({ ...plain, timing: { round: r.round, rounds: mode.maxRounds } }, powersAt(r.round));
        return sum + r.probability * ev.value(r.items);
      }, 0)
    : best.expected;
  return { hero: input.hero, mode: input.mode, rounds: best.rounds, expectedValue };
}

const rates = new WeakMap<BuildEvaluator, number>();

/** Value per credit of the best items, taken one by one: a cautious price for cash kept for later. */
function referenceRate(ev: BuildEvaluator, maxItems: number): number {
  let rate = rates.get(ev);
  if (rate === undefined) {
    const top = ev.candidates
      // The style build's bonus steers what to buy; it says nothing about what a saved credit is worth.
      .map((i) => {
        const base = ev.baseOf(i.id);
        return { value: base.points - base.reasons.reduce((a, r) => a + (r.kind === "styleBuild" ? r.points : 0), 0), cost: i.cost };
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, maxItems);
    const cost = top.reduce((a, t) => a + t.cost, 0);
    rate = cost ? (top.reduce((a, t) => a + t.value, 0) / cost) * 0.5 : 0;
    rates.set(ev, rate);
  }
  return rate;
}
