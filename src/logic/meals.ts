import { mealXp } from '../config/rules';
import { type Amount, type Food, type MealItem, type MealSlot, mealSlots, type Nutrients } from './types';

export function nutrientsFor(food: Food, amount: Amount): Nutrients {
  const share = (amount.count * (amount.portion?.qty ?? 1)) / food.baseQty;
  const scale = (value: number | null) => (value === null ? null : value * share);
  const { kcal, proteinG, carbsG, fatG } = food.nutrients;
  return { kcal: kcal * share, proteinG: scale(proteinG), carbsG: scale(carbsG), fatG: scale(fatG) };
}

export interface Totals {
  kcal: number;
  proteinG: number;
}

/** Unknown protein counts as none, so a total never claims more than was entered. */
export function totalsFor(items: readonly MealItem[]): Totals {
  let kcal = 0;
  let proteinG = 0;
  for (const item of items) {
    const eaten = nutrientsFor(item.food, item);
    kcal += eaten.kcal;
    proteinG += eaten.proteinG ?? 0;
  }
  // Adding decimals can leave 24.999999, which would wrongly miss the bonus.
  return { kcal: Math.round(kcal * 1000) / 1000, proteinG: Math.round(proteinG * 1000) / 1000 };
}

export function mealXpFor(items: readonly MealItem[]): number {
  if (items.length === 0) return 0;
  const bonus = totalsFor(items).proteinG >= mealXp.proteinBonusFromG ? mealXp.proteinBonus : 0;
  return mealXp.logged + bonus;
}

export interface Meal {
  date: string;
  slot: MealSlot;
  items: MealItem[];
}

/** Groups logged foods into meals, newest day first and in the order of the day. */
export function mealsFrom(items: readonly MealItem[]): Meal[] {
  const meals = new Map<string, Meal>();
  for (const item of [...items].sort((a, b) => a.addedAt - b.addedAt)) {
    const key = `${item.date} ${item.slot}`;
    const meal = meals.get(key) ?? { date: item.date, slot: item.slot, items: [] };
    meal.items.push(item);
    meals.set(key, meal);
  }
  return [...meals.values()].sort(
    (a, b) => b.date.localeCompare(a.date) || mealSlots.indexOf(a.slot) - mealSlots.indexOf(b.slot),
  );
}

/** Meal XP is always worked out from what is logged, so removing food removes its XP. */
export const mealsXp = (items: readonly MealItem[]) =>
  mealsFrom(items).reduce((sum, meal) => sum + mealXpFor(meal.items), 0);
