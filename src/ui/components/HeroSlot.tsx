import { useEffect, useRef, useState } from "preact/hooks";
import type { Hero, Role } from "../../data/schema";
import { Portrait } from "./icons";
import { normalize } from "./Picker";

export interface HeroChoice {
  hero: Hero;
  role: Role;
  disabled?: boolean;
  disabledReason?: string;
}

export const ROLE_LABELS: Record<Role, string> = { tank: "Tank", damage: "Dégâts", support: "Soutien" };
const ROLE_ORDER: Role[] = ["tank", "damage", "support"];

interface Props {
  label: string;
  value: string | null;
  choices: HeroChoice[];
  onChange: (id: string | null) => void;
  /** Tile size in px. */
  size?: number;
}

/** A portrait tile: click it to open the hero grid (by role, with a search field). */
export function HeroSlot({ label, value, choices, onChange, size = 56 }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const down = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const selected = choices.find((c) => c.hero.id === value);
  const q = normalize(query.trim());
  const shown = choices.filter((c) => !q || normalize(c.hero.name).includes(q));

  const pick = (c: HeroChoice) => {
    if (c.disabled) return;
    onChange(c.hero.id);
    setOpen(false);
    setQuery("");
  };

  return (
    <div class="hero-slot" ref={root}>
      <button
        type="button"
        class={`hero-tile ${selected ? selected.role : "empty"}`}
        style={{ width: `${size}px`, height: `${size}px` }}
        aria-label={selected ? `${label} : ${selected.hero.name}` : label}
        aria-expanded={open}
        title={selected ? selected.hero.name : label}
        onClick={() => setOpen(!open)}
      >
        {selected ? <Portrait hero={selected.hero} size={size - 4} /> : <span class="plus">+</span>}
      </button>
      {value && (
        <button type="button" class="tile-clear" aria-label={`Vider : ${label}`} onClick={() => onChange(null)}>
          ×
        </button>
      )}
      {open && (
        <div class="hero-pop" role="dialog" aria-label={label}>
          <input
            ref={search}
            type="text"
            placeholder="Rechercher un héros…"
            aria-label="Rechercher un héros"
            value={query}
            onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const first = shown.find((c) => !c.disabled);
                if (first) pick(first);
                e.preventDefault();
              }
            }}
          />
          {ROLE_ORDER.map((role) => {
            const group = shown.filter((c) => c.role === role);
            if (!group.length) return null;
            return (
              <section key={role}>
                <h4 class={`role-title ${role}`}>{ROLE_LABELS[role]}</h4>
                <div class="hero-grid">
                  {group.map((c) => (
                    <button
                      type="button"
                      key={c.hero.id}
                      class={`hero-choice ${c.role} ${c.hero.id === value ? "current" : ""}`}
                      disabled={c.disabled}
                      title={c.disabled ? c.disabledReason : c.hero.name}
                      onClick={() => pick(c)}
                    >
                      <Portrait hero={c.hero} size={52} />
                      <span>{c.hero.name}</span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
          {shown.length === 0 && <p class="hint">Aucun héros.</p>}
        </div>
      )}
    </div>
  );
}
