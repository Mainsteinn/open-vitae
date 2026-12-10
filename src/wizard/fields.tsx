import type { ReactNode } from "react";
import { useT } from "../i18n";

export function Field(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  hint?: string;
  wide?: boolean;
  disabled?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className={`field${props.wide ? " wide" : ""}`}>
      <span className="flabel">{props.label}</span>
      <input
        type={props.type ?? "text"}
        value={props.value}
        placeholder={props.placeholder}
        disabled={props.disabled}
        autoComplete={props.autoComplete ?? "off"}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {props.hint && <span className="fhint">{props.hint}</span>}
    </label>
  );
}

export function Area(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string; rows?: number }) {
  return (
    <label className="field wide">
      <span className="flabel">{props.label}</span>
      <textarea rows={props.rows ?? 4} value={props.value} placeholder={props.placeholder} onChange={(e) => props.onChange(e.target.value)} />
      {props.hint && <span className="fhint">{props.hint}</span>}
    </label>
  );
}

/** Edits a list of entries: add, remove and reorder. */
export function ListEditor<T extends { id: string }>(props: {
  items: T[];
  onChange: (items: T[]) => void;
  create: () => T;
  addLabel: string;
  title: (item: T, i: number) => string;
  render: (item: T, set: (patch: Partial<T>) => void) => ReactNode;
}) {
  const { items, onChange } = props;
  const UI = useT();
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = items.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="list">
      {items.map((it, i) => (
        <fieldset key={it.id} className="card">
          <legend>
            <span className="card-title">{props.title(it, i)}</span>
            <span className="card-actions">
              <button type="button" className="icon" title={UI.moveUp} aria-label={UI.moveUp} disabled={i === 0} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button
                type="button"
                className="icon"
                title={UI.moveDown}
                aria-label={UI.moveDown}
                disabled={i === items.length - 1}
                onClick={() => move(i, 1)}
              >
                ↓
              </button>
              <button type="button" className="icon danger" title={UI.remove} aria-label={UI.remove} onClick={() => onChange(items.filter((x) => x.id !== it.id))}>
                ✕
              </button>
            </span>
          </legend>
          <div className="grid">{props.render(it, (patch) => onChange(items.map((x) => (x.id === it.id ? { ...x, ...patch } : x))))}</div>
        </fieldset>
      ))}
      <button type="button" className="add" onClick={() => onChange([...items, props.create()])}>
        + {props.addLabel}
      </button>
    </div>
  );
}
