/**
 * Tuning constants of the engine. Values are in the profile's unit:
 * "% of overall effectiveness" (a 1000-credit common item for a hero's main stat ≈ 2.5–3.5).
 */
export const TUNING = {
  /** A buff scoped to one ability ("[Steel Trap] Health +75%") is worth value × ability share × this. */
  scopedBuffFactor: 0.1,
  /** Worth of an item's special effect (its description), by rarity, before relevance. */
  effectPoints: { common: 1, rare: 2.5, epic: 5 },
  /** General items' effects are generic: they count for this share of a hero item's effect. */
  generalEffectFactor: 0.6,
  /** Hero item effects on an ability are scaled by (base + ability share). */
  effectAbilityBase: 0.5,
  /** Points per unit of enemy need (sum of enemy tag levels × counter weight) for the first item covering it. */
  contextPoints: 1,
  /** Counter effects scale with the item's rarity: a common's anti-air effect is weaker than an epic's. */
  counterStrength: { common: 0.4, rare: 0.7, epic: 1 },
  /** Each further item covering the same need adds this share only. */
  extraCoverFactor: 0.25,
  /** Need left when an ally (or you) already covers it, per covering hero. */
  allyCoverFactor: 0.6,
  /** Bonus for an item touching the same ability as a power you hold. */
  powerSynergyPoints: 1.5,
  /** Powers: points per unit of ability share of the affected ability. */
  powerAbilityPoints: 10,
  /** Ability share used when a power's ability is unknown to the profile. */
  unknownAbilityShare: 0.1,
  /** Powers: bonus per wiki example build that uses the power. */
  examplePowerPoints: 2,
  /** Powers: bonus for a power that defines the style being played. */
  stylePowerPoints: 4,
  /** A style that comes with a full build (items and powers) is prescriptive: its powers count this many times more. */
  buildStylePowerFactor: 3,
  /** Powers: points per unit of enemy need the power counters (like an epic item). */
  powerCounterPoints: 1,
  /** A style's matchup multiplier stays within this range. */
  fitRange: [0.7, 1.3],
  /**
   * Hero-against-hero ratings: the survival stats' weights are multiplied by 1 + gain × (sum of the
   * enemies' ratings against the hero), within `range`. +20 in total (a bad matchup) gives +30 %.
   */
  pressure: { gain: 0.015, range: [0.85, 1.3] },
  /**
   * Personal results: a style's win rate is smoothed as if `priorGames` games at 50% came first,
   * and the style's score is multiplied by 1 + (rate - 0.5) × gain, within `range`.
   */
  personal: { priorGames: 10, gain: 0.5, range: [0.9, 1.1] },
  /** A style with `burst` 1 weighs damage stats this much more, and survival and lifesteal this much less. */
  burst: { damageGain: 0.4, sustainLoss: 0.4 },
  /** An item of the style's build is worth this many extra points per 1000 credits (a common main-stat item gives about 3). */
  styleBuild: { early: 9, late: 9, flex: 3 },
  /** The build's late items only count from this share of the rounds played (0.5: second half of the game). */
  lateFrom: 0.5,
  /** Chance to win each round when nothing else is known. */
  roundWinChance: 0.5,
  /** Plans kept at each round of the beam search. */
  beamWidth: 12,
} as const;
