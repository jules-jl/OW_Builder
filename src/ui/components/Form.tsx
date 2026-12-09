import type { Role } from "../../data/schema";
import type { Indexed } from "../../engine/data";
import { MODE_LABELS, type ModeId } from "../../engine/modes";
import { fullRoles } from "../roles";
import { type AppState, MAX_POWERS } from "../state";
import { type Option, Picker } from "./Picker";

const ROLE_LABELS: Record<Role, string> = { tank: "Tank", damage: "Dégâts", support: "Soutien" };
const ROLE_ORDER: Role[] = ["tank", "damage", "support"];

interface Props {
  data: Indexed;
  state: AppState;
  update: (patch: Partial<AppState>) => void;
}

/**
 * Hero options of one slot. `team` holds the heroes already placed in the other slots of the same team:
 * a hero whose role is full is disabled.
 */
function heroOptions(data: Indexed, mode: ModeId, withProfile = false, team: (string | null)[] = []): Option[] {
  const limits = data.rules.modes[mode].roleLimits;
  const full = fullRoles(team, (id) => data.heroTags(id).role, limits);
  const playable = (id: string) => (!withProfile || data.profiles[id] ? 0 : 1);
  return [...data.heroes]
    .sort((a, b) => {
      if (playable(a.id) !== playable(b.id)) return playable(a.id) - playable(b.id);
      const ra = ROLE_ORDER.indexOf(data.heroTags(a.id).role);
      const rb = ROLE_ORDER.indexOf(data.heroTags(b.id).role);
      return ra - rb || a.name.localeCompare(b.name);
    })
    .map((h) => {
      const role = data.heroTags(h.id).role;
      const missing = withProfile && !data.profiles[h.id];
      return {
        id: h.id,
        label: h.name,
        hint: ROLE_LABELS[role],
        disabled: missing || full.has(role),
        disabledReason: missing ? "profil pas encore écrit" : full.has(role) ? `${ROLE_LABELS[role]} : ${limits[role]} max par équipe` : undefined,
      };
    });
}

/** Checkboxes for up to MAX_POWERS powers of a hero. */
function PowerChecks({ data, hero, value, onChange }: { data: Indexed; hero: string; value: string[]; onChange: (ids: string[]) => void }) {
  const powers = data.powers.filter((p) => p.hero === hero);
  return (
    <div class="power-checks">
      {powers.map((p) => {
        const checked = value.includes(p.id);
        const full = !checked && value.length >= MAX_POWERS;
        return (
          <label key={p.id} class={full ? "disabled" : ""} title={p.description}>
            <input
              type="checkbox"
              checked={checked}
              disabled={full}
              onChange={() => onChange(checked ? value.filter((id) => id !== p.id) : [...value, p.id])}
            />
            {p.name}
          </label>
        );
      })}
    </div>
  );
}

function setSlot(slots: (string | null)[], index: number, id: string | null): (string | null)[] {
  return slots.map((s, i) => (i === index ? id : s));
}

