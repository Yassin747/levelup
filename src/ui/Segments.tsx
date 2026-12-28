interface Props<T extends string> {
  label: string;
  names: readonly T[];
  value: T;
  onChange: (name: T) => void;
}

/** Splits one long screen into short ones. */
export function Segments<T extends string>({ label, names, value, onChange }: Props<T>) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {names.map((name) => (
        <button key={name} type="button" aria-pressed={name === value} onClick={() => onChange(name)}>
          {name}
        </button>
      ))}
    </div>
  );
}
