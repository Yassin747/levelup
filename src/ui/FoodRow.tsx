import { nutrientsFor } from '../logic/meals';
import type { Amount, Food } from '../logic/types';
import { formatAmount, formatKcal } from './labels';

interface Props {
  food: Food;
  amount: Amount;
  onPress: () => void;
}

/** A food in a list: its name, an amount, and what that amount comes to. */
export function FoodRow({ food, amount, onPress }: Props) {
  return (
    <li>
      <button type="button" className="food-row" onClick={onPress}>
        <span className="food-name">
          <span dir="auto">{food.name}</span>
          <span className="hint">
            {formatAmount(amount, food.unit)}
            {food.source === 'estimate' && ' · estimate'}
            {food.source === 'mine' && ' · my food'}
          </span>
        </span>
        <span className="food-kcal">{formatKcal(nutrientsFor(food, amount).kcal)}</span>
      </button>
    </li>
  );
}
