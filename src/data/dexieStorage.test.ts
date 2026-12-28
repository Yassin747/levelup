import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { expect, test } from 'vitest';
import { logged, rice } from '../logic/testFood';
import type { Profile } from '../logic/types';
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
  expect(await storage.loadLog()).toEqual({ items: [], days: [], foods: [] });
});

test('logged food, days and saved foods survive reopening, and can be removed', async () => {
  const item = logged();
  const day = { date: item.date, goalKcal: 2200 };
  const mine = { ...rice, id: 'mine', source: 'mine' as const };
  const storage = createDexieStorage('test-log');
  await storage.putItems([item], day);
  await storage.putFood(mine);
  expect(await createDexieStorage('test-log').loadLog()).toEqual({ items: [item], days: [day], foods: [mine] });

  await storage.putDay({ ...day, goalKcal: 2000 });
  await storage.deleteItem(item.id);
  await storage.deleteFood(mine.id);
  expect(await storage.loadLog()).toEqual({ items: [], days: [{ ...day, goalKcal: 2000 }], foods: [] });
});
