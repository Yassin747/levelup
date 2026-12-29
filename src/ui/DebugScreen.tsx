import { type FormEvent, useId, useState } from 'react';
import { debugPassword, debugTopLevel } from '../config/debug';
import type { Tier } from '../config/trophies';
import { bodyOf } from '../logic/backyard';
import { addDays } from '../logic/dates';
import { atLevel, brandNew, trophyToWin, withEverything, withYesterday } from '../logic/debug';
import { levelFor } from '../logic/game';
import type { Profile } from '../logic/types';
import { Backyard } from './Backyard';
import { ChoiceGroup } from './ChoiceGroup';
import { ScreenHeader } from './ScreenHeader';
import type { Log } from './useLog';

/** Stands in front of the debug menu. */
export function DebugLock({ onOpen, onBack }: { onOpen: () => void; onBack: () => void }) {
  const id = useId();
  const [password, setPassword] = useState('');
  const [wrong, setWrong] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (password === debugPassword) return onOpen();
    setWrong(true);
    setPassword('');
  }

  return (
    <>
      <ScreenHeader title="Debug menu" onBack={onBack} />
      <form className="profile-form" onSubmit={submit}>
        <p>Try out levels, trophies and looks on a copy of your data. Your real progress stays as it is.</p>
        <div className="field">
          <label htmlFor={id}>Password</label>
          <div className="number-input">
            <input
              id={id}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setWrong(false);
              }}
              aria-invalid={wrong || undefined}
            />
          </div>
          {wrong && (
            <p className="error" role="alert">
              That isn’t the password.
            </p>
          )}
        </div>
        <button type="submit" className="button">
          Start test mode
        </button>
      </form>
    </>
  );
}

const bodies = ['Heaviest', 'Heavier', 'Heavy', 'Neutral', 'Fit', 'Muscular', 'Most muscular'];

const tiers: readonly [Tier, string][] = [
  ['bronze', 'Bronze'],
  ['silver', 'Silver'],
  ['gold', 'Gold'],
  ['platinum', 'Platinum'],
];

const results = [
  ['full', 'On target'],
  ['near', 'So close'],
  ['under', 'Under'],
  ['over', 'Over'],
] as const;

interface Props {
  log: Log;
  profile: Profile;
  today: string;
  cheering: boolean;
  onCheer: () => void;
  onCheered: () => void;
  onChangeProfile: (profile: Profile) => void;
  onResult: (date: string) => void;
  onLook: () => void;
  onBack: () => void;
}

/** Only reachable in test mode, so everything here changes the copy. */
export function DebugScreen(props: Props) {
  const { log, profile, today, cheering, onCheer, onCheered, onChangeProfile, onResult, onLook, onBack } = props;
  const { level } = levelFor(log.xp);
  return (
    <>
      <ScreenHeader title="Debug menu" onBack={onBack} />
      <div className="framed">
        <Backyard log={log} profile={profile} today={today} cheering={cheering} onCheered={onCheered} />
      </div>
      <div className="debug">
        <section aria-label="Level">
          <h2>Level {level}</h2>
          <div className="debug-buttons">
            <button
              type="button"
              className="button"
              disabled={level === 1}
              onClick={() => log.pretend(atLevel(log, level - 1, today))}
            >
              Level down
            </button>
            <button
              type="button"
              className="button"
              disabled={level >= debugTopLevel}
              onClick={() => log.pretend(atLevel(log, level + 1, today))}
            >
              Level up
            </button>
            <button type="button" className="button" onClick={() => log.pretend(withEverything(log, today))}>
              Unlock all
            </button>
            <button type="button" className="button" onClick={() => log.pretend(brandNew(today))}>
              Brand new
            </button>
          </div>
        </section>
        <section aria-label="Win a trophy">
          <h2>Win a trophy</h2>
          <div className="debug-buttons">
            {tiers.map(([tier, name]) => (
              <button
                key={tier}
                type="button"
                className="button"
                onClick={() => {
                  const trophy = trophyToWin(log, tier);
                  if (trophy) log.pretend(log, [trophy]);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </section>
        <section aria-label="End of day result">
          <h2>End of day result</h2>
          <div className="debug-buttons">
            {results.map(([band, name]) => (
              <button
                key={band}
                type="button"
                className="button"
                onClick={() => {
                  const date = addDays(today, -1);
                  log.pretend(withYesterday(log, band, log.goalFor(date), today));
                  onResult(date);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </section>
        <ChoiceGroup
          legend="Body"
          grid
          choices={bodies.map((name, value) => ({ value, name }))}
          value={profile.testBody ?? bodyOf(profile, log.workouts, today)}
          onChange={(testBody) => onChangeProfile({ ...profile, testBody })}
        />
        <section aria-label="Character">
          <h2>Character</h2>
          <div className="debug-buttons">
            <button type="button" className="button" onClick={onCheer}>
              Celebrate
            </button>
            <button type="button" className="button" onClick={onLook}>
              Change look
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
