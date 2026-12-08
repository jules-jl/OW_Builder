import { describe, expect, it } from "vitest";
import { type AppState, decodeState, EMPTY_STATE, encodeState, type KnownIds, toPlanInput } from "./state";

const known: KnownIds = {
  heroes: new Set(["junkrat", "reinhardt", "brigitte", "juno", "cassidy", "torbjorn", "ana", "d-va"]),
  items: new Set(["compensator", "power-playbook"]),
  powers: new Map([
    ["juno-marswalking", "juno"],
    ["juno-blink-boosts", "juno"],
    ["junkrat-bango", "junkrat"],
    ["junkrat-hop-boom", "junkrat"],
  ]),
};

const full: AppState = {
  ...EMPTY_STATE,
  hero: "junkrat",
  mode: "quickplay",
  enemies: ["reinhardt", "brigitte", null, "juno", "cassidy"],
  enemyPowers: { juno: ["juno-marswalking", "juno-blink-boosts"] },
  allies: ["ana", null, null, null],
  inProgress: true,
  score: { us: 1, them: 2 },
  cash: 4250,
  items: ["compensator", "power-playbook"],
  powers: ["junkrat-bango", "junkrat-hop-boom"],
  style: "mines",
};

describe("encodeState / decodeState", () => {
  it("round-trips the whole state", () => {
    expect(decodeState(encodeState(full), known)).toEqual(full);
  });

  it("writes a short, readable query string", () => {
    expect(encodeState({ ...EMPTY_STATE, hero: "junkrat", enemies: ["reinhardt", "d-va", null, null, null] })).toBe(
      "?h=junkrat&m=c&e=reinhardt%2Cd-va%2C%2C%2C",
    );
  });

  it("leaves the match in progress out when it is off", () => {
    const search = encodeState({ ...full, inProgress: false });
    expect(search).not.toMatch(/[?&](g|c|i|p)=/);
    expect(decodeState(search, known)).toMatchObject({ inProgress: false, items: [], powers: [] });
  });

  it("drops unknown ids and powers of the wrong hero", () => {
    const state = decodeState("?h=widowmaker&e=juno,mystery&ep=juno.juno-marswalking.junkrat-bango_ana.juno-blink-boosts&i=compensator,nope", known);
    expect(state.hero).toBeNull();
    expect(state.enemies).toEqual(["juno", null, null, null, null]);
    expect(state.enemyPowers).toEqual({ juno: ["juno-marswalking"] });
    expect(state.items).toEqual(["compensator"]);
  });

  it("reads an empty URL as the empty state", () => {
    expect(decodeState("", known)).toEqual(EMPTY_STATE);
  });
});

describe("toPlanInput", () => {
  const competitive = { maxRounds: 7, winsNeeded: 4 };
  const quickplay = { maxRounds: 5, winsNeeded: 3 };

  it("asks for a hero, then for enemies", () => {
    expect(toPlanInput(EMPTY_STATE, competitive)).toEqual({ ok: false, message: "Choisis ton héros." });
    expect(toPlanInput({ ...EMPTY_STATE, hero: "junkrat" }, competitive)).toEqual({
      ok: false,
      message: "Ajoute au moins un héros adverse.",
    });
  });

  it("builds the engine input, the round coming from the score", () => {
    expect(toPlanInput(full, quickplay)).toEqual({
      ok: true,
      input: {
        hero: "junkrat",
        mode: "quickplay",
        enemies: ["reinhardt", "brigitte", "juno", "cassidy"],
        allies: ["ana"],
        enemyPowers: { juno: ["juno-marswalking", "juno-blink-boosts"] },
        style: "mines",
        state: {
          round: 4,
          cash: 4250,
          items: ["compensator", "power-playbook"],
          powers: ["junkrat-bango", "junkrat-hop-boom"],
          score: { us: 1, them: 2 },
        },
      },
    });
  });

  it("drops powers of an enemy no longer in the team", () => {
    const check = toPlanInput({ ...full, inProgress: false, enemies: ["reinhardt", null, null, null, null] }, quickplay);
    expect(check.ok && check.input.enemyPowers).toEqual({});
  });

  it("refuses a finished match", () => {
    expect(toPlanInput({ ...full, score: { us: 3, them: 1 } }, quickplay)).toEqual({
      ok: false,
      message: "La partie est finie à 3-1 : il faut 3 manches pour gagner.",
    });
  });
});
