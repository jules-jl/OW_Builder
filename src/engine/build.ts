import type { Item, Power } from "../data/schema";
import { buildValue, buyableItems, type Context, itemBaseValue, type Valued } from "./value";

export interface BuildLimits {
  /** Cash that can be spent now. */
  cash: number;
  maxItems: number;
  maxGadgets: number;
  /** Share of the price given back when selling. */
  sellRefund: number;
}

export interface BuildResult {
  items: string[];
  value: number;
  /** Cash left after buying and selling. */
  cash: number;
}

/** Evaluates builds for one round (fixed powers), with item base values cached. */
export class BuildEvaluator {
  private readonly base = new Map<string, Valued>();
  readonly candidates: Item[];

  constructor(
    readonly ctx: Context,
    readonly powers: Power[],
  ) {
    this.candidates = buyableItems(ctx);
  }

  baseOf = (id: string): Valued => {
    let v = this.base.get(id);
    if (!v) {
      v = itemBaseValue(this.ctx, this.ctx.data.item(id), this.powers);
      this.base.set(id, v);
    }
    return v;
  };

  value(ids: string[]): number {
    return buildValue(this.ctx, ids, this.powers, this.baseOf).total;
  }

  details(ids: string[]) {
    return buildValue(this.ctx, ids, this.powers, this.baseOf);
  }
}

/** Cash needed to go from `owned` to `target`: new items at full price, sold ones refunded. */
export function cashNeeded(ev: BuildEvaluator, owned: string[], target: string[], sellRefund: number): number {
  let cash = 0;
  for (const id of target) if (!owned.includes(id)) cash += ev.ctx.data.item(id).cost;
  for (const id of owned) if (!target.includes(id)) cash -= ev.ctx.data.item(id).cost * sellRefund;
  return cash;
}

function fits(ev: BuildEvaluator, target: string[], limits: BuildLimits): boolean {
  if (target.length > limits.maxItems) return false;
  const gadgets = target.filter((id) => ev.ctx.data.item(id).category === "gadget").length;
  return gadgets <= limits.maxGadgets;
}

/**
 * Best set of items reachable from `owned` with the cash available: greedy filling
 * (by value per credit, and by raw value), then swaps of one item for another
 * until no swap improves the build.
 */
export function bestBuild(ev: BuildEvaluator, owned: string[], limits: BuildLimits): BuildResult {
  const affordable = (target: string[]) =>
    fits(ev, target, limits) && cashNeeded(ev, owned, target, limits.sellRefund) <= limits.cash;

  const greedy = (perCredit: boolean): string[] => {
    const target = [...owned];
    for (;;) {
      const current = ev.value(target);
      let best: { id: string; score: number } | null = null;
      for (const item of ev.candidates) {
        if (target.includes(item.id)) continue;
        const next = [...target, item.id];
        if (!affordable(next)) continue;
        const gain = ev.value(next) - current;
        if (gain <= 0) continue;
        const score = perCredit ? gain / item.cost : gain;
        if (!best || score > best.score || (score === best.score && item.id < best.id)) best = { id: item.id, score };
      }
      if (!best) return target;
      target.push(best.id);
    }
  };

  const improve = (start: string[]): string[] => {
    let target = start;
    let current = ev.value(target);
    for (let guard = 0; guard < 50; guard++) {
      let best: { target: string[]; value: number } | null = null;
      for (const out of [null, ...target]) {
        const kept = out === null ? target : target.filter((id) => id !== out);
        for (const item of ev.candidates) {
          if (kept.includes(item.id)) continue;
          const next = [...kept, item.id];
          if (!affordable(next)) continue;
          const value = ev.value(next);
          if (value > current + 1e-9 && (!best || value > best.value)) best = { target: next, value };
        }
      }
      if (!best) return target;
      target = best.target;
      current = best.value;
    }
    return target;
  };

  const options = [improve(greedy(true)), improve(greedy(false))];
  const scored = options.map((items) => ({ items: [...items].sort(), value: ev.value(items) }));
  scored.sort((a, b) => b.value - a.value);
  const best = scored[0]!;
  return { ...best, cash: limits.cash - cashNeeded(ev, owned, best.items, limits.sellRefund) };
}
