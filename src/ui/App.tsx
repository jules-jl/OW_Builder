import { MODES } from "../engine/modes";

export function App() {
  return (
    <main>
      <h1>OW Stadium Builder</h1>
      <p>Squelette en place. Modes pris en charge :</p>
      <ul>
        {Object.values(MODES).map((m) => (
          <li key={m.id}>
            {m.label} — {m.maxRounds} manches max, premier à {m.winsNeeded}
          </li>
        ))}
      </ul>
    </main>
  );
}
