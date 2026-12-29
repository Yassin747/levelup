import { useState } from 'react';
import { Link } from 'react-router';
import { totalsFor } from '../logic/meals';
import { mealSlots, type Profile } from '../logic/types';
import { Backyard } from './Backyard';
import { CalorieMeter } from './CalorieMeter';
import { formatKcal, formatNumber, slotLabels } from './labels';
import type { Log } from './useLog';

interface Props {
  log: Log;
  profile: Profile;
  today: string;
  /** Something was won since the player last saw their backyard. */
  cheering: boolean;
  onCheered: () => void;
}

export function HomeScreen({ log, profile, today, cheering, onCheered }: Props) {
  const [pickingMeal, setPickingMeal] = useState(false);
  const eaten = Math.round(totalsFor(log.items.filter((item) => item.date === today)).kcal);
  const goalKcal = log.goalFor(today);
  return (
    <div className="home">
      <h1 className="unseen">Home</h1>
      <Backyard log={log} profile={profile} today={today} linked cheering={cheering} onCheered={onCheered} />
      <div className="home-actions">
        {pickingMeal ? (
          <>
            <div className="home-buttons pair">
              {mealSlots.map((slot) => (
                <Link key={slot} to={`/add/${today}/${slot}`} className="button">
                  {slotLabels[slot]}
                </Link>
              ))}
            </div>
            <button type="button" className="button quiet" onClick={() => setPickingMeal(false)}>
              Cancel
            </button>
          </>
        ) : (
          <>
            <Link to="/diary" className="home-today">
              <span>
                {formatNumber(eaten)} of {formatKcal(goalKcal)}
              </span>
              <CalorieMeter eaten={eaten} goalKcal={goalKcal} small />
            </Link>
            <div className="home-buttons">
              <button type="button" className="button" onClick={() => setPickingMeal(true)}>
                Meal
              </button>
              <Link to={`/workout/${today}/new`} className="button">
                Workout
              </Link>
              <Link to={`/weight/${today}`} className="button">
                Weight
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
