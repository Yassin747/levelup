import { Link } from 'react-router';
import { dayNumber } from '../logic/dates';
import type { WeighIn } from '../logic/types';
import { formatDay, formatDayInText } from './labels';

const WIDTH = 300;
const HEIGHT = 90;
/** Keeps a small wobble from looking like a cliff. */
const LEAST_RANGE_KG = 4;

export function WeightPanel({ weighIns, today }: { weighIns: readonly WeighIn[]; today: string }) {
  const points = [...weighIns].sort((a, b) => a.date.localeCompare(b.date));
  const first = points[0];
  const last = points.at(-1);
  const change = first && last ? Math.round((last.kg - first.kg) * 10) / 10 : 0;
  return (
    <section className="panel goal" aria-label="Weight">
      <h2>Weight</h2>
      {first && last && first !== last ? (
        <>
          <p>
            <span className="big-number">{last.kg}</span> kg
          </p>
          <WeightLine points={points} />
          <p className="bar-notes hint">
            <span>{formatDay(first.date, today)}</span>
            <span>{formatDay(last.date, today)}</span>
          </p>
          <p>
            {change === 0 ? 'The same weight as' : `${Math.abs(change)} kg ${change > 0 ? 'more' : 'less'} than`} on{' '}
            {formatDayInText(first.date, today)}.
          </p>
        </>
      ) : (
        <p>Weigh in now and then, and your progress shows up here.</p>
      )}
      <Link to={`/weight/${today}`} className="text-link">
        + Weigh in today
      </Link>
    </section>
  );
}

function WeightLine({ points }: { points: readonly WeighIn[] }) {
  const weights = points.map(({ kg }) => kg);
  const low = Math.min(...weights);
  const high = Math.max(...weights);
  const range = Math.max(high - low, LEAST_RANGE_KG);
  const bottom = (low + high - range) / 2;
  const start = dayNumber(points[0]!.date);
  const days = dayNumber(points.at(-1)!.date) - start;
  const spots = points.map(({ date, kg }) => [
    ((dayNumber(date) - start) / days) * WIDTH,
    HEIGHT - ((kg - bottom) / range) * HEIGHT,
  ]);
  return (
    <svg
      viewBox={`-6 -6 ${WIDTH + 12} ${HEIGHT + 12}`}
      className="weight-line"
      role="img"
      aria-label={`Weight from ${weights[0]} to ${weights.at(-1)} kg, lowest ${low}, highest ${high}`}
    >
      <polyline points={spots.map((spot) => spot.join(',')).join(' ')} />
      {spots.length <= 30 && spots.map(([x, y]) => <rect key={x} x={x! - 4} y={y! - 4} width={8} height={8} />)}
    </svg>
  );
}
