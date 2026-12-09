import { useMemo, useRef, useState } from "preact/hooks";

export interface Option {
  id: string;
  label: string;
  /** Shown on the right of the option (role, price…). */
  hint?: string;
  disabled?: boolean;
  /** Why the option is disabled. */
  disabledReason?: string;
  /** Icon shown before the label. */
  image?: string;
}

/** Ignores case and accents: "lucio" finds "Lúcio". */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

interface Props {
  options: Option[];
  value: string | null;
  onChange: (id: string | null) => void;
  placeholder: string;
  label: string;
  /** Keep the input empty after a choice (to add several items in a row). */
  resetOnPick?: boolean;
}

/** Text field with a filtered list: type a few letters, pick with a click or Enter. */
export function Picker({ options, value, onChange, placeholder, label, resetOnPick }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const selected = options.find((o) => o.id === value);
  const matches = useMemo(() => {
    const q = normalize(query.trim());
    return options.filter((o) => !q || normalize(o.label).includes(q)).slice(0, 50);
  }, [options, query]);

  /** Next selectable option from `from` in direction `step`, or `from` itself when there is none. */
  const selectable = (from: number, step: 1 | -1): number => {
    for (let i = from; i >= 0 && i < matches.length; i += step) if (!matches[i]!.disabled) return i;
    return from;
  };
  const first = () => Math.max(0, matches.findIndex((o) => !o.disabled));

  const pick = (option: Option) => {
    if (option.disabled) return;
    onChange(option.id);
    setQuery("");
    setOpen(false);
    if (resetOnPick) input.current?.focus();
    else input.current?.blur();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      setOpen(true);
      setActive((a) => selectable(Math.min(a + 1, matches.length - 1), 1));
      e.preventDefault();
    } else if (e.key === "ArrowUp") {
      setActive((a) => selectable(Math.max(a - 1, 0), -1));
      e.preventDefault();
    } else if (e.key === "Enter") {
      const option = matches[Math.max(active, first())] ?? matches[active];
      if (open && option) pick(option);
      e.preventDefault();
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div class="picker">
      <input
        ref={input}
        type="text"
        aria-label={label}
        placeholder={placeholder}
        value={open ? query : resetOnPick ? "" : (selected?.label ?? "")}
        onFocus={() => {
          setOpen(true);
          setActive(0);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onInput={(e) => {
          setQuery((e.target as HTMLInputElement).value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      {value && !resetOnPick && (
        <button type="button" class="picker-clear" aria-label={`Vider : ${label}`} onClick={() => onChange(null)}>
          ×
        </button>
      )}
      {open && (
        <ul class="picker-list" role="listbox">
          {matches.length === 0 && <li class="picker-empty">Aucun résultat</li>}
          {matches.map((o, i) => (
            <li
              key={o.id}
              role="option"
              aria-selected={i === active}
              class={`${i === active ? "active" : ""} ${o.disabled ? "disabled" : ""}`}
              title={o.disabledReason}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(o);
              }}
            >
              <span class="picker-label">
                {o.image && <img class="picker-icon" src={o.image} alt="" loading="lazy" />}
                {o.label}
              </span>
              {(o.hint || o.disabledReason) && <small>{o.disabled ? o.disabledReason : o.hint}</small>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
