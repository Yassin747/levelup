import { expect, test } from 'vitest';
import { draftFromWorkout, emptyWorkoutDraft, readWorkoutDraft } from './workoutForm';

const draft = (kg: string, reps: string, name = 'Bench press') => ({
  name: 'Push',
  exercises: [{ name, sets: [{ kg, reps }] }],
});

test('a workout can be just a name', () => {
  expect(readWorkoutDraft({ ...emptyWorkoutDraft, name: ' Football ' }).workout).toEqual({ name: 'Football', exercises: [] });
  expect(readWorkoutDraft(emptyWorkoutDraft).error).toBe('Give the workout a name.');
});

test('sets take decimals and Arabic digits, and no weight means your own body', () => {
  expect(readWorkoutDraft(draft('٦٢,٥', '٨')).workout?.exercises).toEqual([{ name: 'Bench press', sets: [{ kg: 62.5, reps: 8 }] }]);
  expect(readWorkoutDraft(draft('', '12')).workout?.exercises[0]!.sets).toEqual([{ kg: 0, reps: 12 }]);
});

test('empty rows are left out, and half filled ones are caught', () => {
  expect(readWorkoutDraft(draft('', '', '')).workout?.exercises).toEqual([]);
  expect(readWorkoutDraft(draft('', '')).workout?.exercises).toEqual([{ name: 'Bench press', sets: [] }]);
  expect(readWorkoutDraft(draft('60', '')).error).toContain('Bench press');
  expect(readWorkoutDraft(draft('60', '8.5')).error).toContain('Bench press');
  expect(readWorkoutDraft(draft('9999', '8')).error).toContain('Bench press');
  expect(readWorkoutDraft(draft('60', '8', ' ')).error).toBe('Give every exercise a name.');
});

test('an old workout can be opened again unchanged', () => {
  const { workout } = readWorkoutDraft(draft('60', '8'));
  expect(readWorkoutDraft(draftFromWorkout(workout!)).workout).toEqual(workout);
});
