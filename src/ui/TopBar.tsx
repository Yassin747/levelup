import { Link } from 'react-router';
import { nextUnlock } from '../logic/backyard';
import { levelFor, streaksOf } from '../logic/game';
import { ItemPicture, OutfitPicture } from './Backyard';
import { formatNumber, formatStreak } from './labels';
import { PixelIcon } from './PixelIcon';
import type { Log } from './useLog';

const flame = ['...#...', '..##...', '..###..', '.####.#', '.######', '#######', '##...##', '.##.##.'];

/** Always in view on the four tabs. Its color runs on behind the phone's clock and battery. */
export function TopBar({ log, today }: { log: Log; today: string }) {
  const { level, into, needed } = levelFor(log.xp);
  const { current } = streaksOf(log.items, today);
  const next = nextUnlock(level);
  return (
    <header className="top-bar">
      <section className="top-level" aria-label="Your level">
        <div className="top-line">
          <span className="top-name">Level {level}</span>
          <span className={current > 0 ? 'top-streak lit' : 'top-streak'} role="img" aria-label={formatStreak(current)}>
            <PixelIcon rows={flame} />
            <span aria-hidden="true">{formatNumber(current)}</span>
          </span>
          <span className="top-xp">
            {formatNumber(into)} of {formatNumber(needed)} XP
          </span>
        </div>
        <div className="bar small" aria-hidden="true">
          <div style={{ width: `${(into / needed) * 100}%` }} />
        </div>
      </section>
      {next && (
        <Link to="/yard" className="next-unlock" aria-label={`Next unlock: ${next.name} at level ${next.level}`}>
          {next.item ? <ItemPicture id={next.item} /> : <OutfitPicture outfit={next.outfit!} />}
          <span>Lv {next.level}</span>
        </Link>
      )}
    </header>
  );
}
