import type { CSSProperties } from 'react';
import { dayBands } from '../config/rules';
import type { Totals } from '../logic/meals';
import { formatGrams, formatKcal, formatNumber } from './labels';

interface Props {
  totals: Totals;
  goalKcal: number;
}

/** The bar goes past the goal, so both ends of the range fit on it. */
const BAR_PERCENT = 125;

const zone = ({ fromPercent, toPercent }: { fromPercent: number; toPercent: number }): CSSProperties => ({
  left: `${(fromPercent / BAR_PERCENT) * 100}%`,
  width: `${((toPercent - fromPercent) / BAR_PERCENT) * 100}%`,
});

export function CalorieBar({ totals, goalKcal }: Props) {
  const eaten = Math.round(totals.kcal);
  const left = goalKcal - eaten;
  return (
    <>
      <p>
        <span className="big-number">{formatNumber(eaten)}</span> of {formatKcal(goalKcal)}
      </p>
      <div aria-hidden="true">
        <div className="bar">
          <div style={{ width: `${Math.min(100, ((eaten / goalKcal) * 10000) / BAR_PERCENT)}%` }} />
        </div>
        <div className="zones">
          <div className="near" style={zone(dayBands.near)} />
          <div className="full" style={zone(dayBands.full)} />
        </div>
      </div>
      <p className="bar-notes">
        <span>{left >= 0 ? `${formatNumber(left)} left` : `${formatNumber(-left)} over`}</span>
        <span>Protein {formatGrams(totals.proteinG)}</span>
      </p>
    </>
  );
}
