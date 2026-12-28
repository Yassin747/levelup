import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { workoutDayXp } from '../config/rules';
import { addDays } from '../logic/dates';
import { dayResult } from '../logic/game';
import { mealXpFor, totalsFor } from '../logic/meals';
import { mealSlots } from '../logic/types';
import { CalorieBar } from './CalorieBar';
import { FoodRow } from './FoodRow';
import { bandLabels, formatDay, formatKcal, formatRange, formatXp, slotLabels } from './labels';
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
  const goalKcal = log.goalFor(date);
  const result = dayResult(items, goalKcal);

  return (
    <>
      <h1 className="unseen">Diary</h1>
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
        <CalorieBar totals={totalsFor(items)} goalKcal={goalKcal} />
        <p className="hint">On target at {formatRange(goalKcal)}</p>
      </section>
      {log.isFinished(date) && items.length > 0 && (
        <section className="panel meal-title" aria-label="Day result">
          <h2>{bandLabels[result.band]}</h2>
          <span className="xp">{formatXp(result.xp)}</span>
        </section>
      )}
      <div className="panel diary">
        {mealSlots.map((slot) => {
          const eaten = items.filter((item) => item.slot === slot);
          const name = slotLabels[slot];
          return (
            <Entry
              key={slot}
              name={name}
              note={
                eaten.length > 0 && (
                  <>
                    {formatKcal(totalsFor(eaten).kcal)} <span className="xp">+{mealXpFor(eaten)} XP</span>
                  </>
                )
              }
              actions={
                <>
                  <Link to={`/copy/${date}/${slot}`} aria-label={`Copy a meal to ${name.toLowerCase()}`}>
                    Copy
                  </Link>
                  <Link to={`/add/${date}/${slot}`} aria-label={`Add food to ${name.toLowerCase()}`} className="add">
                    +
                  </Link>
                </>
              }
            >
              {eaten.map((item) => (
                <FoodRow key={item.id} food={item.food} amount={item} onPress={() => navigate(`/item/${item.id}`)} />
              ))}
            </Entry>
          );
        })}
        <Entry
          name="Workout"
          note={workouts.length > 0 && <span className="xp">+{workoutDayXp} XP</span>}
          actions={
            <Link to={`/workout/${date}/new`} aria-label="Add a workout" className="add">
              +
            </Link>
          }
        >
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
        </Entry>
        <Entry
          name="Weight"
          note={weighIn && <span>{weighIn.kg} kg</span>}
          actions={
            weighIn ? (
              <Link to={`/weight/${date}`} aria-label="Change your weight">
                Change
              </Link>
            ) : (
              <Link to={`/weight/${date}`} aria-label="Add your weight" className="add">
                +
              </Link>
            )
          }
        />
      </div>
      {!log.isFinished(date) && items.length > 0 && (
        <Link to={`/result/${date}`} className="button">
          {date === today ? 'Finish today' : 'See this day’s result'}
        </Link>
      )}
    </>
  );
}

interface EntryProps {
  name: string;
  note?: ReactNode;
  actions: ReactNode;
  children?: ReactNode[];
}

/** One line of the day. It only grows when there is something in it. */
function Entry({ name, note, actions, children = [] }: EntryProps) {
  return (
    <section className="entry" aria-label={name}>
      <div className="entry-line">
        <h2>{name}</h2>
        <span className="entry-note">{note}</span>
        <span className="entry-actions">{actions}</span>
      </div>
      {children.length > 0 && <ul className="food-list">{children}</ul>}
    </section>
  );
}
