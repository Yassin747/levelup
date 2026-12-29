import { useState } from 'react';
import { hairNames, type Needs, outfits, skinNames, styleNames, yardItems } from '../config/backyard';
import { trophies } from '../config/trophies';
import { hasUnlock, lookOf } from '../logic/backyard';
import { levelFor } from '../logic/game';
import type { Look, Profile } from '../logic/types';
import { Backyard, ItemPicture, OutfitPicture } from './Backyard';
import { ChoiceGroup } from './ChoiceGroup';
import { SaveError } from './SaveError';
import { ScreenHeader } from './ScreenHeader';
import type { Log } from './useLog';
import { useSave } from './useSave';
import { Segments } from './Segments';

interface Props {
  log: Log;
  profile: Profile;
  today: string;
  onChange: (look: Look) => Promise<void>;
  onBack: () => void;
}

function describe(needs: Needs): string {
  if ('level' in needs) return `Reach level ${needs.level}.`;
  if ('tier' in needs) return `Unlock any ${needs.tier} trophy.`;
  const trophy = trophies.find(({ id }) => id === needs.trophy);
  return !trophy || trophy.hidden ? 'Unlock a hidden trophy.' : `${trophy.name}: ${trophy.text}`;
}

const parts = ['Looks', 'Outfits', 'Unlocks'] as const;

const choices = (names: readonly string[]) => names.map((name, value) => ({ value, name }));

export function YardScreen({ log, profile, today, onChange, onBack }: Props) {
  const { save, failed } = useSave();
  const [part, setPart] = useState<(typeof parts)[number]>('Looks');
  const { level } = levelFor(log.xp);
  const look = lookOf(profile, level);
  const change = (part: Partial<Look>) => void save(() => onChange({ ...look, ...part }));
  return (
    <>
      <ScreenHeader title="Your backyard" onBack={onBack} />
      <div className="framed">
        <Backyard log={log} profile={profile} today={today} />
      </div>
      <Segments label="Part of this screen" names={parts} value={part} onChange={setPart} />
      {failed && <SaveError />}
      {part === 'Looks' && (
        <div className="profile-form tight">
          <ChoiceGroup legend="Skin" choices={choices(skinNames)} value={look.skin} onChange={(skin) => change({ skin })} />
          <ChoiceGroup legend="Hair" grid choices={choices(styleNames)} value={look.style} onChange={(style) => change({ style })} />
          <ChoiceGroup legend="Hair color" choices={choices(hairNames)} value={look.hair} onChange={(hair) => change({ hair })} />
          <p className="hint">
            Your body follows what you log. Workouts make you more muscular, a long break loses it, and your weight for
            your height decides where you start.
          </p>
        </div>
      )}
      {part === 'Outfits' && (
        <ChoiceGroup
          legend="Outfit"
          grid
          choices={outfits.map(({ name, level: needed }, value) => ({
            value,
            name,
            picture: <OutfitPicture outfit={value} />,
            ...(level < needed && { detail: `Reach level ${needed}`, disabled: true }),
          }))}
          value={look.outfit}
          onChange={(outfit) => change({ outfit })}
        />
      )}
      {part === 'Unlocks' && (
        <ul className="panel food-list">
          {yardItems.map(({ id, name, needs }) => {
            const owned = hasUnlock(needs, level, log.unlocks);
            const secret = !owned && 'trophy' in needs && trophies.find((trophy) => trophy.id === needs.trophy)?.hidden;
            return (
              <li key={id} className={owned ? 'yard-item' : 'yard-item locked'}>
                {secret ? <span className="item-picture">?</span> : <ItemPicture id={id} />}
                <div>
                  <h3>{secret ? '???' : name}</h3>
                  <p className="hint">{owned ? 'In your backyard.' : describe(needs)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
