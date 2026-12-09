import { useState } from "preact/hooks";
import type { Indexed } from "../../engine/data";
import { explain, formatMatchup } from "../../engine/explain";
import type { Pick, Plan, RoundPlan, StyleSummary } from "../../engine/plan";
import { CATEGORY_ORDER, CategoryTag, ItemIcon, Portrait, PowerIcon } from "./icons";

const credits = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} crédits`;
const percent = (p: number) => `${Math.round(p * 100)} %`;

function Reasons({ data, pick }: { data: Indexed; pick: Pick }) {
  const lines = explain(data, pick.reasons, 3);
  return lines.length ? <span class="reasons">{lines.join(" · ")}</span> : null;
}

const PHASES = [
  ["early", "Début"],
  ["late", "Fin"],
  ["flex", "Au choix"],
] as const;

/** The items of a style that comes with a build, by phase. */
function StyleBuild({ data, plan, styleId }: { data: Indexed; plan: Plan; styleId: string }) {
  const build = data.profiles[plan.hero]?.styles.find((s) => s.id === styleId)?.build;
  if (!build) return null;
  return (
    <div class="style-build">
      {PHASES.map(([phase, label]) => (
        <div class="build-phase" key={phase}>
          <small>{label}</small>
          <span class="build-icons">
            {build[phase].map((id) => (
              <ItemIcon key={id} item={data.item(id)} />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

function Styles({ data, plan, forced, onForce }: { data: Indexed; plan: Plan; forced: string | null; onForce: (id: string | null) => void }) {
  if (!plan.style) return null;
  const chosen = plan.style;
  const row = (s: StyleSummary) => (
    <li key={s.id} class={s.id === chosen.id ? "chosen" : ""}>
      <div class="style-head">
        <strong>{s.name}</strong>
        {(data.profiles[plan.hero]?.styles.find((x) => x.id === s.id)?.burst ?? 0) >= 0.5 && (
          <span class="cat weapon" title="Style qui mise sur des dégâts très rapides plutôt que sur la survie">
            Burst
          </span>
        )}
        <span class="score">
          {Math.round(s.score)} <small>(valeur {Math.round(s.expectedValue)} × matchup {s.fit.factor.toFixed(2)}{s.personal !== 1 ? ` × tes parties ${s.personal.toFixed(2)}` : ""})</small>
        </span>
      </div>
      <ul class="matchups">
        {s.fit.reasons.slice(0, 4).map((m) => (
          <li key={m.tag} class={m.delta > 0 ? "good" : "bad"}>
            {formatMatchup(data, m)}
          </li>
        ))}
      </ul>
    </li>
  );
  return (
    <section class="card styles">
      <h2 class="style-title">
        <Portrait hero={data.hero(plan.hero)} size={44} />
        <span>
          Style conseillé : {chosen.name}
          {forced && <small> (choisi par toi)</small>}
        </span>
      </h2>
      <p>{chosen.description}</p>
      <StyleBuild data={data} plan={plan} styleId={chosen.id} />
      {plan.styles.length > 1 && <ol>{plan.styles.map(row)}</ol>}
      <div class="style-buttons">
        {forced ? (
          <button type="button" onClick={() => onForce(null)}>
            Comparer tous les styles
          </button>
        ) : (
          plan.styles
            .filter((s) => s.id !== chosen.id)
            .map((s) => (
              <button type="button" key={s.id} onClick={() => onForce(s.id)}>
                Voir le plan {s.name}
              </button>
            ))
        )}
      </div>
    </section>
  );
}

function Round({ data, round }: { data: Indexed; round: RoundPlan }) {
  const power = round.power && data.power(round.power.id);
  return (
    <section class="round" role="tabpanel">
      <p class="meta">
        {round.probability < 1 ? `Jouée dans ${percent(round.probability)} des cas · ` : ""}
        {credits(round.cashAvailable)} disponibles
      </p>

      {power && round.power && (
        <div class="power">
          <span class="tag">Pouvoir</span>
          <PowerIcon power={power} />
          <div>
            <strong>{power.name}</strong>
            <p class="desc">{power.description}</p>
            <Reasons data={data} pick={round.power} />
          </div>
        </div>
      )}

      {round.sell.length > 0 && (
        <p class="sell">
          <span class="tag">Revendre</span>
          {round.sell.map((id) => (
            <span class="owned-item static" key={id}>
              <ItemIcon item={data.item(id)} />
              <span>{data.item(id).name}</span>
              <CategoryTag category={data.item(id).category} />
            </span>
          ))}
        </p>
      )}

      {round.buy.length > 0 ? (
        <ul class="buys">
          {round.buy.map((b) => {
            const item = data.item(b.id);
            return (
              <li key={b.id}>
                <ItemIcon item={item} />
                <div>
                  <strong>{item.name}</strong> <CategoryTag category={item.category} /> <small class="cost">{credits(item.cost)}</small>
                  {item.description && <p class="desc">{item.description}</p>}
                  <Reasons data={data} pick={b} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p class="hint">Rien à acheter : garde ton build.</p>
      )}

      <footer>
        <span>Build :</span>
        {CATEGORY_ORDER.map((category) => {
          const items = round.items.map((id) => data.item(id)).filter((i) => i.category === category);
          if (!items.length) return null;
          return (
            <span class="build-group" key={category}>
              <CategoryTag category={category} />
              {items.map((item) => (
                <ItemIcon key={item.id} item={item} />
              ))}
            </span>
          );
        })}
        {round.cashLeft > 0 && <span class="left">reste {credits(round.cashLeft)}</span>}
      </footer>
    </section>
  );
}

/** One tab per round: the plan changes with the round (power unlocks, purchases). */
function Rounds({ data, plan }: { data: Indexed; plan: Plan }) {
  const [tab, setTab] = useState(0);
  const index = Math.min(tab, plan.rounds.length - 1);
  const round = plan.rounds[index]!;
  return (
    <div class="rounds">
      <div class="round-tabs" role="tablist">
        {plan.rounds.map((r, i) => {
          const power = r.power && data.power(r.power.id);
          return (
            <button type="button" role="tab" key={r.round} aria-selected={i === index} class={i === index ? "on" : ""} onClick={() => setTab(i)}>
              <span>Manche {r.round}</span>
              <span class="tab-detail">
                {power && <PowerIcon power={power} />}
                {r.buy.length > 0 && <small>{r.buy.length} achat{r.buy.length > 1 ? "s" : ""}</small>}
                {r.probability < 1 && <small>{percent(r.probability)}</small>}
              </span>
            </button>
          );
        })}
      </div>
      <Round data={data} round={round} />
    </div>
  );
}

/** Duels against each enemy hero (Counterwatch ratings), and what they change in the build. */
function Duels({ data, plan }: { data: Indexed; plan: Plan }) {
  const { threats, prey, survivalFactor } = plan.pressure;
  if (threats.length === 0 && prey.length === 0) return null;
  const list = (entries: { enemy: string; rating: number }[], cls: string) => (
    <span class="duel-list">
      {entries.map((e) => (
        <span class={`duel ${cls}`} key={e.enemy} title={`${data.hero(e.enemy).name} : ${Math.abs(e.rating).toFixed(1).replace(".", ",")}`}>
          <Portrait hero={data.hero(e.enemy)} size={32} />
          <span>{Math.abs(e.rating).toFixed(1).replace(".", ",")}</span>
        </span>
      ))}
    </span>
  );
  const shift = Math.round((survivalFactor - 1) * 100);
  return (
    <section class="card duels">
      <h2>Duels contre {data.hero(plan.hero).name}</h2>
      {threats.length > 0 && (
        <p class="bad">
          <strong>Te contrent</strong> {list(threats, "bad")}
        </p>
      )}
      {prey.length > 0 && (
        <p class="good">
          <strong>Tu contres</strong> {list(prey, "good")}
        </p>
      )}
      <p class="hint">
        {shift > 0 && `Matchup difficile : la survie compte ${shift} % de plus dans le build.`}
        {shift < 0 && `Matchup favorable : la survie compte ${-shift} % de moins, les dégâts passent devant.`}
        {shift === 0 && "Matchup équilibré."} Source : Counterwatch Stadium (indice de counter, pas un win rate).
      </p>
    </section>
  );
}

export function Result({ data, plan, forced, onForce }: { data: Indexed; plan: Plan; forced: string | null; onForce: (id: string | null) => void }) {
  return (
    <div class="result">
      <Duels data={data} plan={plan} />
      <Styles data={data} plan={plan} forced={forced} onForce={onForce} />
      <Rounds data={data} plan={plan} />
    </div>
  );
}
