import { type FormEvent, useState } from 'react';
import { emptyFoodDraft, readFoodDraft } from '../logic/foodForm';
import { foldText } from '../logic/foodSearch';
import type { Food } from '../logic/types';
import { NumberField } from './NumberField';
import { SaveError } from './SaveError';
import { TextField } from './TextField';
import { useSave } from './useSave';

interface Props {
  suggestedName: string;
  onSave: (food: Food) => Promise<void>;
}

/** For when the calories are all you know. */
export function QuickAddForm({ suggestedName, onSave }: Props) {
  const [name, setName] = useState(suggestedName);
  const [kcal, setKcal] = useState('');
  const [proteinG, setProteinG] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const { save, failed } = useSave();
  const read = readFoodDraft({ ...emptyFoodDraft, basis: 'serving', name, kcal, proteinG });
  const errors = showErrors ? read.errors : {};

  function submit(event: FormEvent) {
    event.preventDefault();
    const { food } = read;
    if (!food) setShowErrors(true);
    // The same name and calories count as the same food, so it shows up once among your usual foods.
    else void save(() => onSave({ ...food, id: `quick-${foldText(food.name)}-${food.nutrients.kcal}`, source: 'quick' }));
  }

  return (
    <form className="profile-form" onSubmit={submit} noValidate>
      <TextField label="Name" value={name} onChange={setName} error={errors.name} />
      <NumberField label="Calories" unit="kcal" decimal value={kcal} onChange={setKcal} error={errors.kcal} />
      <NumberField
        label="Protein (optional)"
        unit="g"
        decimal
        value={proteinG}
        onChange={setProteinG}
        error={errors.proteinG}
      />
      {failed && <SaveError />}
      <button type="submit" className="button">
        Add to meal
      </button>
    </form>
  );
}
