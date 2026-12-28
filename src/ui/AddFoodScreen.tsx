import { useMemo, useState } from 'react';
import type { ProductSource } from '../data/openFoodFacts';
import { searchFoods, usualFoods } from '../logic/foodSearch';
import type { Product } from '../logic/product';
import type { Amount, Food, MealSlot } from '../logic/types';
import { AmountForm } from './AmountForm';
import { FoodForm } from './FoodForm';
import { FoodRow } from './FoodRow';
import { slotLabels } from './labels';
import { type OnlineSearch, OnlineSearchScreen } from './OnlineSearchScreen';
import { QuickAddForm } from './QuickAddForm';
import { ScanScreen } from './ScanScreen';
import { ScreenHeader } from './ScreenHeader';
import type { Log } from './useLog';

interface Props {
  log: Log;
  products: ProductSource;
  slot: MealSlot;
  today: string;
  onAdd: (food: Food, amount: Amount) => Promise<void>;
  onBack: () => void;
}

type View =
  | { name: 'search' | 'new' | 'quick' | 'scan' | 'online' }
  | { name: 'amount'; food: Food; amount: Amount }
  | { name: 'product'; barcode: string; product: Product | null; from: 'scan' | 'online' };

const MOST_USUAL = 30;
/** Enough to browse a whole chain's menu by typing its name. */
const MOST_FOUND = 80;

const startingAmount = (food: Food): Amount =>
  food.portions[0]
    ? { count: 1, portion: food.portions[0] }
    : { count: food.unit === 'serving' ? 1 : 100, portion: null };

function productNote(product: Product | null): string {
  if (!product) return 'Type the numbers from the label once. Next time you scan this barcode, the app knows it.';
  if (!product.draft.kcal) return 'The online list has no calories for this one. Add them from the label.';
  return 'Volunteers filled this in, so compare it with the label before you save it.';
}

export function AddFoodScreen({ log, products, slot, today, onAdd, onBack }: Props) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>({ name: 'search' });
  const [online, setOnline] = useState<OnlineSearch | null>(null);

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

  function toSearch() {
    setOnline(null);
    setView({ name: 'search' });
  }
  const toAmount = (food: Food) =>
    setView({ name: 'amount', food, amount: lastAmounts.get(food.id) ?? startingAmount(food) });
  async function saveNew(food: Food) {
    await log.saveFood(food);
    toAmount(food);
  }
  function openProduct(barcode: string, product: Product | null, from: 'scan' | 'online') {
    const known = log.foods.find((food) => food.barcode === barcode);
    if (known) toAmount(known);
    else setView({ name: 'product', barcode, product, from });
  }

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
          start={{ name: query.trim() }}
          saveLabel="Save food"
          onSave={saveNew}
        />
      </>
    );
  }
  if (view.name === 'scan') {
    return (
      <ScanScreen
        products={products}
        myFoods={log.foods}
        onKnown={toAmount}
        onNew={(barcode, product) => openProduct(barcode, product, 'scan')}
        onBack={toSearch}
      />
    );
  }
  if (view.name === 'online') {
    return (
      <OnlineSearchScreen
        products={products}
        startingQuery={query}
        last={online}
        onAnswer={setOnline}
        onPick={(product) => openProduct(product.barcode, product, 'online')}
        onBack={toSearch}
      />
    );
  }
  if (view.name === 'product') {
    return (
      <>
        <ScreenHeader
          title={view.product ? 'Check the label' : 'New food'}
          onBack={() => setView({ name: view.from })}
        />
        <p className="hint form-note">{productNote(view.product)}</p>
        <FoodForm
          food={null}
          start={view.product?.draft}
          barcode={view.barcode}
          saveLabel="Save food"
          onSave={saveNew}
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
      <div className="button-pair find-pair">
        <button type="button" className="button quiet" onClick={() => setView({ name: 'scan' })}>
          Scan barcode
        </button>
        <button type="button" className="button quiet" onClick={() => setView({ name: 'online' })}>
          Search online
        </button>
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
            ? 'Nothing found. Try another word, search online, or add it yourself.'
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
