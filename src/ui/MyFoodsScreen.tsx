import { useState } from 'react';
import type { Food } from '../logic/types';
import { FoodForm } from './FoodForm';
import { FoodRow } from './FoodRow';
import { ScreenHeader } from './ScreenHeader';
import type { Log } from './useLog';

interface Props {
  log: Log;
  onBack: () => void;
}

export function MyFoodsScreen({ log, onBack }: Props) {
  const [editing, setEditing] = useState<Food | 'new' | null>(null);
  const close = () => setEditing(null);

  if (editing) {
    const food = editing === 'new' ? null : editing;
    return (
      <>
        <ScreenHeader title={food ? 'Edit food' : 'New food'} onBack={close} />
        {food && <p className="hint form-note">Days you already logged stay as they were.</p>}
        <FoodForm
          food={food}
          saveLabel="Save food"
          onSave={async (next) => {
            await log.saveFood(next);
            close();
          }}
          onRemove={
            food
              ? async () => {
                  await log.removeFood(food.id);
                  close();
                }
              : undefined
          }
        />
      </>
    );
  }

  const foods = [...log.foods].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <ScreenHeader title="My foods" onBack={onBack} />
      {foods.length === 0 ? (
        <p className="panel">Foods you add yourself are kept here, so you only type a label once.</p>
      ) : (
        <ul className="panel food-list">
          {foods.map((food) => (
            <FoodRow
              key={food.id}
              food={food}
              amount={{ count: food.baseQty, portion: null }}
              onPress={() => setEditing(food)}
            />
          ))}
        </ul>
      )}
      <button type="button" className="button" onClick={() => setEditing('new')}>
        New food
      </button>
    </>
  );
}
