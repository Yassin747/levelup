import { expect, test } from 'vitest';
import { makeBackup, readBackup } from './backup';
import { logged } from './testFood';
import { emptyLog, type FoodLog, type Profile } from './types';

const profile: Profile = {
  sex: 'female', birthYear: 1990, heightCm: 165, weightKg: 61.5, activity: 'light', goalType: 'maintain',
  weeklyRateKg: 0.5, manualGoalKcal: null, createdOn: '2026-01-05', look: { skin: 1, hair: 2, long: true, outfit: 0 },
};
const log: FoodLog = {
  items: [logged()],
  days: [{ date: '2026-03-10', goalKcal: 2000, finished: true }],
  foods: [logged().food],
  bonuses: [{ date: '2026-03-10', days: 3, xp: 10 }],
  unlocks: [{ id: 'first_bite', date: '2026-03-10' }],
  workouts: [{ id: 'w', date: '2026-03-10', name: 'Push', addedAt: 1, exercises: [{ name: 'Bench', sets: [{ kg: 60, reps: 8 }] }] }],
  weighIns: [{ date: '2026-03-10', kg: 61 }],
};
const text = makeBackup(profile, log, '2026-03-11');
const changed = (change: (copy: any) => void) => {
  const copy = JSON.parse(text);
  change(copy);
  return readBackup(JSON.stringify(copy));
};

test('a copy brings back everything', () => {
  expect(readBackup(text)).toEqual({ savedOn: '2026-03-11', profile, log });
});

test('a list that did not exist yet when the copy was made is empty', () => {
  expect(changed((copy) => delete copy.log.workouts)?.log).toEqual({ ...log, workouts: emptyLog.workouts });
});

test.each<[string, (copy: any) => void]>([
  ['another app', (copy) => (copy.app = 'other')],
  ['a newer version', (copy) => (copy.version = 99)],
  ['no profile', (copy) => delete copy.profile],
  ['a broken profile', (copy) => (copy.profile.weightKg = 'heavy')],
  ['an unknown activity', (copy) => (copy.profile.activity = 'napping')],
  ['a broken look', (copy) => (copy.profile.look.skin = 40)],
  ['a list that is not a list', (copy) => (copy.log.items = {})],
  ['a food without calories', (copy) => delete copy.log.items[0].food.nutrients.kcal],
  ['a date that does not exist', (copy) => (copy.log.days[0].date = '2026-02-30')],
  ['a broken set', (copy) => (copy.log.workouts[0].exercises[0].sets[0].reps = null)],
])('a file with %s is refused', (_, change) => {
  expect(changed(change)).toBeNull();
});

test('text that is no file of ours is refused', () => {
  expect(['', 'hello', '[]', 'null', '{}'].map(readBackup)).toEqual([null, null, null, null, null]);
});
