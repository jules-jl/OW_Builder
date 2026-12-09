import { TUNING } from "./constants";

/** Wins and games played with one style. */
export interface StyleResult {
  wins: number;
  games: number;
}

/** Results by style id. */
export type PersonalResults = { [style: string]: StyleResult };

/**
 * Multiplier of a style's score from the user's own games. The win rate is smoothed
 * towards 50%, so a few games barely move it: 3 wins out of 3 give about +6%.
 */
export function personalFactor(result: StyleResult | undefined): number {
  if (!result || result.games <= 0) return 1;
  const { priorGames, gain, range } = TUNING.personal;
  const rate = (result.wins + priorGames * 0.5) / (result.games + priorGames);
  return Math.min(range[1]!, Math.max(range[0]!, 1 + (rate - 0.5) * gain));
}
