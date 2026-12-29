import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { colors } from '../config/theme';
import { fakeStorage, follow, heading, open, press, saved, type } from './testApp';

// Trophies have their own tests. Without them the XP here is easier to follow.
vi.mock('../config/trophies', () => ({ trophies: [], trophyXp: {} }));

afterEach(cleanup);

test.each(['Diary', 'Trophies', 'Me', 'Home'])('the %s tab opens its screen', async (name) => {
  open(fakeStorage(saved), name === 'Home' ? '/me' : '/');
  const link = await screen.findByRole('link', { name });
  fireEvent.click(link);
  await heading(name);
  expect(link.getAttribute('aria-current')).toBe('page');
});

test('an unknown address falls back to Home', async () => {
  open(fakeStorage(saved), '/nope');
  await heading('Home');
  expect(screen.getByText(/of 2,770 kcal/)).toBeTruthy();
});

test('the first visit asks for details, then opens the app with a goal', async () => {
  const storage = fakeStorage(null);
  open(storage, '/diary');
  await heading('Welcome to LevelUp');
  expect(screen.queryByRole('navigation')).toBeNull();

  press('Save and start');
  expect(storage.saveProfile).not.toHaveBeenCalled();
  expect(screen.getAllByText('Pick one.')).toHaveLength(3);

  fireEvent.click(screen.getByLabelText('Male'));
  type('Birth year', String(saved.birthYear));
  type('Height', '178');
  type('Weight', '82');
  fireEvent.click(screen.getByLabelText(/^Active/));
  fireEvent.click(screen.getByLabelText('Lose'));
  expect(screen.getByText('2,220 kcal')).toBeTruthy();

  press('Save and start');
  await screen.findByRole('navigation');
  expect(storage.saveProfile.mock.calls[0]![0]).toMatchObject({
    weightKg: 82,
    goalType: 'lose',
    weeklyRateKg: 0.5,
    manualGoalKcal: null,
  });
});

test('editing weight changes the goal, and cancel leaves it alone', async () => {
  const storage = fakeStorage(saved);
  open(storage, '/me');
  await heading('Me');
  press('Edit details');
  type('Weight', '92');
  press('Cancel');
  expect(screen.getByText('2,770 kcal')).toBeTruthy();

  press('Edit details');
  type('Weight', '92');
  press('Save changes');
  await heading('Me');
  expect(screen.getByText('2,930 kcal')).toBeTruthy();
  expect(storage.saveProfile.mock.calls[0]![0].createdOn).toBe(saved.createdOn);
});

test('a failed save says so and keeps what was typed', async () => {
  const storage = fakeStorage(saved);
  storage.saveProfile.mockRejectedValueOnce(new Error('full'));
  open(storage, '/me');
  await heading('Me');
  press('Edit details');
  type('Weight', '92');
  press('Save changes');
  expect((await screen.findByRole('alert')).textContent).toContain('weren’t saved');
  expect((screen.getByLabelText('Weight') as HTMLInputElement).value).toBe('92');
});

test('a failed load never looks like a first visit', async () => {
  const storage = fakeStorage(saved);
  storage.loadProfile.mockRejectedValueOnce(new Error('blocked'));
  open(storage);
  await screen.findByText(/Nothing was deleted/);
  press('Try again');
  await heading('Home');
});

test('the strip around the clock has the color of the top of the page', async () => {
  const meta = document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'theme-color' }));
  open(fakeStorage(saved));
  await heading('Home');
  expect(meta.content).toBe(colors.bar);
  follow('Look and unlocks');
  await heading('Your backyard');
  expect(meta.content).toBe(colors.background);
  press(/Back/);
  expect(meta.content).toBe(colors.bar);
  meta.remove();
});
