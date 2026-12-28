import { expect, test } from 'vitest';
import { trophies } from '../config/trophies';
import { addDays } from './dates';
import { logged, rice } from './testFood';
import { emptyLog } from './types';
import type { FoodLog, MealItem } from './types';
import { newTrophies, statsFrom } from './trophies';

const START = '2026-03-10';
const at = (date: string, hour = 12) => new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`).getTime();
const dayOf = (date: string, kcal = 2000): MealItem[] =>
  (['lunch', 'dinner'] as const).map((slot) =>
    logged({ date, slot, addedAt: at(date), food: { ...rice, baseQty: 1, nutrients: { ...rice.nutrients, kcal: kcal / 2 } }, count: 1 }),
  );
const log = (changes: Partial<FoodLog>): FoodLog => ({ ...emptyLog, ...changes });
const finished = (dates: string[]) => dates.map((date) => ({ date, goalKcal: 2000, finished: true }));

test('ids are unique, and every tier has trophies', () => {
  expect(new Set(trophies.map(({ id }) => id)).size).toBe(trophies.length);
  expect(new Set(trophies.map(({ tier }) => tier))).toEqual(new Set(['bronze', 'silver', 'gold', 'platinum']));
});

test('an empty log only has its setup done', () => {
  expect(newTrophies(statsFrom(emptyLog), []).map(({ id }) => id)).toEqual(['setup_complete']);
});

test('the first meal earns First Bite once', () => {
  const stats = statsFrom(log({ items: [logged({ addedAt: at(START) })] }));
  expect(newTrophies(stats, []).map(({ id }) => id)).toEqual(['first_bite', 'setup_complete']);
  expect(newTrophies(stats, [{ id: 'first_bite', date: START }]).map(({ id }) => id)).toEqual(['setup_complete']);
});

test('on target days count only when finished, and in a row only without gaps', () => {
  const dates = [0, 1, 2, 4].map((offset) => addDays(START, offset));
  const items = dates.flatMap((date) => dayOf(date));
  expect(statsFrom(log({ items }))).toMatchObject({ targetDays: 0, targetRun: 0 });
  expect(statsFrom(log({ items, days: finished(dates) }))).toMatchObject({ targetDays: 4, targetRun: 3 });
});

test('a near miss breaks a run on target', () => {
  const dates = [0, 1, 2].map((offset) => addDays(START, offset));
  const items = [...dayOf(dates[0]!), ...dayOf(dates[1]!, 1700), ...dayOf(dates[2]!)];
  expect(statsFrom(log({ items, days: finished(dates) }))).toMatchObject({ targetDays: 2, targetRun: 1 });
});

test('dead centre is within 5 kcal of the goal', () => {
  const stats = (kcal: number) => statsFrom(log({ items: dayOf(START, kcal), days: finished([START]) })).deadCentre;
  expect([stats(1994), stats(1995), stats(2005), stats(2006)]).toEqual([0, 1, 1, 0]);
});

test('food added after its day, or in the night, is noticed', () => {
  expect(statsFrom(log({ items: [logged({ date: START, addedAt: at(START, 23) })] }))).toMatchObject({ lateAdds: 0, nightSnacks: 0 });
  expect(statsFrom(log({ items: [logged({ date: START, addedAt: at('2026-03-11', 9) })] })).lateAdds).toBe(1);
  expect(statsFrom(log({ items: [logged({ date: START, slot: 'snack', addedAt: at(START, 2) })] })).nightSnacks).toBe(1);
});

test('coming back needs at least 5 empty days in between', () => {
  const back = (offset: number) => statsFrom(log({ items: [...dayOf(START), ...dayOf(addDays(START, offset))] })).comebacks;
  expect([back(1), back(5), back(6)]).toEqual([0, 0, 1]);
});

test('meals, protein, variety and restaurants are counted', () => {
  const items = [
    ...(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((slot) =>
      logged({ slot, food: { ...rice, id: slot, nutrients: { ...rice.nutrients, proteinG: 30 } } }),
    ),
    logged({ slot: 'snack', food: { ...rice, id: 'a', valuesFrom: 'KFC' } }),
    logged({ slot: 'snack', food: { ...rice, id: 'b', valuesFrom: 'KFC' } }),
    logged({ slot: 'snack', food: { ...rice, id: 'c', barcode: '1' } }),
  ];
  expect(statsFrom(log({ items, foods: [{ ...rice, source: 'mine' }] }))).toMatchObject({
    meals: 4, proteinMeals: 4, fullPlates: 1, differentFoods: 7, chains: 1, barcodes: 1, ownFoods: 1, loggedDays: 1,
  });
});

const workout = (date: string, kg = 0, name = 'Bench press') => ({
  id: `${date} ${name} ${kg}`, date, name: 'Gym', addedAt: at(date), exercises: [{ name, sets: [{ kg, reps: 5 }] }],
});

test('gym weeks run from Sunday to Saturday, and need two different days', () => {
  // 2026-03-08 is a Sunday.
  const weeks = [0, 7, 14, 21].flatMap((offset) => [addDays('2026-03-08', offset), addDays('2026-03-14', offset)]);
  expect(statsFrom(log({ workouts: weeks.map((date) => workout(date)) }))).toMatchObject({
    workoutDays: 8, gymWeeks: 4, hardWeeks: 0,
  });
  expect(statsFrom(log({ workouts: [workout('2026-03-14'), workout('2026-03-15')] })).gymWeeks).toBe(0);
  expect(statsFrom(log({ workouts: [workout('2026-03-10'), workout('2026-03-10', 5)] })).gymWeeks).toBe(0);
});

test('a new best beats an earlier day on the same exercise', () => {
  const bests = (...workouts: ReturnType<typeof workout>[]) => statsFrom(log({ workouts })).newBests;
  expect(bests(workout('2026-03-10', 60))).toBe(0);
  expect(bests(workout('2026-03-12', 65, 'bench press '), workout('2026-03-10', 60))).toBe(1);
  expect(bests(workout('2026-03-10', 60), workout('2026-03-12', 60))).toBe(0);
  expect(bests(workout('2026-03-10', 60), workout('2026-03-12', 90, 'Squat'))).toBe(0);
});
