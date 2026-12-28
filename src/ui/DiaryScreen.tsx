import { Link, useNavigate } from 'react-router';
import { workoutDayXp } from '../config/rules';
import { addDays } from '../logic/dates';
import { dayResult } from '../logic/game';
import { mealXpFor, totalsFor } from '../logic/meals';
import { mealSlots } from '../logic/types';
import { CalorieBar } from './CalorieBar';
import { FoodRow } from './FoodRow';
import { bandLabels, formatDay, formatKcal, formatXp, slotLabels } from './labels';
import type { Log } from './useLog';

interface Props {
  log: Log;
  date: string;
  today: string;
}

export function DiaryScreen({ log, date, today }: Props) {
  const navigate = useNavigate();
  const items = log.items.filter((item) => item.date === date).sort((a, b) => a.addedAt - b.addedAt);
  const open = (day: string) => navigate(day === today ? '/diary' : `/diary/${day}`, { replace: true });

  const workouts = log.workouts.filter((workout) => workout.date === date).sort((a, b) => a.addedAt - b.addedAt);
  const weighIn = log.weighIns.find((entry) => entry.date === date);
  const result = dayResult(items, log.goalFor(date));

  return (
    <>
      <h1>Diary</h1>
      <div className="day-picker">
        <button type="button" aria-label="Day before" onClick={() => open(addDays(date, -1))}>
          ‹
        </button>
        <h2>{formatDay(date, today)}</h2>
        <button type="button" aria-label="Day after" disabled={date >= today} onClick={() => open(addDays(date, 1))}>
          ›
        </button>
      </div>
      <section className="panel goal" aria-label="Total for the day">
        <CalorieBar totals={totalsFor(items)} goalKcal={log.goalFor(date)} />
      </section>
      {log.isFinished(date) && items.length > 0 && (
        <section className="panel meal-title" aria-label="Day result">
          <h2>{bandLabels[result.band]}</h2>
          <span className="xp">{formatXp(result.xp)}</span>
        </section>
      )}
      {mealSlots.map((slot) => {
        const eaten = items.filter((item) => item.slot === slot);
        return (
          <section key={slot} className="panel meal" aria-label={slotLabels[slot]}>
            <div className="meal-title">
              <h2>{slotLabels[slot]}</h2>
              {eaten.length > 0 && (
                <span>
                  {formatKcal(totalsFor(eaten).kcal)} <span className="xp">+{mealXpFor(eaten)} XP</span>
                </span>
              )}
            </div>
            {eaten.length > 0 && (
              <ul className="food-list">
                {eaten.map((item) => (
                  <FoodRow
                    key={item.id}
                    food={item.food}
                    amount={item}
                    onPress={() => navigate(`/item/${item.id}`)}
                  />
                ))}
              </ul>
            )}
            <div className="meal-actions">
              <Link to={`/add/${date}/${slot}`} aria-label={`Add food to ${slotLabels[slot].toLowerCase()}`}>
                + Add food
              </Link>
              <Link to={`/copy/${date}/${slot}`} aria-label={`Copy a meal to ${slotLabels[slot].toLowerCase()}`}>
                Copy a meal
              </Link>
            </div>
          </section>
        );
      })}
      <section className="panel meal" aria-label="Workout">
        <div className="meal-title">
          <h2>Workout</h2>
          {workouts.length > 0 && <span className="xp">+{workoutDayXp} XP</span>}
        </div>
        {workouts.length > 0 && (
          <ul className="food-list">
            {workouts.map(({ id, name, exercises }) => (
              <li key={id}>
                <button type="button" className="food-row" onClick={() => navigate(`/workout/${date}/${id}`)}>
                  <span className="food-name">
                    <span>{name}</span>
                    <span className="hint">{exercises.map((exercise) => exercise.name).join(', ')}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="meal-actions">
          <Link to={`/workout/${date}/new`} aria-label="Add a workout">
            + Add a workout
          </Link>
        </div>
      </section>
      <section className="panel meal" aria-label="Weight">
        <div className="meal-title">
          <h2>Weight</h2>
          {weighIn && <span>{weighIn.kg} kg</span>}
        </div>
        <div className="meal-actions">
          <Link to={`/weight/${date}`} aria-label={weighIn ? 'Change your weight' : 'Add your weight'}>{weighIn ? 'Change it' : '+ Add your weight'}</Link>
        </div>
      </section>
      {!log.isFinished(date) && items.length > 0 && (
        <Link to={`/result/${date}`} className="button">
          {date === today ? 'Finish today' : 'See this day’s result'}
        </Link>
      )}
    </>
  );
}
