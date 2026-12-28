import { type FormEvent, useState } from 'react';
import { profileLimits } from '../config/rules';
import { parseNumber } from '../logic/profileForm';
import { NumberField } from './NumberField';
import { SaveError } from './SaveError';
import { useSave } from './useSave';

interface Props {
  currentKg: number;
  onSave: (kg: number) => Promise<void>;
  onRemove?: () => Promise<void>;
}

export function WeightForm({ currentKg, onSave, onRemove }: Props) {
  const [typed, setTyped] = useState(String(currentKg));
  const [showError, setShowError] = useState(false);
  const { save, failed } = useSave();
  const { min, max } = profileLimits.weightKg;
  const kg = parseNumber(typed);
  const valid = kg !== null && kg >= min && kg <= max;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (valid) void save(() => onSave(kg));
    else setShowError(true);
  }

  return (
    <form className="profile-form" onSubmit={submit} noValidate>
      <NumberField
        label="Weight"
        unit="kg"
        decimal
        value={typed}
        onChange={setTyped}
        error={showError && !valid ? `Enter a weight from ${min} to ${max} kg.` : undefined}
      />
      <p className="hint">
        Weight moves up and down by a kilo or two from day to day, so once a week is plenty. Your latest weight also
        updates your daily goal, unless you set your own number.
      </p>
      {failed && <SaveError />}
      <button type="submit" className="button">
        Save
      </button>
      {onRemove && (
        <button type="button" className="button quiet" onClick={() => void save(onRemove)}>
          Remove
        </button>
      )}
    </form>
  );
}
