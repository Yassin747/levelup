import type { Totals } from '../logic/meals';
import { CalorieMeter } from './CalorieMeter';
import { formatGrams, formatKcal, formatNumber } from './labels';

interface Props {
  totals: Totals;
  goalKcal: number;
}

export function CalorieBar({ totals, goalKcal }: Props) {
  const eaten = Math.round(totals.kcal);
  const left = goalKcal - eaten;
  return (
    <>
      <p>
        <span className="big-number">{formatNumber(eaten)}</span> of {formatKcal(goalKcal)}
      </p>
      <CalorieMeter eaten={eaten} goalKcal={goalKcal} />
      <p className="bar-notes">
        <span>{left >= 0 ? `${formatNumber(left)} left` : `${formatNumber(-left)} over`}</span>
        <span>Protein {formatGrams(totals.proteinG)}</span>
      </p>
    </>
  );
}
