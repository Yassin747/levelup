import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import type { ProductSource } from '../data/openFoodFacts';
import type { Storage } from '../data/storage';
import { emptyLog } from '../logic/types';
import type { Day, Food, FoodLog, MealItem, Profile, StreakBonus, Unlock, WeighIn, Workout } from '../logic/types';
import { App } from './App';

/** Helpers for tests that use the whole app. */
export const saved: Profile = {
  sex: 'male',
  birthYear: new Date().getFullYear() - 30,
  heightCm: 178,
  weightKg: 82,
  activity: 'moderate',
  goalType: 'maintain',
  weeklyRateKg: 0.5,
  manualGoalKcal: null,
  createdOn: '2026-01-05',
};

export function fakeStorage(profile: Profile | null, log: Partial<FoodLog> = {}) {
  return {
    loadProfile: vi.fn(async () => profile),
    saveProfile: vi.fn(async (_: Profile) => {}),
    loadLog: vi.fn(async (): Promise<FoodLog> => ({ ...emptyLog, ...log })),
    putItems: vi.fn(async (_items: readonly MealItem[], _day: Day, _bonuses: readonly StreakBonus[]) => {}),
    deleteItem: vi.fn(async (_: string) => {}),
    putDay: vi.fn(async (_: Day) => {}),
    putFood: vi.fn(async (_: Food) => {}),
    putUnlocks: vi.fn(async (_: readonly Unlock[]) => {}),
    putWorkout: vi.fn(async (_: Workout) => {}),
    deleteWorkout: vi.fn(async (_: string) => {}),
    putWeighIns: vi.fn(async (_: readonly WeighIn[]) => {}),
    deleteWeighIn: vi.fn(async (_: string) => {}),
    replaceAll: vi.fn(async (_profile: Profile, _log: FoodLog) => {}),
    deleteFood: vi.fn(async (_: string) => {}),
  } satisfies Storage;
}

export const noProducts: ProductSource = {
  find: () => Promise.reject(new Error('offline')),
  search: () => Promise.reject(new Error('offline')),
};

export const open = (storage: Storage, path = '/', products = noProducts) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App storage={storage} products={products} />
    </MemoryRouter>,
  );

export const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
export const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
export const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
export const follow = (name: string | RegExp) => fireEvent.click(screen.getByRole('link', { name }));
