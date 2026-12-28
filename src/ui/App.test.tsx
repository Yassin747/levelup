import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, test, vi } from 'vitest';
import type { Storage } from '../data/storage';
import type { Profile } from '../logic/types';
import { App } from './App';

afterEach(cleanup);

const saved: Profile = {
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

function fakeStorage(profile: Profile | null) {
  return {
    loadProfile: vi.fn(async () => profile),
    saveProfile: vi.fn(async (_: Profile) => {}),
  } satisfies Storage;
}

const open = (storage: Storage, path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App storage={storage} />
    </MemoryRouter>,
  );

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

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
  expect(screen.getByText('2,770 kcal')).toBeTruthy();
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
