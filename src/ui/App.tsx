import rulesJson from "../../public/data/rules.json";
import type { Rules } from "../data/schema";
import { getMode, type ModeId } from "../engine/modes";

const rules = rulesJson as Rules;
const MODE_IDS: ModeId[] = ["quickplay", "competitive"];

export function App() {
  return (
    <main>
      <h1>OW Stadium Builder</h1>
      <p>Squelette en place. Modes pris en charge :</p>
      <ul>
        {MODE_IDS.map((id) => getMode(rules, id)).map((m) => (
          <li key={m.id}>
            {m.label} — {m.maxRounds} manches max, premier à {m.winsNeeded}, pouvoirs aux manches{" "}
            {m.powerRounds.join(", ")}
          </li>
        ))}
      </ul>
    </main>
  );
}