export function Form({ data, state, update }: Props) {
  const others = (slots: (string | null)[], index: number) => slots.filter((_, i) => i !== index);
  const mine = heroOptions(data, state.mode, true, state.allies);
  const rules = data.rules.modes[state.mode];

  const setHero = (hero: string | null) =>
    // Items, powers and the forced style belong to the previous hero.
    update({ hero, items: [], powers: [], style: null });

  const setEnemy = (index: number, id: string | null) => {
    const previous = state.enemies[index];
    const enemies = setSlot(state.enemies, index, id);
    const enemyPowers = { ...state.enemyPowers };
    if (previous && !enemies.includes(previous)) delete enemyPowers[previous];
    update({ enemies, enemyPowers });
  };

  const itemOptions: Option[] = data.items
    .filter((i) => (i.hero === null || i.hero === state.hero) && !state.items.includes(i.id))
    .map((i) => ({ id: i.id, label: i.name, hint: `${i.cost.toLocaleString("fr-FR")} crédits` }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <form class="form" onSubmit={(e) => e.preventDefault()}>
      <fieldset class="mode">
        <legend>Mode</legend>
        {(Object.keys(MODE_LABELS) as ModeId[]).map((id) => (
          <label key={id}>
            <input type="radio" name="mode" checked={state.mode === id} onChange={() => update({ mode: id })} />
            {MODE_LABELS[id]} <small>({data.rules.modes[id].maxRounds} manches max)</small>
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>Ton héros</legend>
        <Picker label="Ton héros" placeholder="Rechercher un héros…" options={mine} value={state.hero} onChange={setHero} />
      </fieldset>

      <fieldset>
        <legend>En face</legend>
        <ol class="slots">
          {state.enemies.map((enemy, i) => (
            <li key={i}>
              <Picker label={`Adversaire ${i + 1}`} placeholder={`Adversaire ${i + 1}`} options={heroOptions(data, state.mode, false, others(state.enemies, i))} value={enemy} onChange={(id) => setEnemy(i, id)} />
              {enemy && (
                <details>
                  <summary>
                    Ses pouvoirs <small>(optionnel{state.enemyPowers[enemy]?.length ? ` : ${state.enemyPowers[enemy]!.length}` : ""})</small>
                  </summary>
                  <PowerChecks
                    data={data}
                    hero={enemy}
                    value={state.enemyPowers[enemy] ?? []}
                    onChange={(ids) => update({ enemyPowers: { ...state.enemyPowers, [enemy]: ids } })}
                  />
                </details>
              )}
            </li>
          ))}
        </ol>
      </fieldset>

      <fieldset>
        <legend>
          Tes alliés <small>(optionnel)</small>
        </legend>
        <ol class="slots">
          {state.allies.map((ally, i) => (
            <li key={i}>
              <Picker
                label={`Allié ${i + 1}`}
                placeholder={`Allié ${i + 1}`}
                options={heroOptions(data, state.mode, false, [state.hero, ...others(state.allies, i)])}
                value={ally}
                onChange={(id) => update({ allies: setSlot(state.allies, i, id) })}
              />
            </li>
          ))}
        </ol>
      </fieldset>

      <fieldset>
        <legend>
          <label>
            <input type="checkbox" checked={state.inProgress} onChange={() => update({ inProgress: !state.inProgress })} /> Partie en cours
          </label>
        </legend>
        {state.inProgress && (
          <div class="in-progress">
            <div class="row">
              <label>
                Manches gagnées
                <input
                  type="number"
                  min={0}
                  max={rules.winsNeeded - 1}
                  value={state.score.us}
                  onInput={(e) => update({ score: { ...state.score, us: Number((e.target as HTMLInputElement).value) || 0 } })}
                />
              </label>
              <label>
                Manches perdues
                <input
                  type="number"
                  min={0}
                  max={rules.winsNeeded - 1}
                  value={state.score.them}
                  onInput={(e) => update({ score: { ...state.score, them: Number((e.target as HTMLInputElement).value) || 0 } })}
                />
              </label>
              <label>
                Crédits
                <input
                  type="number"
                  min={0}
                  step={250}
                  value={state.cash}
                  onInput={(e) => update({ cash: Math.max(0, Number((e.target as HTMLInputElement).value) || 0) })}
                />
              </label>
            </div>
            <p class="hint">Prochaine manche : {state.score.us + state.score.them + 1}</p>
            {state.hero ? (
              <>
                <div class="owned">
                  <span>Objets possédés :</span>
                  {state.items.map((id) => (
                    <button type="button" class="chip" key={id} onClick={() => update({ items: state.items.filter((x) => x !== id) })}>
                      {data.item(id).name} ×
                    </button>
                  ))}
                  {state.items.length < data.rules.maxItems && (
                    <Picker
                      label="Ajouter un objet possédé"
                      placeholder="Ajouter un objet…"
                      options={itemOptions}
                      value={null}
                      resetOnPick
                      onChange={(id) => id && update({ items: [...state.items, id] })}
                    />
                  )}
                </div>
                <details open={state.powers.length > 0}>
                  <summary>Pouvoirs déjà pris ({state.powers.length})</summary>
                  <PowerChecks data={data} hero={state.hero} value={state.powers} onChange={(powers) => update({ powers })} />
                </details>
              </>
            ) : (
              <p class="hint">Choisis ton héros pour indiquer tes objets et tes pouvoirs.</p>
            )}
          </div>
        )}
      </fieldset>
    </form>
  );
}
