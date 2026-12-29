import { expect, test } from 'vitest';
import { existsSync } from 'node:fs';
import art from '../config/backyardArt.json';
import { hairNames, outfits, skinNames, styleNames, yardItems } from '../config/backyard';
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
const bodyAt = (weightKg: number, workouts = training(0)) => bodyOf({ ...body, weightKg }, workouts, TODAY);
const NEUTRAL = 3;

test('every item has a picture, and every trophy it needs exists', () => {
  for (const { id, needs } of yardItems) {
    expect(art.items).toHaveProperty(id);
    expect(existsSync(`public/art/item-${id}.png`)).toBe(true);
    if ('trophy' in needs) expect(trophies.map((trophy) => trophy.id)).toContain(needs.trophy);
  }
});

test('every picture the backyard can ask for exists', () => {
  const names = [
    'backyard', 'grass', 'item-deck-chair-lit',
    ...skinNames.map((_, skin) => `blink-${skin}`),
    ...Object.keys(art.shades).map((id) => `shade-${id}`),
    ...yardItems.map(({ id }) => `icon-${id}`),
    ...skinNames.map((_, skin) => `skin-${skin}`),
    ...outfits.flatMap((_, outfit) => [`outfit-${outfit}`, `icon-outfit-${outfit}`]),
    ...styleNames.flatMap((_, style) => hairNames.map((__, hair) => `hair-${style}-${hair}`)),
    ...['bronze', 'silver', 'gold', 'platinum'].flatMap((tier) => [`trophy-${tier}`, `trophy-${tier}-locked`]),
    'trophy-hidden', 'cabinet-top', 'cabinet-shelf', 'cabinet-base',
  ];
  expect(names.filter((name) => !existsSync(`public/art/${name}.png`))).toEqual([]);
});

test('regular training builds muscle step by step, and a long break loses it', () => {
  expect([0, 1, 3, 12].map((weeks) => bodyAt(75, training(weeks)) - NEUTRAL)).toEqual([0, 1, 2, 3]);
  expect([0, 28, 60, 150].map((ago) => bodyAt(75, training(12, ago)) - NEUTRAL)).toEqual([3, 2, 1, 0]);
});

test('two workouts on one day build no more than one', () => {
  const once = training(1);
  expect(bodyAt(75, [...once, ...once, ...once])).toBe(bodyAt(75, once));
});

test('weight for height moves the body to the heavy end, and training moves it back', () => {
  expect([55, 70, 85, 105, 120, 200].map((kg) => bodyAt(kg))).toEqual([3, 3, 2, 1, 0, 0]);
  expect(bodyAt(120, training(1))).toBe(1);
  expect(bodyAt(200, training(12))).toBe(NEUTRAL);
  // The extra weight here is muscle.
  expect(bodyAt(85, training(12))).toBe(6);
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
  const look = { skin: 2, hair: 1, style: 4, outfit: 4 };
  expect(lookOf({ sex: 'male', look }, 1)).toEqual({ ...look, outfit: 0 });
  expect(lookOf({ sex: 'male', look }, 50)).toEqual(look);
});

test('a look saved before there were hairstyles gets one', () => {
  const style = (long: boolean) => lookOf({ sex: 'male', look: { skin: 2, hair: 1, long, outfit: 0 } }, 1).style;
  expect([style(false), style(true)]).toEqual([1, 5]);
});

test('the next unlock is the closest level that brings something', () => {
  expect(nextUnlock(1)).toEqual({ name: 'Wildflowers', level: 2, item: 'flowers' });
  expect(nextUnlock(4)).toEqual({ name: 'Red vest', level: 5, outfit: 2 });
  expect(nextUnlock(8)).toMatchObject({ level: 10, item: 'dog' });
  expect(nextUnlock(12)).toBeNull();
});
