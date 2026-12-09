import { useState } from "preact/hooks";
import type { Indexed } from "../../engine/data";
import { MODE_LABELS, type ModeId } from "../../engine/modes";
import { fullRoles } from "../roles";
import { type AppState, MAX_POWERS } from "../state";
import { type HeroChoice, HeroSlot, ROLE_LABELS } from "./HeroSlot";
import { ItemIcon, PowerIcon } from "./icons";
import { type Option, Picker } from "./Picker";

interface Props {
  data: Indexed;
  state: AppState;
  update: (patch: Partial<AppState>) => void;
}

/**
 * Hero choices of one slot. `team` holds the heroes already placed in the other slots of the same team:
 * a hero whose role is full is disabled.
 */
function heroChoices(data: Indexed, mode: ModeId, withProfile = false, team: (string | null)[] = []): HeroChoice[] {
  const limits = data.rules.modes[mode].roleLimits;
  const full = fullRoles(team, (id) => data.heroTags(id).role, limits);
  return data.heroes.map((hero) => {
    const role = data.heroTags(hero.id).role;
    const missing = withProfile && !data.profiles[hero.id];
    return {
      hero,
      role,
      disabled: missing || full.has(role),
      disabledReason: missing ? "profil pas encore écrit" : full.has(role) ? `${ROLE_LABELS[role]} : ${limits[role]} max par équipe` : undefined,
    };
  });
}

/** Icons of up to MAX_POWERS powers of a hero: click to take or drop one, hover (or tap) to read it. */
function PowerGrid({ data, hero, value, onChange }: { data: Indexed; hero: string; value: string[]; onChange: (ids: string[]) => void }) {
  const [info, setInfo] = useState<string | null>(null);
  const powers = data.powers.filter((p) => p.hero === hero);
  const shown = info ? powers.find((p) => p.id === info) : undefined;
  return (
    <div class="power-picker">
      <div class="power-grid">
        {powers.map((p) => {
          const checked = value.includes(p.id);
          const full = !checked && value.length >= MAX_POWERS;
          return (
            <button
              type="button"
              key={p.id}
              class={`power-btn ${checked ? "on" : ""}`}
              disabled={full}
              aria-pressed={checked}
              title={`${p.name} : ${p.description}`}
              onMouseEnter={() => setInfo(p.id)}
              onFocus={() => setInfo(p.id)}
              onClick={() => {
                setInfo(p.id);
                onChange(checked ? value.filter((id) => id !== p.id) : [...value, p.id]);
              }}
            >
              <PowerIcon power={p} />
            </button>
          );
        })}
      </div>
      <p class="power-info">
        {shown ? (
          <>
            <strong>{shown.name}</strong> {shown.description}
          </>
        ) : (
          <span class="hint">Survole un pouvoir pour le lire ({MAX_POWERS} max).</span>
        )}
      </p>
    </div>
  );
}

/** The powers taken so far, as small slots (filled with their icon). */
function PowerSlots({ data, value }: { data: Indexed; value: string[] }) {
  return (
    <span class="power-slots">
      {Array.from({ length: MAX_POWERS }, (_, i) => {
        const id = value[i];
        return id ? <PowerIcon key={i} power={data.power(id)} /> : <span key={i} class="icon slot-empty" />;
      })}
    </span>
  );
}

function setSlot(slots: (string | null)[], index: number, id: string | null): (string | null)[] {
  return slots.map((s, i) => (i === index ? id : s));
}

