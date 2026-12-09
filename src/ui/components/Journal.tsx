import { useRef, useState } from "preact/hooks";
import type { Indexed } from "../../engine/data";
import type { Plan } from "../../engine/plan";
import { exportRecords, heroTallies, importRecords, type MatchRecord, newId } from "../../history/records";
import type { AppState } from "../state";

interface Props {
  data: Indexed;
  state: AppState;
  /** Plan on screen, used to fill in the build when the game is recorded. */
  plan: Plan | null;
  records: MatchRecord[];
  setRecords: (records: MatchRecord[]) => void;
  /** Shown when the browser could not store the list. */
  storageFailed: boolean;
}

const pct = (wins: number, games: number) => `${Math.round((100 * wins) / games)} %`;

export function Journal({ data, state, plan, records, setRecords, storageFailed }: Props) {
  const [message, setMessage] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const record = (result: MatchRecord["result"]) => {
    if (!state.hero || !plan) return;
    // Mid-game, the build is what the user holds; otherwise the build the plan ends with.
    const items = state.inProgress ? state.items : (plan.rounds.at(-1)?.items ?? []);
    const powers = state.inProgress ? state.powers : plan.rounds.flatMap((r) => (r.power ? [r.power.id] : []));
    const now = new Date();
    const match: MatchRecord = {
      id: newId(now),
      date: now.toISOString(),
      hero: state.hero,
      mode: state.mode,
      style: plan.style?.id ?? null,
      result,
      enemies: state.enemies.filter((id): id is string => id !== null),
      allies: state.allies.filter((id): id is string => id !== null),
      items,
      powers,
    };
    setRecords([...records, match]);
    setMessage(result === "win" ? "Victoire enregistrée." : "Défaite enregistrée.");
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportRecords(records)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `stadium-parties-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const upload = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      const result = importRecords(await file.text(), records);
      setRecords(result.records);
      setMessage(`${result.added} partie(s) importée(s)${result.skipped ? `, ${result.skipped} ignorée(s) (déjà présentes ou invalides)` : ""}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : String(err));
    }
  };

  const name = (id: string) => (data.heroes.some((h) => h.id === id) ? data.hero(id).name : id);
  const recent = [...records].reverse().slice(0, 10);

  return (
    <section class="journal">
      <h2>Mes parties</h2>

      {plan && state.hero && (
        <div class="record">
          <span>Cette partie s'est terminée par :</span>
          <button type="button" onClick={() => record("win")}>
            Victoire
          </button>
          <button type="button" onClick={() => record("loss")}>
            Défaite
          </button>
          <small class="hint">Enregistre la compo, le style et le build ; le style qui te réussit passe devant les autres.</small>
        </div>
      )}
      {message && <p class="hint">{message}</p>}
      {storageFailed && <p class="warning">Le navigateur refuse de stocker les parties : exporte-les pour ne rien perdre.</p>}

      {records.length === 0 ? (
        <p class="hint">Aucune partie enregistrée.</p>
      ) : (
        <>
          <ul class="tallies">
            {heroTallies(records).map(([hero, t]) => (
              <li key={hero}>
                <strong>{name(hero)}</strong> {t.wins}-{t.games - t.wins} <small>({pct(t.wins, t.games)})</small>
              </li>
            ))}
          </ul>
          <ul class="matches">
            {recent.map((m) => (
              <li key={m.id} class={m.result}>
                <span class="tag">{m.result === "win" ? "V" : "D"}</span>
                <span>
                  {m.date.slice(0, 10)} · {name(m.hero)}
                  {m.style && data.profiles[m.hero]?.styles.find((s) => s.id === m.style)
                    ? ` (${data.profiles[m.hero]!.styles.find((s) => s.id === m.style)!.name})`
                    : ""}{" "}
                  contre {m.enemies.map(name).join(", ") || "?"}
                </span>
                <button type="button" class="chip" onClick={() => setRecords(records.filter((r) => r.id !== m.id))} title="Supprimer cette partie">
                  ×
                </button>
              </li>
            ))}
          </ul>
          {records.length > recent.length && <p class="hint">… et {records.length - recent.length} plus anciennes.</p>}
        </>
      )}

      <div class="record">
        <button type="button" onClick={download} disabled={records.length === 0}>
          Exporter (JSON)
        </button>
        <button type="button" onClick={() => fileInput.current?.click()}>
          Importer
        </button>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={upload} />
      </div>
    </section>
  );
}
