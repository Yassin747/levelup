import { useState } from 'react';
import { type Tier, type Trophy, trophies, trophyXp } from '../config/trophies';
import { itemForTrophy } from '../logic/backyard';
import { type Stats, statsFrom } from '../logic/trophies';
import { Cup } from './Cup';
import { formatDayInText, formatNumber } from './labels';
import { Segments } from './Segments';
import { TrophyCabinet } from './TrophyCabinet';
import type { Log } from './useLog';

const views = ['Cabinet', 'All trophies'] as const;

const tiers: readonly [Tier, string][] = [
  ['platinum', 'Platinum'],
  ['gold', 'Gold'],
  ['silver', 'Silver'],
  ['bronze', 'Bronze'],
];

export function TrophiesScreen(props: { log: Log; today: string }) {
  const [view, setView] = useState<(typeof views)[number]>('Cabinet');
  return (
    <>
      <h1 className="unseen">Trophies</h1>
      <Segments label="Part of this screen" names={views} value={view} onChange={setView} />
      {view === 'Cabinet' ? <TrophyCabinet unlocks={props.log.unlocks} today={props.today} /> : <AllTrophies {...props} />}
    </>
  );
}

function AllTrophies({ log, today }: { log: Log; today: string }) {
  const stats = statsFrom(log);
  const unlocked = new Map(log.unlocks.map(({ id, date }) => [id, date]));
  // Starts on the trophy that is closest to done.
  const [selectedId, setSelectedId] = useState(() => {
    const share = ({ stat, target }: Trophy) => stats[stat] / target;
    const open = trophies.filter(({ id, hidden }) => !unlocked.has(id) && !hidden);
    return (open.sort((a, b) => share(b) - share(a))[0] ?? trophies[0])?.id;
  });
  const selected = trophies.find(({ id }) => id === selectedId);
  return (
    <>
      {selected && <Details trophy={selected} date={unlocked.get(selected.id)} stats={stats} today={today} />}
      {tiers.map(([tier, name]) => {
        const inTier = trophies.filter((trophy) => trophy.tier === tier);
        return (
          <section key={tier} className="shelf" aria-label={name}>
            <div className="meal-title">
              <h2>{name}</h2>
              <span>
                {inTier.filter(({ id }) => unlocked.has(id)).length} of {inTier.length}
              </span>
            </div>
            <div className="cups">
              {inTier.map(({ id, name: title, hidden }) => {
                const has = unlocked.has(id);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={has ? `${title}, unlocked` : hidden ? 'Hidden trophy' : title}
                    aria-pressed={id === selectedId}
                    onClick={() => setSelectedId(id)}
                  >
                    <Cup tier={tier} locked={!has} secret={hidden && !has} />
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

interface DetailsProps {
  trophy: Trophy;
  date: string | undefined;
  stats: Stats;
  today: string;
}

function Details({ trophy, date, stats, today }: DetailsProps) {
  const { id, tier, name, text, hidden, stat, target } = trophy;
  const secret = hidden && !date;
  const progress = Math.min(stats[stat], target);
  const item = itemForTrophy(id);
  return (
    <section className="panel trophy trophy-details" aria-label="Selected trophy" aria-live="polite">
      <Cup tier={tier} locked={!date} secret={secret} size={2} />
      <div>
        <h3>{secret ? '???' : name}</h3>
        <p>{secret ? 'A hidden trophy. Keep playing to find it.' : text}</p>
        <p className="hint">
          +{trophyXp[tier]} XP{!secret && item && `, backyard: ${item.name.toLowerCase()}`}
        </p>
        {date ? (
          <p className="xp">Unlocked {formatDayInText(date, today)}</p>
        ) : (
          !secret && (
            <div className="trophy-progress">
              <div className="bar small" aria-hidden="true">
                <div style={{ width: `${(progress / target) * 100}%` }} />
              </div>
              <span>
                {formatNumber(progress)} of {formatNumber(target)}
              </span>
            </div>
          )
        )}
      </div>
    </section>
  );
}
