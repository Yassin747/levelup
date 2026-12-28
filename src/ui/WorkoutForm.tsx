import { type FormEvent, useId, useState } from 'react';
import { draftFromWorkout, emptySet, emptyWorkoutDraft, type ExerciseDraft, readWorkoutDraft, type WorkoutContent } from '../logic/workoutForm';
import type { Workout } from '../logic/types';
import { formatDay } from './labels';
import { SaveError } from './SaveError';
import { TextField } from './TextField';
import { useSave } from './useSave';

interface Props {
  workout: Workout | null;
  /** Every workout so far, to repeat one and to suggest exercise names. */
  earlier: readonly Workout[];
  today: string;
  onSave: (content: WorkoutContent) => Promise<void>;
  onRemove?: () => Promise<void>;
}

const MOST_REPEATS = 5;

/** The latest workout of each name, newest first. */
function repeats(earlier: readonly Workout[]): Workout[] {
  const newest = [...earlier].sort((a, b) => b.date.localeCompare(a.date) || b.addedAt - a.addedAt);
  return newest.filter((entry, index) => newest.findIndex(({ name }) => name === entry.name) === index).slice(0, MOST_REPEATS);
}

export function WorkoutForm({ workout, earlier, today, onSave, onRemove }: Props) {
  const listId = useId();
  const [draft, setDraft] = useState(workout ? draftFromWorkout(workout) : emptyWorkoutDraft);
  const [showError, setShowError] = useState(false);
  const { save, failed } = useSave();
  const read = readWorkoutDraft(draft);
  const untouched = !workout && !draft.name && draft.exercises.length === 0;
  const suggestions = untouched ? repeats(earlier) : [];
  const names = [...new Set(earlier.flatMap(({ exercises }) => exercises.map(({ name }) => name)))].sort();

  const change = (index: number, next: ExerciseDraft) =>
    setDraft({ ...draft, exercises: draft.exercises.map((exercise, at) => (at === index ? next : exercise)) });

  function submit(event: FormEvent) {
    event.preventDefault();
    const { workout: content } = read;
    if (!content) setShowError(true);
    else void save(() => onSave(content));
  }

  return (
    <form className="profile-form" onSubmit={submit} noValidate>
      <TextField label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
      {suggestions.length > 0 && (
        <section>
          <h2 className="list-title">Repeat one</h2>
          <ul className="panel food-list">
            {suggestions.map((entry) => (
              <li key={entry.id}>
                <button type="button" className="food-row" onClick={() => setDraft(draftFromWorkout(entry))}>
                  <span className="food-name">
                    <span>{entry.name}</span>
                    <span className="hint">{entry.exercises.map(({ name }) => name).join(', ')}</span>
                  </span>
                  <span className="food-kcal hint">{formatDay(entry.date, today)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {draft.exercises.map((exercise, index) => {
        const label = `Exercise ${index + 1}`;
        return (
          <section key={index} className="panel exercise" aria-label={`${label} sets`}>
            <div className="number-input">
              <input
                type="text"
                aria-label={label}
                placeholder="Exercise, such as bench press"
                list={listId}
                autoComplete="off"
                dir="auto"
                value={exercise.name}
                onChange={(event) => change(index, { ...exercise, name: event.target.value })}
              />
            </div>
            {exercise.sets.map((set, at) => (
              <div key={at} className="set-row">
                <span>{at + 1}</span>
                {(['kg', 'reps'] as const).map((field) => (
                  <div key={field} className="number-input">
                    <input
                      type="text"
                      inputMode={field === 'kg' ? 'decimal' : 'numeric'}
                      autoComplete="off"
                      aria-label={`${label}, set ${at + 1}, ${field}`}
                      value={set[field]}
                      onChange={(event) =>
                        change(index, {
                          ...exercise,
                          sets: exercise.sets.map((other, n) => (n === at ? { ...other, [field]: event.target.value } : other)),
                        })
                      }
                    />
                    <span>{field}</span>
                  </div>
                ))}
              </div>
            ))}
            <div className="meal-actions">
              <button
                type="button"
                aria-label={`Add set to exercise ${index + 1}`}
                onClick={() => change(index, { ...exercise, sets: [...exercise.sets, exercise.sets.at(-1) ?? emptySet] })}
              >
                + Add set
              </button>
              <button
                type="button"
                aria-label={`Remove exercise ${index + 1}`}
                onClick={() => setDraft({ ...draft, exercises: draft.exercises.filter((_, at) => at !== index) })}
              >
                Remove
              </button>
            </div>
          </section>
        );
      })}
      <datalist id={listId}>
        {names.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <button
        type="button"
        className="button quiet"
        onClick={() => setDraft({ ...draft, exercises: [...draft.exercises, { name: '', sets: [emptySet] }] })}
      >
        Add exercise
      </button>
      <p className="hint">Exercises are optional. Leave kg empty when you use your own body weight.</p>
      {showError && read.error && (
        <p className="error" role="alert">
          {read.error}
        </p>
      )}
      {failed && <SaveError />}
      <button type="submit" className="button">
        Save workout
      </button>
      {onRemove && (
        <button type="button" className="button quiet" onClick={() => void save(onRemove)}>
          Remove
        </button>
      )}
    </form>
  );
}
