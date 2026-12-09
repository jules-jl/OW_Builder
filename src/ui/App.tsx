import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { type Indexed, indexData } from "../engine/data";
import type { Plan } from "../engine/plan";
import { styleResults } from "../history/records";
import { Form } from "./components/Form";
import { Journal } from "./components/Journal";
import { Result } from "./components/Result";
import { type DataMeta, loadGameData } from "./data";
import { loadRecords, saveRecords } from "./journal-store";
import { Planner } from "./planner";
import { type AppState, decodeState, encodeState, type KnownIds, toPlanInput } from "./state";

type Loaded = { data: Indexed; meta: DataMeta; planner: Planner };
type Outcome = { kind: "idle"; message: string } | { kind: "plan"; plan: Plan } | { kind: "error"; message: string };

const DEBOUNCE_MS = 300;

function knownIds(data: Indexed): KnownIds {
  return {
    heroes: new Set(data.heroes.map((h) => h.id)),
    items: new Set(data.items.map((i) => i.id)),
    powers: new Map(data.powers.map((p) => [p.id, p.hero])),
  };
}

export function App() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    loadGameData()
      .then(({ data, meta }) => setLoaded({ data: indexData(data), meta, planner: new Planner(data) }))
      .catch((e: unknown) => setLoadError(e instanceof Error ? e.message : String(e)));
  }, []);

  if (loadError) return <main class="status error">Erreur : {loadError}</main>;
  if (!loaded) return <main class="status">Chargement des données…</main>;
  return <Builder {...loaded} />;
}

function Builder({ data, meta, planner }: Loaded) {
  const [state, setState] = useState<AppState>(() => {
    const decoded = decodeState(location.search, knownIds(data));
    // A style from the URL must belong to the hero's profile.
    const styles = decoded.hero ? (data.profiles[decoded.hero]?.styles ?? []) : [];
    return styles.some((s) => s.id === decoded.style) ? decoded : { ...decoded, style: null };
  });
  const [outcome, setOutcome] = useState<Outcome>({ kind: "idle", message: "" });
  const [busy, setBusy] = useState(false);
  const [records, setRecords] = useState(loadRecords);
  const [storageFailed, setStorageFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const update = (patch: Partial<AppState>) => setState((s) => ({ ...s, ...patch }));
  const mode = data.rules.modes[state.mode];
  const check = useMemo(() => toPlanInput(state, mode), [state, mode]);

  useEffect(() => {
    setStorageFailed(!saveRecords(records));
  }, [records]);

  // Results with this hero's styles nudge the style choice; the key keeps the effect below from re-running for other heroes.
  const personal = useMemo(() => (state.hero ? styleResults(records, state.hero) : {}), [records, state.hero]);
  const personalKey = JSON.stringify(personal);

  // The URL always holds the current state, ready to share.
  useEffect(() => {
    history.replaceState(null, "", encodeState(state));
  }, [state]);

  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!check.ok) {
      setOutcome({ kind: "idle", message: check.message });
      setBusy(false);
      return;
    }
    setBusy(true);
    timer.current = window.setTimeout(() => {
      planner.plan({ ...check.input, personal }).then((response) => {
        if (!response) return; // a newer request is on its way
        setBusy(false);
        setOutcome(response.ok ? { kind: "plan", plan: response.plan } : { kind: "error", message: response.error });
      });
    }, DEBOUNCE_MS);
  }, [check, planner, personalKey]);

  const share = async () => {
    await navigator.clipboard.writeText(location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Heroes whose wiki page is behind the official patch notes.
  const stale = [state.hero, ...state.enemies]
    .filter((id): id is string => id !== null)
    .filter((id, i, ids) => ids.indexOf(id) === i)
    .map((id) => data.hero(id))
    .filter((h) => h.staleSince);

  const profile = state.hero ? data.profiles[state.hero] : undefined;

  return (
    <main>
      <header class="top">
        <h1>OW Stadium Builder</h1>
        <button type="button" onClick={share} disabled={!check.ok}>
          {copied ? "Lien copié !" : "Partager ce plan"}
        </button>
      </header>

      <div class="layout">
        <Form data={data} state={state} update={update} />

        <section class="output" aria-live="polite">
          {profile?.reviewed === false && (
            <p class="warning">
              Profil généré automatiquement pour {data.hero(profile.hero).name} : les poids viennent du rôle et des builds d'exemple, les matchups des styles sont des estimations. Les conseils sont moins fiables que pour Junkrat.
            </p>
          )}
          {stale.length > 0 && (
            <p class="warning">
              Données peut-être en retard sur les derniers patchs pour {stale.map((h) => `${h.name} (depuis le ${h.staleSince})`).join(", ")}.
            </p>
          )}
          {busy && <p class="status">Calcul du plan…</p>}
          {outcome.kind === "idle" && !busy && <p class="status">{outcome.message}</p>}
          {outcome.kind === "error" && <p class="status error">Erreur : {outcome.message}</p>}
          {outcome.kind === "plan" && (
            <div class={busy ? "stale-plan" : ""}>
              <Result data={data} plan={outcome.plan} forced={state.style} onForce={(style) => update({ style })} />
            </div>
          )}
        </section>
      </div>

      <Journal
        data={data}
        state={state}
        plan={outcome.kind === "plan" && !busy ? outcome.plan : null}
        records={records}
        setRecords={setRecords}
        storageFailed={storageFailed}
      />

      <footer class="credits">
        <p>
          Données : <a href={meta.source}>Overwatch Wiki</a> ({meta.license}), mises à jour le {meta.generatedAt.slice(0, 10)}
          {meta.officialPatch && <> · patchnotes officielles lues jusqu'au {meta.officialPatch.date}</>}.
        </p>
        <p>Les poids, tags et styles sont des estimations : à confronter à tes parties.</p>
      </footer>
    </main>
  );
}
