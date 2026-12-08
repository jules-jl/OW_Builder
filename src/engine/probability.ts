import type { Mode } from "./modes";

export interface Score {
  us: number;
  them: number;
}

/**
 * Probability that each round from `fromRound` to the mode's last round is played,
 * given the current score (rounds already played = us + them) and the chance
 * to win each round. Rounds before `fromRound` are not returned.
 */
export function roundProbabilities(
  mode: Pick<Mode, "maxRounds" | "winsNeeded">,
  score: Score = { us: 0, them: 0 },
  winChance = 0.5,
): Map<number, number> {
  const played = score.us + score.them;
  const result = new Map<number, number>();
  // Distribution of scores still undecided, starting from the current one.
  let states = new Map<string, { us: number; them: number; p: number }>([
    [`${score.us}-${score.them}`, { ...score, p: 1 }],
  ]);
  for (let round = played + 1; round <= mode.maxRounds; round++) {
    let alive = 0;
    for (const s of states.values()) alive += s.p;
    result.set(round, alive);

    const next = new Map<string, { us: number; them: number; p: number }>();
    for (const s of states.values()) {
      for (const [us, them, p] of [
        [s.us + 1, s.them, winChance],
        [s.us, s.them + 1, 1 - winChance],
      ] as const) {
        if (us >= mode.winsNeeded || them >= mode.winsNeeded) continue; // match over
        const key = `${us}-${them}`;
        const prev = next.get(key);
        next.set(key, { us, them, p: (prev?.p ?? 0) + s.p * p });
      }
    }
    states = next;
  }
  return result;
}
