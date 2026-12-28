import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { addDays, localDate } from '../logic/dates';
import { fakeStorage, follow, heading, open, press, saved, type } from './testApp';

afterEach(cleanup);
vi.mock('../config/trophies', () => ({
  trophies: [{ id: 'first_rep', tier: 'bronze', name: 'First Rep', text: 'Log a workout.', stat: 'workoutDays', target: 1 }],
  trophyXp: { bronze: 25 },
}));

const today = localDate(new Date());
const workouts = [2, 4].map((ago) => ({ id: `${ago}`, date: addDays(today, -ago), name: 'Gym', exercises: [], addedAt: 1 }));

test('a trophy puts its item in the backyard', async () => {
  open(fakeStorage(saved, { workouts }));
  await screen.findByText('Adds to your backyard: Dumbbells');
  press('Nice!');
  expect(screen.getByRole('img', { name: 'You in your backyard, with dumbbells.' })).toBeTruthy();
});

test('the look can be changed, survives editing details, and locked outfits stay locked', async () => {
  const storage = fakeStorage(saved);
  open(storage);
  await heading('Home');
  follow('Look and unlocks');
  await heading('Your backyard');
  fireEvent.click(screen.getByLabelText('Long'));
  await vi.waitFor(() => expect(storage.saveProfile.mock.calls[0]![0].look).toMatchObject({ long: true, outfit: 0 }));
  expect((screen.getByLabelText(/Green kit/) as HTMLInputElement).disabled).toBe(true);
  expect(screen.getByText('Wildflowers').closest('li')!.textContent).toContain('Reach level 2');

  press(/Back/);
  follow('Me');
  press('Edit details');
  type('Weight', '81');
  press('Save changes');
  await heading('Me');
  expect(storage.saveProfile.mock.calls.at(-1)![0]).toMatchObject({ weightKg: 81, look: { long: true } });
});
