import { type Tier, trophies } from '../config/trophies';
import { itemForTrophy } from '../logic/backyard';
import { statsFrom } from '../logic/trophies';
import { Cup } from './Cup';
import { formatDayInText, formatNumber } from './labels';
import type { Log } from './useLog';

const tiers: readonly [Tier, string][] = [
  ['platinum', 'Platinum'],
  ['gold', 'Gold'],
  ['silver', 'Silver'],
  ['bronze', 'Bronze'],
];

export function TrophiesScreen({ log, today }: { log: Log; today: string }) {
  const stats = statsFrom(log);
  const unlocked = new Map(log.unlocks.map(({ id, date }) => [id, date]));
  return (
    <>
      <h1>Trophies</h1>
      {tiers.map(([tier, name]) => {
        const inTier = trophies.filter((trophy) => trophy.tier === tier);
        return (
          <section key={tier} className="panel" aria-label={name}>
            <div className="meal-title">
              <h2>{name}</h2>
              <span>
                {inTier.filter(({ id }) => unlocked.has(id)).length} of {inTier.length}
              </span>
            </div>
            <ul className="food-list">
              {inTier.map(({ id, name: title, text, hidden, stat, target }) => {
                const date = unlocked.get(id);
                const secret = hidden && !date;
                const progress = Math.min(stats[stat], target);
                return (
                  <li key={id} className={date ? 'trophy' : 'trophy locked'}>
                    <Cup tier={date ? tier : 'locked'} />
                    <div>
                      <h3>{secret ? '???' : title}</h3>
                      <p>{secret ? 'A hidden trophy.' : text}</p>
                      {!secret && itemForTrophy(id) && <p className="hint">Backyard: {itemForTrophy(id)!.name}</p>}
                      {date && <p className="hint">Unlocked {formatDayInText(date, today)}</p>}
                      {!date && !secret && target > 1 && (
                        <>
                          <div className="bar small" aria-hidden="true">
                            <div style={{ width: `${(progress / target) * 100}%` }} />
                          </div>
                          <p className="hint">
                            {formatNumber(progress)} of {formatNumber(target)}
                          </p>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
