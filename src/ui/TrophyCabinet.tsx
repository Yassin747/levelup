import { useState } from 'react';
import { type Trophy, trophies } from '../config/trophies';
import type { Unlock } from '../logic/types';
import { Cup } from './Cup';
import { formatDayInText } from './labels';
import { picture } from './picture';

const PER_SHELF = 4;
/** Enough to look like a cabinet before there is much to put in it. */
const FEWEST_SHELVES = 4;

/** Everything the player has won, best cups on top. */
export function TrophyCabinet({ unlocks, today }: { unlocks: readonly Unlock[]; today: string }) {
  const dates = new Map(unlocks.map(({ id, date }) => [id, date]));
  const won = (['platinum', 'gold', 'silver', 'bronze'] as const).flatMap((tier) =>
    trophies.filter((trophy) => trophy.tier === tier && dates.has(trophy.id)),
  );
  const newest = won.reduce<Trophy | undefined>(
    (best, trophy) => (best && dates.get(best.id)! >= dates.get(trophy.id)! ? best : trophy),
    undefined,
  );
  const [selectedId, setSelectedId] = useState(newest?.id);
  const selected = won.find(({ id }) => id === selectedId);
  const shelves = Array.from({ length: Math.max(FEWEST_SHELVES, Math.ceil(won.length / PER_SHELF)) }, (_, shelf) =>
    won.slice(shelf * PER_SHELF, (shelf + 1) * PER_SHELF),
  );
  return (
    <div className="cabinet">
      <section
        className="cabinet-plate"
        aria-label="Selected trophy"
        aria-live="polite"
        style={{ backgroundImage: `url(${picture('cabinet-top')})` }}
      >
        <div>
          <h2>{selected ? selected.name : 'Your trophy cabinet'}</h2>
          <p>
            {selected
              ? `${selected.text} Won ${formatDayInText(dates.get(selected.id)!, today)}.`
              : 'The first trophy you win will stand here.'}
          </p>
        </div>
      </section>
      {shelves.map((shelf, index) => (
        <div key={index} className="cabinet-shelf" style={{ backgroundImage: `url(${picture('cabinet-shelf')})` }}>
          {shelf.map(({ id, name, tier }) => (
            <button key={id} type="button" aria-label={name} aria-pressed={id === selectedId} onClick={() => setSelectedId(id)}>
              <Cup tier={tier} size={2} />
            </button>
          ))}
        </div>
      ))}
      <div className="cabinet-base" style={{ backgroundImage: `url(${picture('cabinet-base')})` }}>
        {won.length} of {trophies.length} trophies
      </div>
    </div>
  );
}
