import { type FormEvent, useState } from 'react';
import { foodLimits } from '../config/rules';
import { readCount } from '../logic/foodForm';
import { nutrientsFor } from '../logic/meals';
import type { Amount, Food } from '../logic/types';
import { ChoiceGroup } from './ChoiceGroup';
import { formatGrams, formatKcal } from './labels';
import { NumberField } from './NumberField';
import { SaveError } from './SaveError';
import { useSave } from './useSave';

interface Props {
  food: Food;
  initial: Amount;
  saveLabel: string;
  onSave: (amount: Amount) => Promise<void>;
  onRemove?: () => Promise<void>;
}

/** The choice for typing grams or ml directly, next to the food's portions. */
const PLAIN = -1;

function sourceNote({ source, valuesFrom }: Food): string | null {
  if (source === 'chain') return `Numbers from ${valuesFrom}.`;
  if (source !== 'estimate') return null;
  return valuesFrom
    ? `Estimate. Numbers from ${valuesFrom}, so sizes and recipes in Egypt may differ.`
    : 'Estimate from a typical recipe. The real number depends on who made it.';
}

export function AmountForm({ food, initial, saveLabel, onSave, onRemove }: Props) {
  // A logged portion may no longer be on the list if the food was changed since.
  const known = food.portions.some(({ name, qty }) => name === initial.portion?.name && qty === initial.portion.qty);
  const portions = initial.portion && !known ? [initial.portion, ...food.portions] : food.portions;
  const [choice, setChoice] = useState(() =>
    portions.findIndex(({ name, qty }) => name === initial.portion?.name && qty === initial.portion.qty),
  );
  const [typed, setTyped] = useState(String(initial.count));
  const [showError, setShowError] = useState(false);
  const { save, failed } = useSave();

  const count = readCount(typed);
  const portion = portions[choice] ?? null;
  const eaten = count === null ? null : nutrientsFor(food, { count, portion });

  function choose(next: number) {
    // 2 plates should not turn into 2 g, so switching starts from a sensible amount.
    if ((next === PLAIN) !== (choice === PLAIN)) setTyped(next === PLAIN ? '100' : '1');
    setChoice(next);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (count === null) setShowError(true);
    else void save(() => onSave({ count, portion }));
  }

  return (
    <form className="profile-form" onSubmit={submit} noValidate>
      <div>
        <h2 dir="auto">{food.name}</h2>
        {food.nameAr && (
          <p className="hint" lang="ar" dir="rtl">
            {food.nameAr}
          </p>
        )}
        {sourceNote(food) && <p className="hint">{sourceNote(food)}</p>}
      </div>
      {portions.length > 0 && (
        <ChoiceGroup
          legend="Measure in"
          stacked
          choices={[
            ...portions.map(({ name, qty }, value) => ({ value, name: `${name} (${qty} ${food.unit})` })),
            { value: PLAIN, name: food.unit === 'ml' ? 'ml' : 'grams' },
          ]}
          value={choice}
          onChange={choose}
        />
      )}
      <NumberField
        label="How much?"
        unit={portion ? portion.name : food.unit === 'serving' ? 'servings' : food.unit}
        decimal
        value={typed}
        onChange={setTyped}
        error={showError && count === null ? `Enter a number up to ${foodLimits.amount.max}.` : undefined}
      />
      <section className="panel goal" aria-live="polite">
        <p className="big-number">{eaten ? formatKcal(eaten.kcal) : '– kcal'}</p>
        {eaten && (
          <p>
            {(
              [
                ['Protein', eaten.proteinG],
                ['Carbs', eaten.carbsG],
                ['Fat', eaten.fatG],
              ] as const
            )
              .filter(([, grams]) => grams !== null)
              .map(([name, grams]) => `${name} ${formatGrams(grams!)}`)
              .join(' · ')}
          </p>
        )}
      </section>
      {failed && <SaveError />}
      <button type="submit" className="button">
        {saveLabel}
      </button>
      {onRemove && (
        <button type="button" className="button quiet" onClick={() => void save(onRemove)}>
          Remove
        </button>
      )}
    </form>
  );
}
