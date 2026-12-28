import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { addDays, localDate } from '../logic/dates';
import { fakeStorage, follow, heading, open, press, saved, type } from './testApp';

vi.mock('../config/trophies', () => ({ trophies: [], trophyXp: {} }));
afterEach(cleanup);

const today = localDate(new Date());
const section = (name: string) => within(screen.getByRole('region', { name }));
const push = {
  id: 'w1', date: addDays(today, -3), name: 'Push', addedAt: 1,
  exercises: [{ name: 'Bench press', sets: [{ kg: 60, reps: 8 }, { kg: 60, reps: 6 }] }],
};

test('logging a workout with sets earns XP', async () => {
  const storage = fakeStorage(saved);
  open(storage, '/diary');
  await heading('Diary');
  follow('Add a workout');
  await heading('Workout');
  type('Name', 'Push');
  press('Add exercise');
  type('Exercise 1', 'Bench press');
  type('Exercise 1, set 1, kg', '60');
  type('Exercise 1, set 1, reps', '8');
  press('Add set to exercise 1');
  expect((screen.getByLabelText('Exercise 1, set 2, kg') as HTMLInputElement).value).toBe('60');
  press('Save workout');
  await heading('Diary');
  expect(section('Workout').getByText('+20 XP')).toBeTruthy();
  expect(section('Workout').getByText('Push')).toBeTruthy();
  expect(storage.putWorkout.mock.calls[0]![0]).toMatchObject({
    date: today,
    exercises: [{ name: 'Bench press', sets: [{ kg: 60, reps: 8 }, { kg: 60, reps: 8 }] }],
  });
  follow('Home');
  await heading('Home');
  expect(screen.getByText('20 of 100 XP')).toBeTruthy();
});

test('an earlier workout can be repeated, changed later and removed', async () => {
  const storage = fakeStorage(saved, { workouts: [push] });
  open(storage, `/workout/${today}/new`);
  await heading('Workout');
  press(/^Push/);
  press('Save workout');
  await heading('Diary');
  const copy = storage.putWorkout.mock.calls[0]![0];
  expect(copy).toMatchObject({ date: today, name: 'Push', exercises: push.exercises });
  expect(copy.id).not.toBe(push.id);
  press(/^Push/);
  await heading('Workout');
  press('Remove');
  await heading('Diary');
  expect(storage.deleteWorkout).toHaveBeenCalledWith(copy.id);
});

test('weighing in updates the weight and the goal, and starts from the first weight', async () => {
  const storage = fakeStorage(saved);
  open(storage, '/diary');
  await heading('Diary');
  follow('Add your weight');
  await heading('Weight');
  type('Weight', '92');
  press('Save');
  await screen.findByText(/of 2,930 kcal/);
  expect(section('Weight').getByText('92 kg')).toBeTruthy();
  expect(storage.putWeighIns.mock.calls[0]![0]).toEqual([{ date: saved.createdOn, kg: 82 }, { date: today, kg: 92 }]);
  follow('Me');
  await heading('Me');
  press('Progress');
  expect(section('Weight').getByText(/10 kg more than/)).toBeTruthy();
});

test('filling in an older weight leaves the current one alone', async () => {
  const storage = fakeStorage(saved, { weighIns: [{ date: today, kg: 82 }] });
  open(storage, `/weight/${addDays(today, -2)}`);
  await heading('Weight');
  type('Weight', '500');
  press('Save');
  expect(screen.getByText(/from 35 to 300/)).toBeTruthy();
  type('Weight', '85');
  press('Save');
  await heading('Diary');
  expect(storage.saveProfile).not.toHaveBeenCalled();
});

test('changing the weight in your details counts as weighing in', async () => {
  const storage = fakeStorage(saved, { weighIns: [{ date: addDays(today, -9), kg: 82 }] });
  open(storage, '/me');
  await heading('Me');
  press('Edit details');
  type('Weight', '81');
  press('Save changes');
  await heading('Me');
  expect(storage.putWeighIns.mock.calls[0]![0]).toEqual([{ date: today, kg: 81 }]);
});
