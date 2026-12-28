import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { expect, test } from 'vitest';
import { logged, rice } from '../logic/testFood';
import { emptyLog, type Profile } from '../logic/types';
import { createDexieStorage } from './dexieStorage';

const profile: Profile = {
  sex: 'female',
  birthYear: 1990,
  heightCm: 165,
  weightKg: 61.5,
  activity: 'light',
  goalType: 'maintain',
  weeklyRateKg: 0.5,
  manualGoalKcal: null,
  createdOn: '2026-01-05',
};

test('the profile survives closing and reopening', async () => {
  expect(await createDexieStorage('test').loadProfile()).toBeNull();
  await createDexieStorage('test').saveProfile(profile);
  expect(await createDexieStorage('test').loadProfile()).toEqual(profile);
});

test('saving again replaces the profile', async () => {
  const storage = createDexieStorage('test-replace');
  await storage.saveProfile(profile);
  await storage.saveProfile({ ...profile, weightKg: 60 });
  expect((await storage.loadProfile())?.weightKg).toBe(60);
});

test('updating from the first version keeps the profile', async () => {
  const old = new Dexie('test-upgrade');
  old.version(1).stores({ profile: '' });
  await old.table('profile').put(profile, 'me');
  old.close();

  const storage = createDexieStorage('test-upgrade');
  expect(await storage.loadProfile()).toEqual(profile);
  expect(await storage.loadLog()).toEqual(emptyLog);
});

test('updating from the meal logging version keeps everything and hands out streaks already earned', async () => {
  const dates = ['2026-03-10', '2026-03-11', '2026-03-12'];
  const items = dates.flatMap((date) => [logged({ date, slot: 'lunch' }), logged({ date, slot: 'dinner' })]);
  const days = dates.map((date) => ({ date, goalKcal: 2200 }));
  const mine = { ...rice, id: 'mine', source: 'mine' as const };
  const old = new Dexie('test-upgrade-meals');
  old.version(2).stores({ profile: '', items: 'id', days: 'date', foods: 'id' });
  await old.table('profile').put(profile, 'me');
  await old.table('items').bulkPut(items);
  await old.table('days').bulkPut(days);
  await old.table('foods').put(mine);
  old.close();

  const storage = createDexieStorage('test-upgrade-meals');
  expect(await storage.loadProfile()).toEqual(profile);
  const log = await storage.loadLog();
  expect(log.items.sort((a, b) => a.addedAt - b.addedAt)).toEqual(items);
  expect(log.days).toEqual(days);
  expect(log.foods).toEqual([mine]);
  expect(log.bonuses).toEqual([{ date: '2026-03-12', days: 3, xp: 10 }]);
});

test('logged food, days, bonuses and saved foods survive reopening, and can be removed', async () => {
  const item = logged();
  const day = { date: item.date, goalKcal: 2200 };
  const mine = { ...rice, id: 'mine', source: 'mine' as const };
  const bonus = { date: item.date, days: 3, xp: 10 };
  const unlock = { id: 'first_bite', date: item.date };
  const storage = createDexieStorage('test-log');
  await storage.putItems([item], day, [bonus]);
  await storage.putFood(mine);
  await storage.putUnlocks([unlock]);
  await storage.putUnlocks([unlock]);
  expect(await createDexieStorage('test-log').loadLog()).toEqual({
    ...emptyLog,
    items: [item],
    days: [day],
    foods: [mine],
    bonuses: [bonus],
    unlocks: [unlock],
  });

  const changed = { ...day, goalKcal: 2000, finished: true };
  await storage.putDay(changed);
  await storage.deleteItem(item.id);
  await storage.deleteFood(mine.id);
  expect(await storage.loadLog()).toEqual({ ...emptyLog, days: [changed], bonuses: [bonus], unlocks: [unlock] });
});

test('workouts and weigh-ins survive reopening, one weigh-in a day', async () => {
  const workout = { id: 'w', date: '2026-03-10', name: 'Push', addedAt: 1, exercises: [{ name: 'Bench press', sets: [{ kg: 60, reps: 8 }] }] };
  const storage = createDexieStorage('test-gym');
  await storage.putWorkout(workout);
  await storage.putWeighIns([{ date: '2026-03-10', kg: 82 }]);
  await storage.putWeighIns([{ date: '2026-03-10', kg: 81.5 }]);
  expect(await createDexieStorage('test-gym').loadLog()).toEqual({
    ...emptyLog,
    workouts: [workout],
    weighIns: [{ date: '2026-03-10', kg: 81.5 }],
  });
  await storage.deleteWorkout('w');
  await storage.deleteWeighIn('2026-03-10');
  expect(await storage.loadLog()).toEqual(emptyLog);
});

test('restoring a copy replaces everything that was there', async () => {
  const storage = createDexieStorage('test-restore');
  await storage.saveProfile(profile);
  await storage.putWeighIns([{ date: '2026-03-10', kg: 82 }]);
  await storage.putFood({ ...rice, id: 'old', source: 'mine' });
  const item = logged();
  const log = { ...emptyLog, items: [item], days: [{ date: item.date, goalKcal: 2000 }] };
  await storage.replaceAll({ ...profile, weightKg: 70 }, log);
  expect(await createDexieStorage('test-restore').loadLog()).toEqual(log);
  expect((await storage.loadProfile())?.weightKg).toBe(70);
});

test('a restore that fails half way leaves everything as it was', async () => {
  const storage = createDexieStorage('test-restore-fail');
  await storage.saveProfile(profile);
  await storage.putWeighIns([{ date: '2026-03-10', kg: 82 }]);
  const broken = { ...emptyLog, weighIns: [{ kg: 1 } as never] };
  await expect(storage.replaceAll({ ...profile, weightKg: 70 }, broken)).rejects.toThrow();
  expect((await storage.loadLog()).weighIns).toEqual([{ date: '2026-03-10', kg: 82 }]);
  expect((await storage.loadProfile())?.weightKg).toBe(profile.weightKg);
});
