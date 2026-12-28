import { Link } from 'react-router';
import { mealXp } from '../config/rules';
import { totalsFor } from '../logic/meals';
import { CalorieBar } from './CalorieBar';
import { formatNumber } from './labels';
import type { Log } from './useLog';

export function HomeScreen({ log, today }: { log: Log; today: string }) {
  const items = log.items.filter((item) => item.date === today);
  return (
    <>
      <h1>Home</h1>
      <section className="panel goal">
        <h2>Today</h2>
        <CalorieBar totals={totalsFor(items)} goalKcal={log.goalFor(today)} />
      </section>
      <section className="panel goal">
        <h2>Your XP</h2>
        <p className="big-number">{formatNumber(log.xp)} XP</p>
        <p>Each meal earns {mealXp.logged} XP, and {mealXp.proteinBonus} more with at least {mealXp.proteinBonusFromG} g of protein.</p>
      </section>
      <Link to="/diary" className="button">
        Log a meal
      </Link>
    </>
  );
}
