export type ModeId = "quickplay" | "competitive";

export interface Mode {
  id: ModeId;
  label: string;
  maxRounds: number;
  winsNeeded: number;
}

export const MODES: Record<ModeId, Mode> = {
  quickplay: { id: "quickplay", label: "Partie rapide", maxRounds: 5, winsNeeded: 3 },
  competitive: { id: "competitive", label: "Compétitif", maxRounds: 7, winsNeeded: 4 },
};

/** Rounds at which a power is picked (1, 3, 5, 7…), capped by the mode's max rounds. */
export function powerRounds(mode: Mode): number[] {
  const rounds: number[] = [];
  for (let r = 1; r <= mode.maxRounds; r += 2) rounds.push(r);
  return rounds;
}
