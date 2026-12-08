import type { EnemyPowers } from "../engine/context";
import type { ModeId } from "../engine/modes";
import type { PlanInput } from "../engine/plan";

export const ENEMY_SLOTS = 5;
export const ALLY_SLOTS = 4;
export const MAX_POWERS = 4;

/** Everything the user entered. Encoded in the URL, so a plan can be shared. */
export interface AppState {
  hero: string | null;
  mode: ModeId;
  /** Always ENEMY_SLOTS long; null for an empty slot. */
  enemies: (string | null)[];
  /** Powers the enemies took, when known, by enemy hero id. */
  enemyPowers: EnemyPowers;
  /** Always ALLY_SLOTS long. */
  allies: (string | null)[];
  /** Match in progress: score, cash, items and powers held. */
  inProgress: boolean;
  score: { us: number; them: number };
  cash: number;
  items: string[];
  powers: string[];
  /** Style forced by the user, or null to let the engine pick. */
  style: string | null;
}

export const EMPTY_STATE: AppState = {
  hero: null,
  mode: "competitive",
  enemies: Array(ENEMY_SLOTS).fill(null),
  enemyPowers: {},
  allies: Array(ALLY_SLOTS).fill(null),
  inProgress: false,
  score: { us: 0, them: 0 },
  cash: 0,
  items: [],
  powers: [],
  style: null,
};

/** Ids the URL may refer to; anything else is dropped when reading it. */
export interface KnownIds {
  heroes: Set<string>;
  items: Set<string>;
  powers: Map<string, string>; // power id → hero id
}

const list = (ids: string[]) => ids.join(",");
const slots = (ids: (string | null)[]) => ids.map((id) => id ?? "").join(",");

/** Short query string, e.g. ?h=junkrat&m=c&e=reinhardt,brigitte,,, */
export function encodeState(state: AppState): string {
  const p = new URLSearchParams();
  if (state.hero) p.set("h", state.hero);
  p.set("m", state.mode === "quickplay" ? "q" : "c");
  if (state.enemies.some(Boolean)) p.set("e", slots(state.enemies));
  const enemyPowers = Object.entries(state.enemyPowers).filter(([, ids]) => ids.length);
  // Ids only hold a-z, 0-9 and "-": "." and "_" are safe separators.
  if (enemyPowers.length) p.set("ep", enemyPowers.map(([hero, ids]) => [hero, ...ids].join(".")).join("_"));
  if (state.allies.some(Boolean)) p.set("a", slots(state.allies));
  if (state.inProgress) {
    p.set("g", `${state.score.us}-${state.score.them}`);
    p.set("c", String(state.cash));
    if (state.items.length) p.set("i", list(state.items));
    if (state.powers.length) p.set("p", list(state.powers));
  }
  if (state.style) p.set("st", state.style);
  return `?${p.toString()}`;
}

function readSlots(value: string | null, size: number, known: Set<string>): (string | null)[] {
  const ids = (value ?? "").split(",").map((id) => (known.has(id) ? id : null));
  return Array.from({ length: size }, (_, i) => ids[i] ?? null);
}

const count = (value: string | undefined) => {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n < 10 ? n : 0;
};

/** Reads a query string written by encodeState; unknown ids are dropped. */
export function decodeState(search: string, known: KnownIds): AppState {
  const p = new URLSearchParams(search);
  const hero = p.get("h");
  const enemies = readSlots(p.get("e"), ENEMY_SLOTS, known.heroes);

  const enemyPowers: EnemyPowers = {};
  for (const entry of (p.get("ep") ?? "").split("_").filter(Boolean)) {
    const [enemy = "", ...ids] = entry.split(".");
    if (!enemies.includes(enemy)) continue;
    const valid = ids.filter((id) => known.powers.get(id) === enemy).slice(0, MAX_POWERS);
    if (valid.length) enemyPowers[enemy] = valid;
  }

  const game = p.get("g");
  const [us, them] = (game ?? "").split("-");
  const cash = Number(p.get("c"));
  const mine = hero && known.heroes.has(hero) ? hero : null;
  return {
    hero: mine,
    mode: p.get("m") === "q" ? "quickplay" : "competitive",
    enemies,
    enemyPowers,
    allies: readSlots(p.get("a"), ALLY_SLOTS, known.heroes),
    inProgress: game !== null,
    score: { us: count(us), them: count(them) },
    cash: Number.isFinite(cash) && cash > 0 ? Math.round(cash) : 0,
    items: (p.get("i") ?? "").split(",").filter((id) => known.items.has(id)),
    powers: (p.get("p") ?? "")
      .split(",")
      .filter((id) => mine !== null && known.powers.get(id) === mine)
      .slice(0, MAX_POWERS),
    style: p.get("st") || null,
  };
}

export type InputCheck = { ok: true; input: PlanInput } | { ok: false; message: string };

/** The engine's input, or why the form is not ready yet. */
export function toPlanInput(state: AppState, mode: { maxRounds: number; winsNeeded: number }): InputCheck {
  if (!state.hero) return { ok: false, message: "Choisis ton héros." };
  const enemies = state.enemies.filter((e): e is string => e !== null);
  if (!enemies.length) return { ok: false, message: "Ajoute au moins un héros adverse." };

  const input: PlanInput = {
    hero: state.hero,
    mode: state.mode,
    enemies,
    allies: state.allies.filter((a): a is string => a !== null),
    enemyPowers: Object.fromEntries(Object.entries(state.enemyPowers).filter(([enemy, ids]) => enemies.includes(enemy) && ids.length)),
  };
  if (state.style) input.style = state.style;

  if (state.inProgress) {
    const { us, them } = state.score;
    if (us >= mode.winsNeeded || them >= mode.winsNeeded) {
      return { ok: false, message: `La partie est finie à ${us}-${them} : il faut ${mode.winsNeeded} manches pour gagner.` };
    }
    const round = us + them + 1;
    if (round > mode.maxRounds) return { ok: false, message: `Il n'y a que ${mode.maxRounds} manches dans ce mode.` };
    input.state = { round, cash: state.cash, items: state.items, powers: state.powers, score: { us, them } };
  }
  return { ok: true, input };
}
