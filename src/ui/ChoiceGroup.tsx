import { type ReactNode, useId } from 'react';

interface Choice<T> {
  value: T;
  name: string;
  detail?: string;
  picture?: ReactNode;
  disabled?: boolean;
}

interface Props<T> {
  legend: string;
  hint?: string;
  choices: readonly Choice<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string;
  /** Long choices read better one per line. */
  stacked?: boolean;
  /** Two per line. */
  grid?: boolean;
}

export function ChoiceGroup<T extends string | number>(props: Props<T>) {
  const { legend, hint, choices, value, onChange, error, stacked, grid } = props;
  const id = useId();
  return (
    <fieldset className="field" aria-describedby={error ? `${id}-error` : undefined}>
      <legend>{legend}</legend>
      {hint && <p className="hint">{hint}</p>}
      <div className={`choices${stacked ? ' stacked' : ''}${grid ? ' in-grid' : ''}`}>
        {choices.map((choice) => (
          <label key={choice.value} className="choice">
            <input
              type="radio"
              name={id}
              disabled={choice.disabled}
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
            />
            {choice.picture}
            <span className="choice-name">{choice.name}</span>
            {choice.detail && <span className="hint">{choice.detail}</span>}
          </label>
        ))}
      </div>
      {error && (
        <p className="error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
