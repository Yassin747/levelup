import { type FormEvent, useState } from 'react';
import { draftFromFood, emptyFoodDraft, type FoodBasis, type FoodDraft, numbersFit, readFoodDraft } from '../logic/foodForm';
import type { Food } from '../logic/types';
import { ChoiceGroup } from './ChoiceGroup';
import { NumberField } from './NumberField';
import { SaveError } from './SaveError';
import { showFirstError } from './showFirstError';
import { TextField } from './TextField';
import { useSave } from './useSave';

interface Props {
  food: Food | null;
  /** What a new food starts with. */
  start?: Partial<FoodDraft>;
  barcode?: string;
  saveLabel: string;
  onSave: (food: Food) => Promise<void>;
  onRemove?: () => Promise<void>;
}

const bases: { value: FoodBasis; name: string }[] = [
  { value: 'g', name: '100 g' },
  { value: 'ml', name: '100 ml' },
  { value: 'serving', name: 'A serving' },
];

export function FoodForm({ food, start, barcode, saveLabel, onSave, onRemove }: Props) {
  const [draft, setDraft] = useState<FoodDraft>(() =>
    food ? draftFromFood(food) : { ...emptyFoodDraft, ...start },
  );
  const [showErrors, setShowErrors] = useState(false);
  const { save, failed } = useSave();
  const read = readFoodDraft(draft);
  const errors = showErrors ? read.errors : {};
  const field = (key: Exclude<keyof FoodDraft, 'basis'>) => ({
    value: draft[key],
    onChange: (value: string) => setDraft((current) => ({ ...current, [key]: value })),
    error: errors[key],
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { food: details } = read;
    if (!details) {
      setShowErrors(true);
      showFirstError(event.currentTarget);
      return;
    }
    const code = food?.barcode ?? barcode;
    const id = food?.id ?? `mine-${crypto.randomUUID()}`;
    void save(() => onSave({ ...details, id, source: 'mine', ...(code && { barcode: code }) }));
  }

  return (
    <form className="profile-form" onSubmit={submit} noValidate>
      <TextField label="Name" {...field('name')} />
      <ChoiceGroup
        legend="The numbers are for"
        choices={bases}
        value={draft.basis}
        onChange={(basis) => setDraft((current) => ({ ...current, basis }))}
      />
      <NumberField label="Calories" unit="kcal" decimal {...field('kcal')} />
      <NumberField label="Protein (optional)" unit="g" decimal {...field('proteinG')} />
      <div className="field-pair">
        <NumberField label="Carbs (optional)" unit="g" decimal {...field('carbsG')} />
        <NumberField label="Fat (optional)" unit="g" decimal {...field('fatG')} />
      </div>
      {draft.basis !== 'serving' && (
        <NumberField label="One packet or piece is (optional)" unit={draft.basis} decimal {...field('portionQty')} />
      )}
      {read.food && !numbersFit(read.food.nutrients) && (
        <p className="hint" role="status">
          The calories don’t fit the protein, carbs and fat. Check them against the label.
        </p>
      )}
      {failed && <SaveError />}
      <button type="submit" className="button">
        {saveLabel}
      </button>
      {onRemove && (
        <button type="button" className="button quiet" onClick={() => void save(onRemove)}>
          Delete this food
        </button>
      )}
    </form>
  );
}
