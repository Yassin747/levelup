import { useMemo } from 'react';
import { type Meal, mealsFrom, totalsFor } from '../logic/meals';
import type { MealItem, MealSlot } from '../logic/types';
import { formatDay, formatKcal, slotLabels } from './labels';
import { SaveError } from './SaveError';
import { ScreenHeader } from './ScreenHeader';
import { useSave } from './useSave';

interface Props {
  items: readonly MealItem[];
  date: string;
  slot: MealSlot;
  today: string;
  onCopy: (meal: Meal) => Promise<void>;
  onBack: () => void;
}

const MOST_SHOWN = 40;

export function CopyMealScreen({ items, date, slot, today, onCopy, onBack }: Props) {
  const { save, failed } = useSave();
  const meals = useMemo(
    () => mealsFrom(items).filter((meal) => meal.date !== date || meal.slot !== slot).slice(0, MOST_SHOWN),
    [items, date, slot],
  );
  return (
    <>
      <ScreenHeader title="Copy a meal" onBack={onBack} />
      {failed && <SaveError />}
      {meals.length === 0 ? (
        <p className="panel">Meals you log will show up here, ready to copy.</p>
      ) : (
        <ul className="panel food-list">
          {meals.map((meal) => (
            <li key={`${meal.date} ${meal.slot}`}>
              <button type="button" className="food-row" onClick={() => void save(() => onCopy(meal))}>
                <span className="food-name">
                  <span>
                    {slotLabels[meal.slot]}, {formatDay(meal.date, today).replace(/^[TY]/, (c) => c.toLowerCase())}
                  </span>
                  <span className="hint">{meal.items.map((item) => item.food.name).join(', ')}</span>
                </span>
                <span className="food-kcal">{formatKcal(totalsFor(meal.items).kcal)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
