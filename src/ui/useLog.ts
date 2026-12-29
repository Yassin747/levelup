import { useCallback, useEffect, useMemo, useState } from 'react';
import { builtInFoods } from '../config/foods';
import type { Trophy } from '../config/trophies';
import type { Storage } from '../data/storage';
import { earnedBonuses, xpFrom } from '../logic/game';
import { newTrophies, statsFrom } from '../logic/trophies';
import type { Amount, Day, Food, FoodLog, MealItem, MealSlot, WeighIn, Workout } from '../logic/types';

export interface Log extends FoodLog {
  xp: number;
  /** Everything that can be searched, the player's own foods first. */
  allFoods: readonly Food[];
  goalFor(date: string): number;
  isFinished(date: string): boolean;
  addFoods(date: string, slot: MealSlot, foods: readonly (Amount & { food: Food })[]): Promise<void>;
  changeAmount(item: MealItem, amount: Amount): Promise<void>;
  removeItem(item: MealItem): Promise<void>;
  /** Settles a day, so its result counts. Later changes to the day still update the result. */
  finishDay(date: string): Promise<void>;
  saveWorkout(workout: Workout): Promise<void>;
  removeWorkout(id: string): Promise<void>;
  saveWeighIns(weighIns: WeighIn[]): Promise<void>;
  removeWeighIn(date: string): Promise<void>;
  saveFood(food: Food): Promise<void>;
  removeFood(id: string): Promise<void>;
  /** A changed goal counts from today on. Earlier days keep the goal they had. */
  setGoalFrom(today: string, goalKcal: number): Promise<void>;
  /** Trophies unlocked since the player last closed the pop-up. */
  justUnlocked: readonly Trophy[];
  clearJustUnlocked(): void;
  /** Shows another log without saving it, with these trophies won on top. Only for test mode. */
  pretend(log: FoodLog, won?: readonly Trophy[]): void;
}

const replaceBy = <T,>(list: readonly T[], next: readonly T[], key: (entry: T) => string): T[] => {
  const changed = new Set(next.map(key));
  return [...list.filter((entry) => !changed.has(key(entry))), ...next];
};

/**
 * The food log, kept in memory and saved on every change. Each change is saved first and shown
 * after, so the screen never shows something that wasn't saved.
 */
export function useLog(storage: Storage, loaded: FoodLog, currentGoalKcal: number, today: string): Log {
  const [log, setLog] = useState(loaded);
  const [justUnlocked, setJustUnlocked] = useState<readonly Trophy[]>([]);

  // Runs again after each unlock, because its XP can reach the level another trophy waits for.
  useEffect(() => {
    const earned = newTrophies(statsFrom(log), log.unlocks);
    if (earned.length === 0) return;
    let current = true;
    const unlocks = earned.map(({ id }) => ({ id, date: today }));
    storage.putUnlocks(unlocks).then(
      () => {
        if (!current) return;
        setLog((before) => ({ ...before, unlocks: replaceBy(before.unlocks, unlocks, ({ id }) => id) }));
        setJustUnlocked((before) => replaceBy(before, earned, ({ id }) => id));
      },
      // Nothing is lost: the next change, or the next visit, tries again.
      () => {},
    );
    return () => {
      current = false;
    };
  }, [storage, log, today]);

  const goalFor = useCallback(
    (date: string) => log.days.find((day) => day.date === date)?.goalKcal ?? currentGoalKcal,
    [log.days, currentGoalKcal],
  );

  return useMemo(() => {
    const dayFor = (date: string): Day => ({
      ...log.days.find((day) => day.date === date),
      date,
      goalKcal: goalFor(date),
    });
    async function putItems(items: MealItem[], day: Day) {
      const bonuses = earnedBonuses(replaceBy(log.items, items, (item) => item.id), log.bonuses);
      await storage.putItems(items, day, bonuses);
      setLog((current) => ({
        ...current,
        items: replaceBy(current.items, items, (item) => item.id),
        days: replaceBy(current.days, [day], (entry) => entry.date),
        bonuses: [...current.bonuses, ...bonuses],
      }));
    }
    return {
      ...log,
      xp: xpFrom(log),
      allFoods: [...log.foods, ...builtInFoods],
      justUnlocked,
      clearJustUnlocked: () => setJustUnlocked([]),
      pretend({ items, days, foods, bonuses, unlocks, workouts, weighIns }, won = []) {
        const had = new Set(unlocks.map(({ id }) => id));
        const added = won.filter(({ id }) => !had.has(id)).map(({ id }) => ({ id, date: today }));
        setLog({ items, days, foods, bonuses, unlocks: [...unlocks, ...added], workouts, weighIns });
        setJustUnlocked(won);
      },
      goalFor,
      isFinished: (date) => dayFor(date).finished === true,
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
        return putItems(items, dayFor(date));
      },
      changeAmount: (item, { count, portion }) =>
        putItems([{ ...item, count, portion }], dayFor(item.date)),
      async removeItem({ id }) {
        await storage.deleteItem(id);
        setLog((current) => ({ ...current, items: current.items.filter((item) => item.id !== id) }));
      },
      async finishDay(date) {
        const day = { ...dayFor(date), finished: true };
        await storage.putDay(day);
        setLog((current) => ({ ...current, days: replaceBy(current.days, [day], (entry) => entry.date) }));
      },
      async saveWorkout(workout) {
        await storage.putWorkout(workout);
        setLog((current) => ({ ...current, workouts: replaceBy(current.workouts, [workout], ({ id }) => id) }));
      },
      async removeWorkout(id) {
        await storage.deleteWorkout(id);
        setLog((current) => ({ ...current, workouts: current.workouts.filter((workout) => workout.id !== id) }));
      },
      async saveWeighIns(weighIns) {
        await storage.putWeighIns(weighIns);
        setLog((current) => ({ ...current, weighIns: replaceBy(current.weighIns, weighIns, ({ date }) => date) }));
      },
      async removeWeighIn(date) {
        await storage.deleteWeighIn(date);
        setLog((current) => ({ ...current, weighIns: current.weighIns.filter((entry) => entry.date !== date) }));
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
  }, [storage, log, goalFor, justUnlocked, today]);
}
