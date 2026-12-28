import { expect, test } from 'vitest';
import { addDays } from './dates';
import { bandKcal, dayResult, earnedBonuses, levelFor, streaksOf, unfinishedDays, xpFrom } from './game';
import { logged, rice } from './testFood';
import { emptyLog, type MealItem, type StreakBonus } from './types';

const START = '2026-03-10';
/** Two meals with these calories in total. */
const dayOf = (kcal: number, date = START): MealItem[] =>
  (['lunch', 'dinner'] as const).map((slot) =>
    logged({ date, slot, food: { ...rice, baseQty: 1, nutrients: { ...rice.nutrients, kcal: kcal / 2, proteinG: 0 } }, count: 1 }),
  );
const daysFrom = (start: string, count: number) =>
  Array.from({ length: count }, (_, index) => dayOf(1000, addDays(start, index))).flat();

test.each([
  [7999, 'under', 0],
  [8000, 'near', 32],
  [8999, 'near', 32],
  [9000, 'full', 40],
  [10500, 'full', 40],
  [10501, 'near', 32],
  [11500, 'near', 32],
  [11501, 'over', 0],
])('%i kcal of a 10,000 goal is %s', (kcal, band, xp) => {
  expect(dayResult(dayOf(kcal), 10000)).toEqual({ band, xp });
});

test('a day with one meal earns nothing, however well it fits', () => {
  const oneMeal = dayOf(2000).map((item) => ({ ...item, slot: 'lunch' as const }));
  expect(dayResult(oneMeal, 2000)).toEqual({ band: 'incomplete', xp: 0 });
});

test('the range shown matches the range that earns', () => {
  const { from, to } = bandKcal(2770).full;
  expect([from, to]).toEqual([2493, 2908]);
  expect(dayResult(dayOf(from), 2770).band).toBe('full');
  expect(dayResult(dayOf(from - 1), 2770).band).toBe('near');
  expect(dayResult(dayOf(to), 2770).band).toBe('full');
  expect(dayResult(dayOf(to + 1), 2770).band).toBe('near');
});

test.each([
  [0, 1, 0, 100],
  [99, 1, 99, 100],
  [100, 2, 0, 200],
  [299, 2, 199, 200],
  [300, 3, 0, 300],
  [1000, 5, 0, 500],
  [4500, 10, 0, 1000],
])('%i XP is level %i', (xp, level, into, needed) => {
  expect(levelFor(xp)).toEqual({ level, into, needed });
});

test('a streak holds until a full day passes without logging', () => {
  const items = daysFrom(START, 3);
  expect(streaksOf(items, '2026-03-12')).toEqual({ current: 3, best: 3 });
  expect(streaksOf(items, '2026-03-13')).toEqual({ current: 3, best: 3 });
  expect(streaksOf(items, '2026-03-14')).toEqual({ current: 0, best: 3 });
  expect(streaksOf([], START)).toEqual({ current: 0, best: 0 });
});

test('a day with one meal does not carry a streak', () => {
  const items = [...daysFrom(START, 2), logged({ date: '2026-03-12' }), ...daysFrom('2026-03-13', 1)];
  expect(streaksOf(items, '2026-03-13')).toEqual({ current: 1, best: 2 });
});

test('streaks run across the end of a month', () => {
  expect(streaksOf(daysFrom('2026-02-27', 4), '2026-03-02').current).toBe(4);
});

test('bonuses come at 3, 7, 14 and 30 days in a row', () => {
  expect(earnedBonuses(daysFrom(START, 2), [])).toEqual([]);
  expect(earnedBonuses(daysFrom(START, 30), [])).toEqual([
    { date: '2026-03-12', days: 3, xp: 10 },
    { date: '2026-03-16', days: 7, xp: 25 },
    { date: '2026-03-23', days: 14, xp: 50 },
    { date: '2026-04-08', days: 30, xp: 100 },
  ]);
});

test('a streak earns each bonus once, even when it grows backwards', () => {
  const had = earnedBonuses(daysFrom(START, 3), []);
  expect(earnedBonuses(daysFrom(START, 4), had)).toEqual([]);
  expect(earnedBonuses(daysFrom('2026-03-09', 4), had)).toEqual([]);
});

test('a new streak earns its bonuses again', () => {
  const had = earnedBonuses(daysFrom(START, 3), []);
  const items = [...daysFrom(START, 3), ...daysFrom('2026-03-20', 3)];
  expect(earnedBonuses(items, had)).toEqual([{ date: '2026-03-22', days: 3, xp: 10 }]);
});

test('XP counts meals, finished days and bonuses, but not unfinished days', () => {
  const items = dayOf(2000);
  const bonuses: StreakBonus[] = [{ date: START, days: 3, xp: 10 }];
  const day = { date: START, goalKcal: 2000 };
  expect(xpFrom({ ...emptyLog, items, days: [day], bonuses: [], unlocks: [] })).toBe(4);
  expect(xpFrom({ ...emptyLog, items, days: [{ ...day, finished: true }], bonuses, unlocks: [] })).toBe(4 + 40 + 10);
  expect(xpFrom({ ...emptyLog, items, days: [], bonuses: [], unlocks: [{ id: 'first_bite', date: START }] })).toBe(4 + 25);
  expect(xpFrom({ ...emptyLog, items: [], days: [{ ...day, finished: true }], bonuses: [], unlocks: [] })).toBe(0);
});

test('past days with food wait for their result, oldest first', () => {
  const items = [...daysFrom(START, 3), ...daysFrom('2026-03-08', 1)];
  const days = [{ date: START, goalKcal: 2000, finished: true }, { date: '2026-03-08', goalKcal: 2000 }];
  expect(unfinishedDays({ items, days }, '2026-03-12')).toEqual(['2026-03-08', '2026-03-11']);
});

test('a day with a workout earns 20 XP, however many workouts it has', () => {
  const workout = (date: string, id: string) => ({ id, date, name: 'Push', exercises: [], addedAt: 1 });
  const workouts = [workout(START, 'a'), workout(START, 'b'), workout('2026-03-11', 'c')];
  expect(xpFrom({ ...emptyLog, workouts })).toBe(40);
});
