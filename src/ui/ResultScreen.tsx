import { Link } from 'react-router';
import { dayBands, mealsForLoggedDay, workoutDayXp } from '../config/rules';
import { type Band, dayResult, levelFor } from '../logic/game';
import { mealsXp, totalsFor } from '../logic/meals';
import { CalorieBar } from './CalorieBar';
import { bandLabels, formatDay, formatRange, formatXp } from './labels';
import { SaveError } from './SaveError';
import type { Log } from './useLog';
import { useSave } from './useSave';

interface Props {
  log: Log;
  date: string;
  today: string;
  diaryPath: string;
  onDone: () => void;
}

function explain(band: Band, goalKcal: number): string {
  if (band === 'incomplete') return `A day counts once it has at least ${mealsForLoggedDay} different meals.`;
  if (band === 'full') return 'You landed right in your range.';
  const range = `Your range was ${formatRange(goalKcal)}`;
  return band === 'near'
    ? `${range}. A near miss still earns most of the XP.`
    : `${range}. Landing there earns ${dayBands.full.xp} XP.`;
}

/** How a day went. Its XP counts once the player collects it. */
export function ResultScreen({ log, date, today, diaryPath, onDone }: Props) {
  const { save, failed } = useSave();
  const items = log.items.filter((item) => item.date === date);
  const goalKcal = log.goalFor(date);
  const { band, xp } = dayResult(items, goalKcal);
  const finished = log.isFinished(date);
  const bonuses = log.bonuses.filter((bonus) => bonus.date === date);
  const nextLevel = levelFor(log.xp + xp).level;
  const levelsUp = !finished && nextLevel > levelFor(log.xp).level;

  return (
    <div className="result">
      <p className="result-day">{formatDay(date, today)}</p>
      <h1>{bandLabels[band]}</h1>
      <section className="panel goal" aria-label="Calories">
        <CalorieBar totals={totalsFor(items)} goalKcal={goalKcal} />
        <p>{explain(band, goalKcal)}</p>
      </section>
      <dl className="panel details" aria-label="XP for the day">
        <div>
          <dt>Day result</dt>
          <dd className="xp">{formatXp(xp)}</dd>
        </div>
        <div>
          <dt>Meals, already added</dt>
          <dd>+{mealsXp(items)} XP</dd>
        </div>
        {log.workouts.some((workout) => workout.date === date) && (
          <div>
            <dt>Workout, already added</dt>
            <dd>+{workoutDayXp} XP</dd>
          </div>
        )}
        {bonuses.map((bonus) => (
          <div key={bonus.days}>
            <dt>{bonus.days} days in a row, already added</dt>
            <dd>+{bonus.xp} XP</dd>
          </div>
        ))}
      </dl>
      {levelsUp && <p className="level-up">This takes you to level {nextLevel}.</p>}
      {failed && <SaveError />}
      <button
        type="button"
        className="button"
        onClick={() =>
          void save(async () => {
            if (!finished) await log.finishDay(date);
            onDone();
          })
        }
      >
        {xp > 0 && !finished ? `Collect ${xp} XP` : 'Continue'}
      </button>
      <Link to={diaryPath} replace className="button quiet">
        {date === today ? 'Keep logging today' : 'Add something I forgot'}
      </Link>
      {date === today && <p className="hint">If you log more today, the result updates by itself.</p>}
    </div>
  );
}
