import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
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
