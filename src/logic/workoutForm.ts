import { workoutLimits } from '../config/rules';
import { parseNumber } from './profileForm';
import type { Exercise, Workout } from './types';

export interface SetDraft {
  kg: string;
  reps: string;
}
export interface ExerciseDraft {
  name: string;
  sets: SetDraft[];
}
export interface WorkoutDraft {
  name: string;
  exercises: ExerciseDraft[];
}

export type WorkoutContent = Pick<Workout, 'name' | 'exercises'>;

export const emptyWorkoutDraft: WorkoutDraft = { name: '', exercises: [] };
export const emptySet: SetDraft = { kg: '', reps: '' };

export const draftFromWorkout = ({ name, exercises }: WorkoutContent): WorkoutDraft => ({
  name,
  exercises: exercises.map((exercise) => ({
    name: exercise.name,
    sets: exercise.sets.map(({ kg, reps }) => ({ kg: kg === 0 ? '' : String(kg), reps: String(reps) })),
  })),
});

/** Null when the set can't be right. An empty weight means body weight. */
function readSet({ kg, reps }: SetDraft): Exercise['sets'][number] | null {
  const weight = kg.trim() ? parseNumber(kg) : 0;
  const count = parseNumber(reps);
  if (weight === null || weight > workoutLimits.kg) return null;
  if (count === null || !Number.isInteger(count) || count < 1 || count > workoutLimits.reps) return null;
  return { kg: weight, reps: count };
}

export function readWorkoutDraft(draft: WorkoutDraft): { workout: WorkoutContent | null; error: string | null } {
  const fail = (error: string) => ({ workout: null, error });
  const name = draft.name.trim();
  if (!name) return fail('Give the workout a name.');

  const exercises: Exercise[] = [];
  for (const exercise of draft.exercises) {
    const exerciseName = exercise.name.trim();
    const typed = exercise.sets.filter(({ kg, reps }) => kg.trim() || reps.trim());
    if (!exerciseName && typed.length === 0) continue;
    if (!exerciseName) return fail('Give every exercise a name.');
    const sets = typed.map(readSet);
    if (sets.includes(null)) {
      return fail(`Check the sets of ${exerciseName}. Each needs whole reps, and a weight up to ${workoutLimits.kg} kg or none.`);
    }
    exercises.push({ name: exerciseName, sets: sets.filter((set) => set !== null) });
  }
  return { workout: { name, exercises }, error: null };
}
