import type { Totals } from '../logic/meals';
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
      <div className="bar" aria-hidden="true">
        <div style={{ width: `${Math.min(100, (eaten / goalKcal) * 100)}%` }} />
      </div>
      <p className="bar-notes">
        <span>{left >= 0 ? `${formatNumber(left)} left` : `${formatNumber(-left)} over`}</span>
        <span>Protein {formatGrams(totals.proteinG)}</span>
      </p>
    </>
  );
}
