import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { addDays, localDate } from '../logic/dates';
import { logged, rice } from '../logic/testFood';
import type { MealItem } from '../logic/types';
import { fakeStorage, follow, heading, open, press, saved, type } from './testApp';

// Trophies have their own tests. Without them the XP here is easier to follow.
vi.mock('../config/trophies', () => ({ trophies: [], trophyXp: {} }));

afterEach(cleanup);

const today = localDate(new Date());
const yesterday = addDays(today, -1);
const dayOf = (kcal: number, date: string): MealItem[] =>
  (['lunch', 'dinner'] as const).map((slot) =>
    logged({ date, slot, food: { ...rice, name: `My ${slot}`, nutrients: { ...rice.nutrients, kcal: kcal / 2 } } }),
  );
const goal = (date: string, finished?: boolean) => ({ date, goalKcal: 2000, ...(finished && { finished }) });
const levelText = () => screen.getByRole('region', { name: 'Your level' }).textContent;

test('opening the app the next day shows the result, and collecting it fills the level bar', async () => {
  const storage = fakeStorage(saved, { items: dayOf(2000, yesterday), days: [goal(yesterday)] });
  open(storage);
  await heading('On target!');
  expect(screen.getByText('Yesterday')).toBeTruthy();
  expect(screen.queryByRole('navigation')).toBeNull();
  press('Collect 40 XP');
  await heading('Home');
  expect(storage.putDay.mock.calls).toEqual([[goal(yesterday, true)]]);
  expect(levelText()).toContain('44 of 100 XP');
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('+40 XP'));
});

test('several days wait in line, oldest first', async () => {
  const before = addDays(today, -2);
  const items = [...dayOf(1700, yesterday), ...dayOf(3000, before)];
  open(fakeStorage(saved, { items, days: [goal(yesterday), goal(before)] }));
  await heading('Over your range');
  press('Continue');
  await heading('So close!');
  press('Collect 32 XP');
  await heading('Home');
});

test('a day with one meal says why it earned nothing', async () => {
  open(fakeStorage(saved, { items: [logged({ date: yesterday })], days: [goal(yesterday)] }));
  await heading('Not enough logged');
  expect(screen.getByText(/at least 2 different meals/)).toBeTruthy();
});

test('forgotten food can be added before the result is collected', async () => {
  const storage = fakeStorage(saved, { items: dayOf(1000, yesterday), days: [goal(yesterday)] });
  open(storage);
  await heading('Under your range');
  expect(screen.getByText('0 XP')).toBeTruthy();
  expect(screen.getByText(/Your range was 1,800 to 2,100 kcal/)).toBeTruthy();
  follow('Add something I forgot');
  await heading('Diary');
  follow('Add food to breakfast');
  press('Quick add');
  type('Name', 'Pancakes');
  type('Calories', '900');
  press('Add to meal');
  await heading('Diary');
  follow('Home');
  await heading('On target!');
  expect(storage.putDay).not.toHaveBeenCalled();
});

test('a failed save keeps the result waiting', async () => {
  const storage = fakeStorage(saved, { items: dayOf(2000, yesterday), days: [goal(yesterday)] });
  storage.putDay.mockRejectedValueOnce(new Error('full'));
  open(storage);
  await heading('On target!');
  press('Collect 40 XP');
  await screen.findByRole('alert');
  press('Collect 40 XP');
  await heading('Home');
});

test('today can be finished early, and later changes update its result', async () => {
  const items = dayOf(2000, today);
  const storage = fakeStorage(saved, { items, days: [goal(today)] });
  open(storage, '/diary');
  await heading('Diary');
  follow('Finish today');
  await heading('On target!');
  press('Collect 40 XP');
  await heading('Home');
  expect(levelText()).toContain('44 of 100 XP');

  follow('Diary');
  await heading('Diary');
  expect(screen.queryByRole('link', { name: 'Finish today' })).toBeNull();
  const result = () => within(screen.getByRole('region', { name: 'Day result' }));
  expect(result().getByText('+40 XP')).toBeTruthy();

  follow('Add food to snacks');
  press('Quick add');
  type('Name', 'Cake');
  type('Calories', '900');
  press('Add to meal');
  await heading('Diary');
  expect(result().getByText('Over your range')).toBeTruthy();
  expect(storage.putItems.mock.calls[0]![1]).toEqual(goal(today, true));
  follow('Home');
  expect(levelText()).toContain('6 of 100 XP');
});

test('today can’t be finished before anything is logged', async () => {
  open(fakeStorage(saved), `/result/${today}`);
  await heading('Diary');
  expect(screen.queryByRole('link', { name: 'Finish today' })).toBeNull();
});

test('reaching a new level is announced before and after', async () => {
  const past = Array.from({ length: 2 }, (_, index) => addDays(today, -3 - index));
  const items = [...past, yesterday].flatMap((date) => dayOf(2000, date));
  open(fakeStorage(saved, { items, days: [...past.map((date) => goal(date, true)), goal(yesterday)] }));
  await heading('On target!');
  expect(screen.getByText('This takes you to level 2.')).toBeTruthy();
  press('Collect 40 XP');
  await heading('Home');
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Level 2!+40 XPNew: Wildflowers'));
  expect(levelText()).toContain('32 of 200 XP');
});

test('the second meal on the third day earns the streak bonus, for good', async () => {
  const before = [addDays(today, -2), yesterday];
  const items = [...before.flatMap((date) => dayOf(2000, date)), logged({ date: today, slot: 'lunch' })];
  const storage = fakeStorage(saved, { items, days: [...before.map((date) => goal(date, true)), goal(today)] });
  open(storage);
  await heading('Home');
  expect(screen.getByText('2 days in a row')).toBeTruthy();
  follow('Log a meal');
  follow('Add food to dinner');
  press('Quick add');
  type('Name', 'Soup');
  type('Calories', '300');
  press('Add to meal');
  await heading('Diary');
  expect(storage.putItems.mock.calls[0]![2]).toEqual([{ date: today, days: 3, xp: 10 }]);
  await waitFor(() => expect(screen.getByRole('status').textContent).toContain('+12 XP'));
  follow('Home');
  expect(screen.getByText('3 days in a row')).toBeTruthy();
  expect(levelText()).toContain('2 of 200 XP');
  follow('Diary');
  press(/^Soup/);
  press('Remove');
  await heading('Diary');
  follow('Home');
  expect(levelText()).toContain('0 of 200 XP');
});
