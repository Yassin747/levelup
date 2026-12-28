import { Link } from 'react-router';
import { dayBands, mealsForLoggedDay, mealXp, streakBonuses } from '../config/rules';
import { levelFor, streaksOf } from '../logic/game';
import { totalsFor } from '../logic/meals';
import { Backyard } from './Backyard';
import { CalorieBar } from './CalorieBar';
import { formatNumber, formatRange, formatStreak } from './labels';
import type { Profile } from '../logic/types';
import type { Log } from './useLog';

export function HomeScreen({ log, profile, today }: { log: Log; profile: Profile; today: string }) {
  const items = log.items.filter((item) => item.date === today);
  const goalKcal = log.goalFor(today);
  const { level, into, needed } = levelFor(log.xp);
  const { current } = streaksOf(log.items, today);
  const nextBonus = streakBonuses.find(({ days }) => days > current);
  return (
    <>
      <h1 className="unseen">Home</h1>
      <div className="home-scene">
        <Backyard log={log} profile={profile} today={today} />
      </div>
      <section className="panel goal" aria-label="Your level">
        <p className="big-number">Level {level}</p>
        <div className="bar" aria-hidden="true">
          <div style={{ width: `${(into / needed) * 100}%` }} />
        </div>
        <p className="bar-notes">
          <span>
            {formatNumber(into)} of {formatNumber(needed)} XP
          </span>
          <Link to="/yard" className="text-link">
            Look and unlocks
          </Link>
        </p>
      </section>
      <section className="panel goal">
        <h2>Today</h2>
        <CalorieBar totals={totalsFor(items)} goalKcal={goalKcal} />
        <p>
          Land at {formatRange(goalKcal)} for {dayBands.full.xp} XP.
        </p>
      </section>
      <Link to="/diary" className="button">
        Log a meal
      </Link>
      <section className="panel goal">
        <h2>Streak</h2>
        <p className="streak">{formatStreak(current)}</p>
        <p>
          {nextBonus
            ? `Reach ${nextBonus.days} days for ${nextBonus.xp} bonus XP.`
            : 'You have earned every bonus of this streak.'}{' '}
          A day counts once you log {mealsForLoggedDay} different meals.
        </p>
      </section>
      <p className="hint">
        Each meal earns {mealXp.logged} XP, and {mealXp.proteinBonus} more with at least {mealXp.proteinBonusFromG} g of
        protein.
      </p>
    </>
  );
}
