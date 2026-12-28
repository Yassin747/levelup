import { useMemo, useState } from 'react';
import { searchFoods, usualFoods } from '../logic/foodSearch';
import type { Amount, Food, MealSlot } from '../logic/types';
import { AmountForm } from './AmountForm';
import { FoodForm } from './FoodForm';
import { FoodRow } from './FoodRow';
import { slotLabels } from './labels';
import { QuickAddForm } from './QuickAddForm';
import { ScreenHeader } from './ScreenHeader';
import type { Log } from './useLog';

interface Props {
  log: Log;
  slot: MealSlot;
  today: string;
  onAdd: (food: Food, amount: Amount) => Promise<void>;
  onBack: () => void;
}

type View = { name: 'search' } | { name: 'amount'; food: Food; amount: Amount } | { name: 'new' } | { name: 'quick' };

const MOST_USUAL = 30;
/** Enough to browse a whole chain's menu by typing its name. */
const MOST_FOUND = 80;

const startingAmount = (food: Food): Amount =>
  food.portions[0]
    ? { count: 1, portion: food.portions[0] }
    : { count: food.unit === 'serving' ? 1 : 100, portion: null };

export function AddFoodScreen({ log, slot, today, onAdd, onBack }: Props) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>({ name: 'search' });

  const usual = useMemo(
    () => usualFoods(log.items, new Map(log.allFoods.map((food) => [food.id, food])), today, Infinity),
    [log.items, log.allFoods, today],
  );
  const lastAmounts = useMemo(() => new Map(usual.map(({ food, last }) => [food.id, last])), [usual]);
  const searching = query.trim() !== '';
  const shown = searching
    ? searchFoods(query, log.allFoods)
        .slice(0, MOST_FOUND)
        .map((food) => ({ food, last: lastAmounts.get(food.id) ?? startingAmount(food) }))
    : usual.slice(0, MOST_USUAL);

  const toSearch = () => setView({ name: 'search' });

  if (view.name === 'amount') {
    return (
      <>
        <ScreenHeader title="Amount" onBack={toSearch} />
        <AmountForm
          food={view.food}
          initial={view.amount}
          saveLabel={`Add to ${slotLabels[slot].toLowerCase()}`}
          onSave={(amount) => onAdd(view.food, amount)}
        />
      </>
    );
  }
  if (view.name === 'new') {
    return (
      <>
        <ScreenHeader title="New food" onBack={toSearch} />
        <FoodForm
          food={null}
          suggestedName={query.trim()}
          saveLabel="Save food"
          onSave={async (food) => {
            await log.saveFood(food);
            setView({ name: 'amount', food, amount: startingAmount(food) });
          }}
        />
      </>
    );
  }
  if (view.name === 'quick') {
    return (
      <>
        <ScreenHeader title="Quick add" onBack={toSearch} />
        <QuickAddForm suggestedName={query.trim()} onSave={(food) => onAdd(food, { count: 1, portion: null })} />
      </>
    );
  }

  return (
    <>
      <ScreenHeader title={slotLabels[slot]} onBack={onBack} />
      <div className="number-input search">
        <input
          type="search"
          dir="auto"
          aria-label="Search foods"
          placeholder="Search in English or Arabic"
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {!searching && shown.length > 0 && <h2 className="list-title">Your usual foods</h2>}
      {shown.length > 0 && (
        <ul className="panel food-list">
          {shown.map(({ food, last }) => (
            <FoodRow
              key={food.id}
              food={food}
              amount={last}
              onPress={() => setView({ name: 'amount', food, amount: last })}
            />
          ))}
        </ul>
      )}
      {shown.length === 0 && (
        <p className="panel">
          {searching
            ? 'Nothing found. Try another word, or add it yourself.'
            : 'Search for a food to log it. The ones you eat often will show up here.'}
        </p>
      )}
      <div className="button-pair">
        <button type="button" className="button quiet" onClick={() => setView({ name: 'new' })}>
          New food
        </button>
        <button type="button" className="button quiet" onClick={() => setView({ name: 'quick' })}>
          Quick add
        </button>
      </div>
    </>
  );
}
