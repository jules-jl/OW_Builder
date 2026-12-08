import type { Item } from "../../data/schema";
import type { Indexed } from "../../engine/data";
import { explain, formatMatchup } from "../../engine/explain";
import type { Pick, Plan, RoundPlan, StyleSummary } from "../../engine/plan";

const credits = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} crédits`;
const percent = (p: number) => `${Math.round(p * 100)} %`;

const CATEGORY: Record<Item["category"], [string, string]> = {
  weapon: ["A", "Arme"],
  ability: ["C", "Capacité"],
  survival: ["S", "Survie"],
  gadget: ["G", "Gadget"],
};
const RARITY: Record<Item["rarity"], string> = { common: "commun", rare: "rare", epic: "épique" };

/**
 * Badge in place of the wiki icon: the wiki's image CDN refuses requests from
 * other sites (Cloudflare), so icons are drawn from the item's own data.
 */
function Badge({ item }: { item: Item }) {
  const [letter, category] = CATEGORY[item.category];
  return (
    <span class={`icon badge ${item.rarity}`} title={`${category}, ${RARITY[item.rarity]}`}>
      {letter}
    </span>
  );
}

function Reasons({ data, pick }: { data: Indexed; pick: Pick }) {
  const lines = explain(data, pick.reasons, 3);
  return lines.length ? <span class="reasons">{lines.join(" · ")}</span> : null;
}

function Styles({ data, plan, forced, onForce }: { data: Indexed; plan: Plan; forced: string | null; onForce: (id: string | null) => void }) {
  if (!plan.style) return null;
  const chosen = plan.style;
  const row = (s: StyleSummary) => (
    <li key={s.id} class={s.id === chosen.id ? "chosen" : ""}>
      <div class="style-head">
        <strong>{s.name}</strong>
        <span class="score">
          {Math.round(s.score)} <small>(valeur {Math.round(s.expectedValue)} × matchup {s.fit.factor.toFixed(2)})</small>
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
      <h2>
        Style conseillé : {chosen.name}
        {forced && <small> (choisi par toi)</small>}
      </h2>
      <p>{chosen.description}</p>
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
    <li class="round">
      <header>
        <h3>Manche {round.round}</h3>
        <span class="meta">
          {round.probability < 1 ? `jouée dans ${percent(round.probability)} des cas · ` : ""}
          {credits(round.cashAvailable)} disponibles
        </span>
      </header>

      {power && round.power && (
        <div class="power">
          <span class="tag">Pouvoir</span>
          <div>
            <strong>{power.name}</strong>
            <p class="desc">{power.description}</p>
            <Reasons data={data} pick={round.power} />
          </div>
        </div>
      )}

      {round.sell.length > 0 && (
        <p class="sell">
          <span class="tag">Revendre</span> {round.sell.map((id) => data.item(id).name).join(", ")}
        </p>
      )}

      {round.buy.length > 0 ? (
        <ul class="buys">
          {round.buy.map((b) => {
            const item = data.item(b.id);
            return (
              <li key={b.id}>
                <Badge item={item} />
                <div>
                  <strong>{item.name}</strong> <small class="cost">{credits(item.cost)}</small>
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
        {round.items.map((id) => (
          <span class="chip" key={id} title={data.item(id).description}>
            {data.item(id).name}
          </span>
        ))}
        {round.cashLeft > 0 && <span class="left">reste {credits(round.cashLeft)}</span>}
      </footer>
    </li>
  );
}

export function Result({ data, plan, forced, onForce }: { data: Indexed; plan: Plan; forced: string | null; onForce: (id: string | null) => void }) {
  return (
    <div class="result">
      <Styles data={data} plan={plan} forced={forced} onForce={onForce} />
      <ol class="timeline">
        {plan.rounds.map((r) => (
          <Round key={r.round} data={data} round={r} />
        ))}
      </ol>
    </div>
  );
}
