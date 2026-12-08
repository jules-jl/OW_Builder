import type { Rules } from "../data/schema";

export type ModeId = "quickplay" | "competitive";

export const MODE_LABELS: Record<ModeId, string> = {
  quickplay: "Partie rapide",
  competitive: "Compétitif",
};

export interface Mode {
  id: ModeId;
  label: string;
  maxRounds: number;
  winsNeeded: number;
  /** Rounds at which a power slot unlocks, within the mode's max rounds. */
  powerRounds: number[];
}

export function getMode(rules: Rules, id: ModeId): Mode {
  const r = rules.modes[id];
  return {
    id,
    label: MODE_LABELS[id],
    maxRounds: r.maxRounds,
    winsNeeded: r.winsNeeded,
    powerRounds: r.powerRounds.filter((round) => round <= r.maxRounds),
  };
}

/** Cash granted at the end of `round` (1-based); the last listed value repeats. */
export function roundCompletionCash(rules: Rules, id: ModeId, round: number): number {
  const values = rules.modes[id].roundCompletionCash;
  return values[Math.min(round, values.length) - 1]!;
}
