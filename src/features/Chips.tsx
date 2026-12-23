import { CONTEXT_CHIPS } from "../core/habits";

export function Chips({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div role="group" aria-label="Context tags" className="chips">
      {CONTEXT_CHIPS.map((chip) => {
        const on = value.includes(chip);
        return (
          <button
            key={chip}
            type="button"
            className={`tab-btn ${on ? "active" : ""}`}
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((c) => c !== chip) : [...value, chip])}
          >
            {chip}
          </button>
        );
      })}
    </div>
  );
}
