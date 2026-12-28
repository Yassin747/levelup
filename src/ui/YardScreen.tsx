import { hairNames, type Needs, outfits, skinNames, yardItems } from '../config/backyard';
import { trophies } from '../config/trophies';
import { hasUnlock, lookOf } from '../logic/backyard';
import { levelFor } from '../logic/game';
import type { Look, Profile } from '../logic/types';
import { Backyard } from './Backyard';
import { ChoiceGroup } from './ChoiceGroup';
import { SaveError } from './SaveError';
import { ScreenHeader } from './ScreenHeader';
import type { Log } from './useLog';
import { useSave } from './useSave';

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

const choices = (names: readonly string[]) => names.map((name, value) => ({ value, name }));

export function YardScreen({ log, profile, today, onChange, onBack }: Props) {
  const { save, failed } = useSave();
  const { level } = levelFor(log.xp);
  const look = lookOf(profile, level);
  const change = (part: Partial<Look>) => void save(() => onChange({ ...look, ...part }));
  return (
    <>
      <ScreenHeader title="Your backyard" onBack={onBack} />
      <div className="framed">
        <Backyard log={log} profile={profile} today={today} />
      </div>
      <p className="hint yard-note">
        Your body here follows what you log. Regular workouts build muscle, a long break loses it, and your weight
        changes your build.
      </p>
      {failed && <SaveError />}
      <div className="profile-form">
        <ChoiceGroup legend="Skin" choices={choices(skinNames)} value={look.skin} onChange={(skin) => change({ skin })} />
        <ChoiceGroup legend="Hair color" choices={choices(hairNames)} value={look.hair} onChange={(hair) => change({ hair })} />
        <ChoiceGroup
          legend="Hair"
          choices={[
            { value: 'short', name: 'Short' },
            { value: 'long', name: 'Long' },
          ]}
          value={look.long ? 'long' : 'short'}
          onChange={(length) => change({ long: length === 'long' })}
        />
        <ChoiceGroup
          legend="Outfit"
          stacked
          choices={outfits.map(({ name, level: needed }, value) => ({
            value,
            name,
            ...(level < needed && { detail: `Reach level ${needed}`, disabled: true }),
          }))}
          value={look.outfit}
          onChange={(outfit) => change({ outfit })}
        />
        <section>
          <h2 className="list-title">For your backyard</h2>
          <ul className="panel food-list">
            {yardItems.map(({ id, name, needs }) => {
              const owned = hasUnlock(needs, level, log.unlocks);
              const secret = !owned && 'trophy' in needs && trophies.find((trophy) => trophy.id === needs.trophy)?.hidden;
              return (
                <li key={id} className={owned ? 'yard-item' : 'yard-item locked'}>
                  <h3>{secret ? '???' : name}</h3>
                  <p className="hint">{owned ? 'In your backyard.' : describe(needs)}</p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
