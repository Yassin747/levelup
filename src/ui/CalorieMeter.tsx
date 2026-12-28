import type { CSSProperties } from 'react';
import { dayBands } from '../config/rules';

/** The bar goes past the goal, so both ends of the range fit on it. */
const BAR_PERCENT = 125;

const zone = ({ fromPercent, toPercent }: { fromPercent: number; toPercent: number }): CSSProperties => ({
  left: `${(fromPercent / BAR_PERCENT) * 100}%`,
  width: `${((toPercent - fromPercent) / BAR_PERCENT) * 100}%`,
});

/** Calories eaten, with the ranges that earn XP marked under the bar. */
export function CalorieMeter({ eaten, goalKcal, small }: { eaten: number; goalKcal: number; small?: boolean }) {
  return (
    <div aria-hidden="true">
      <div className={small ? 'bar small' : 'bar'}>
        <div style={{ width: `${Math.min(100, ((eaten / goalKcal) * 10000) / BAR_PERCENT)}%` }} />
      </div>
      <div className="zones">
        <div className="near" style={zone(dayBands.near)} />
        <div className="full" style={zone(dayBands.full)} />
      </div>
    </div>
  );
}