function EnemySlot({ data, state, index, update }: { data: Indexed; state: AppState; index: number; update: Props["update"] }) {
  const [open, setOpen] = useState(false);
  const enemy = state.enemies[index]!;
  const others = state.enemies.filter((_, i) => i !== index);
  const powers = (enemy && state.enemyPowers[enemy]) || [];

  const setEnemy = (id: string | null) => {
    const enemies = setSlot(state.enemies, index, id);
    const enemyPowers = { ...state.enemyPowers };
    if (enemy && !enemies.includes(enemy)) delete enemyPowers[enemy];
    update({ enemies, enemyPowers });
    if (!id) setOpen(false);
  };

  return (
    <li class="enemy">
      <HeroSlot label={`Adversaire ${index + 1}`} value={enemy} choices={heroChoices(data, state.mode, false, others)} onChange={setEnemy} />
      <div class="enemy-info">
        {enemy ? (
          <>
            <strong>{data.hero(enemy).name}</strong>
            <button type="button" class="power-toggle" aria-expanded={open} title="Pouvoirs qu'il a pris (optionnel)" onClick={() => setOpen(!open)}>
              <PowerSlots data={data} value={powers} />
            </button>
          </>
        ) : (
          <span class="hint">Adversaire {index + 1}</span>
        )}
      </div>
      {open && enemy && <PowerGrid data={data} hero={enemy} value={powers} onChange={(ids) => update({ enemyPowers: { ...state.enemyPowers, [enemy]: ids } })} />}
    </li>
  );
}

export function Form({ data, state, update }: Props) {
  const others = (slots: (string | null)[], index: number) => slots.filter((_, i) => i !== index);
  const rules = data.rules.modes[state.mode];

  const setHero = (hero: string | null) =>
    // Items, powers and the forced style belong to the previous hero.
    update({ hero, items: [], powers: [], style: null });

  const itemOptions: Option[] = data.items
    .filter((i) => (i.hero === null || i.hero === state.hero) && !state.items.includes(i.id))
    .map((i) => ({ id: i.id, label: i.name, hint: `${i.cost.toLocaleString("fr-FR")} crédits`, image: i.image }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const me = state.hero ? data.hero(state.hero) : null;

  return (
    <form class="form" onSubmit={(e) => e.preventDefault()}>
      <div class="segmented" role="radiogroup" aria-label="Mode">
        {(Object.keys(MODE_LABELS) as ModeId[]).map((id) => (
          <button type="button" key={id} role="radio" aria-checked={state.mode === id} class={state.mode === id ? "on" : ""} onClick={() => update({ mode: id })}>
            {MODE_LABELS[id]}
            <small>{data.rules.modes[id].maxRounds} manches max</small>
          </button>
        ))}
      </div>

      <fieldset class="team mine">
        <legend>Ton héros</legend>
        <div class="my-hero">
          <HeroSlot label="Ton héros" value={state.hero} choices={heroChoices(data, state.mode, true, state.allies)} onChange={setHero} size={72} />
          <div>
            {me ? (
              <>
                <strong class="hero-name">{me.name}</strong>
                <div class="hint">{ROLE_LABELS[data.heroTags(me.id).role]}</div>
              </>
            ) : (
              <span class="hint">Choisis ton héros</span>
            )}
          </div>
        </div>
      </fieldset>

      <fieldset class="team enemies">
        <legend>En face</legend>
        <ol class="slots">
          {state.enemies.map((_, i) => (
            <EnemySlot key={i} data={data} state={state} index={i} update={update} />
          ))}
        </ol>
        <p class="hint">Clique les 4 emplacements d'un adversaire pour noter les pouvoirs qu'il a pris.</p>
      </fieldset>

      <fieldset class="team allies">
        <legend>
          Tes alliés <small>(optionnel)</small>
        </legend>
        <div class="ally-row">
          {state.allies.map((ally, i) => (
            <HeroSlot
              key={i}
              label={`Allié ${i + 1}`}
              value={ally}
              choices={heroChoices(data, state.mode, false, [state.hero, ...others(state.allies, i)])}
              onChange={(id) => update({ allies: setSlot(state.allies, i, id) })}
              size={52}
            />
          ))}
        </div>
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
                    <button type="button" class="owned-item" key={id} title={`${data.item(id).name} : retirer`} onClick={() => update({ items: state.items.filter((x) => x !== id) })}>
                      <ItemIcon item={data.item(id)} />
                      <span>{data.item(id).name} ×</span>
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
                <p class="hint">Pouvoirs déjà pris ({state.powers.length}/{MAX_POWERS})</p>
                <PowerGrid data={data} hero={state.hero} value={state.powers} onChange={(powers) => update({ powers })} />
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
