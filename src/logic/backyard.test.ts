import { expect, test } from 'vitest';
import { existsSync } from 'node:fs';
import art from '../config/backyardArt.json';
import { yardItems } from '../config/backyard';
import { trophies } from '../config/trophies';
import { bodyOf, hasUnlock, itemForTrophy, lookOf, namesForLevels, nextUnlock } from './backyard';
import { addDays } from './dates';

const TODAY = '2026-06-01';
const body = { weightKg: 75, heightCm: 180 };
/** Three workouts a week, ending this many days ago. */
const training = (weeks: number, endedDaysAgo = 0) =>
  Array.from({ length: weeks }, (_, week) => [0, 2, 4].map((day) => endedDaysAgo + week * 7 + day))
    .flat()
    .map((ago) => ({ id: String(ago), date: addDays(TODAY, -ago), name: 'Gym', exercises: [], addedAt: 0 }));
const muscle = (workouts: ReturnType<typeof training>) => bodyOf(body, workouts, TODAY).muscle;

test('every item has a picture, and every trophy it needs exists', () => {
  for (const { id, needs } of yardItems) {
    expect(art.items).toHaveProperty(id);
    expect(existsSync(`public/art/item-${id}.png`)).toBe(true);
    if ('trophy' in needs) expect(trophies.map((trophy) => trophy.id)).toContain(needs.trophy);
  }
});

test('regular training builds muscle step by step, and a long break loses it', () => {
  expect([0, 1, 2, 4, 12].map((weeks) => muscle(training(weeks)))).toEqual([0, 1, 2, 3, 4]);
  expect([0, 28, 60, 150].map((ago) => muscle(training(12, ago)))).toEqual([4, 3, 1, 0]);
});

test('two workouts on one day build no more than one', () => {
  const once = training(1);
  expect(muscle([...once, ...once, ...once])).toBe(muscle(once));
});

test('build follows weight for height, and muscle is not mistaken for it', () => {
  const build = (weightKg: number, workouts = training(0)) => bodyOf({ ...body, weightKg }, workouts, TODAY).build;
  expect([70, 85, 105].map((kg) => build(kg))).toEqual([0, 1, 2]);
  expect(build(85, training(12))).toBe(0);
});

test('items open with their level, their trophy, or any platinum', () => {
  const unlocks = [{ id: 'gym_month', date: TODAY }];
  expect(hasUnlock({ level: 3 }, 2, [])).toBe(false);
  expect(hasUnlock({ level: 3 }, 3, [])).toBe(true);
  expect(hasUnlock({ trophy: 'gym_month' }, 9, [])).toBe(false);
  expect(hasUnlock({ trophy: 'gym_month' }, 1, unlocks)).toBe(true);
  expect(hasUnlock({ tier: 'platinum' }, 1, unlocks)).toBe(false);
  expect(hasUnlock({ tier: 'platinum' }, 1, [{ id: 'unbroken', date: TODAY }])).toBe(true);
  expect(itemForTrophy('gym_month')?.name).toBe('Bench press');
  expect(namesForLevels(2, 3)).toEqual(['Flower bed', 'Green kit']);
  expect(namesForLevels(1, 4)).toEqual(['Wildflowers', 'Deck chair', 'Flower bed', 'Green kit']);
});

test('an outfit that is still locked is not worn', () => {
  const look = { skin: 2, hair: 1, long: true, outfit: 4 };
  expect(lookOf({ sex: 'male', look }, 1)).toEqual({ ...look, outfit: 0 });
  expect(lookOf({ sex: 'male', look }, 50)).toEqual(look);
  expect(lookOf({ sex: 'female' }, 1).long).toBe(true);
});

test('the next unlock is the closest level that brings something', () => {
  expect(nextUnlock(1)).toEqual({ name: 'Wildflowers', level: 2, item: 'flowers' });
  expect(nextUnlock(4)).toEqual({ name: 'Red vest', level: 5, outfit: 2 });
  expect(nextUnlock(8)).toMatchObject({ level: 10, item: 'dog' });
  expect(nextUnlock(12)).toBeNull();
});
