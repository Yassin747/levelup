import { useCallback, useMemo, useState } from 'react';
import { builtInFoods } from '../config/foods';
import type { Storage } from '../data/storage';
import { totalXp } from '../logic/meals';
import type { Amount, Day, Food, FoodLog, MealItem, MealSlot } from '../logic/types';

export interface Log extends FoodLog {
  xp: number;
  /** Everything that can be searched, the player's own foods first. */
  allFoods: readonly Food[];
  goalFor(date: string): number;
  addFoods(date: string, slot: MealSlot, foods: readonly (Amount & { food: Food })[]): Promise<void>;
  changeAmount(item: MealItem, amount: Amount): Promise<void>;
  removeItem(item: MealItem): Promise<void>;
  saveFood(food: Food): Promise<void>;
  removeFood(id: string): Promise<void>;
  /** A changed goal counts from today on. Earlier days keep the goal they had. */
  setGoalFrom(today: string, goalKcal: number): Promise<void>;
}

const replaceBy = <T,>(list: readonly T[], next: readonly T[], key: (entry: T) => string): T[] => {
  const changed = new Set(next.map(key));
  return [...list.filter((entry) => !changed.has(key(entry))), ...next];
};

/**
 * The food log, kept in memory and saved on every change. Each change is saved first and shown
 * after, so the screen never shows something that wasn't saved.
 */
export function useLog(storage: Storage, loaded: FoodLog, currentGoalKcal: number): Log {
  const [log, setLog] = useState(loaded);

  const goalFor = useCallback(
    (date: string) => log.days.find((day) => day.date === date)?.goalKcal ?? currentGoalKcal,
    [log.days, currentGoalKcal],
  );

  return useMemo(() => {
    async function putItems(items: MealItem[], day: Day) {
      await storage.putItems(items, day);
      setLog((current) => ({
        ...current,
        items: replaceBy(current.items, items, (item) => item.id),
        days: replaceBy(current.days, [day], (entry) => entry.date),
      }));
    }
    return {
      ...log,
      xp: totalXp(log.items),
      allFoods: [...log.foods, ...builtInFoods],
      goalFor,
      addFoods(date, slot, foods) {
        const now = Date.now();
        const items = foods.map(({ food, count, portion }, index) => ({
          id: crypto.randomUUID(),
          date,
          slot,
          food,
          count,
          portion,
          addedAt: now + index,
        }));
        return putItems(items, { date, goalKcal: goalFor(date) });
      },
      changeAmount: (item, { count, portion }) =>
        putItems([{ ...item, count, portion }], { date: item.date, goalKcal: goalFor(item.date) }),
      async removeItem({ id }) {
        await storage.deleteItem(id);
        setLog((current) => ({ ...current, items: current.items.filter((item) => item.id !== id) }));
      },
      async saveFood(food) {
        await storage.putFood(food);
        setLog((current) => ({ ...current, foods: replaceBy(current.foods, [food], ({ id }) => id) }));
      },
      async removeFood(id) {
        await storage.deleteFood(id);
        setLog((current) => ({ ...current, foods: current.foods.filter((food) => food.id !== id) }));
      },
      async setGoalFrom(today, goalKcal) {
        const changed = log.days.filter((day) => day.date >= today).map((day) => ({ ...day, goalKcal }));
        for (const day of changed) await storage.putDay(day);
        setLog((current) => ({ ...current, days: replaceBy(current.days, changed, ({ date }) => date) }));
      },
    };
  }, [storage, log, goalFor]);
}
