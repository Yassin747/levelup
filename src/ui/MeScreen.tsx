import { useState } from 'react';
import { Link } from 'react-router';
import { mealsForLoggedDay, mealXp, streakBonuses } from '../config/rules';
import { type Backup, makeBackup } from '../logic/backup';
import { calculateTarget } from '../logic/calorie';
import { streaksOf } from '../logic/game';
import type { Profile } from '../logic/types';
import { activityLabels, formatNumber, formatStreak, goalLabels, sexLabels } from './labels';
import { ProfileForm } from './ProfileForm';
import { RestoreFile } from './RestoreFile';
import { Segments } from './Segments';
import { shareFile } from './shareFile';
import type { Log } from './useLog';
import { WeightPanel } from './WeightPanel';

interface Props {
  profile: Profile;
  log: Log;
  today: string;
  /** Everything shown is a copy to try things on. */
  testing: boolean;
  onSave: (profile: Profile) => Promise<void>;
  onRestore: (backup: Backup) => Promise<void>;
}

const parts = ['You', 'Progress', 'Data'] as const;

export function MeScreen({ profile, log, today, testing, onSave, onRestore }: Props) {
  const [editing, setEditing] = useState(false);
  const [part, setPart] = useState<(typeof parts)[number]>('You');

  if (editing) {
    return (
      <ProfileForm
        title="Edit details"
        saveLabel="Save changes"
        profile={profile}
        onSave={async (next) => {
          await onSave(next);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  const target = calculateTarget(profile, new Date().getFullYear());
  const goal =
    profile.goalType === 'maintain'
      ? goalLabels.maintain
      : `${goalLabels[profile.goalType]} ${profile.weeklyRateKg} kg a week`;
  const streaks = streaksOf(log.items, today);
  const nextBonus = streakBonuses.find(({ days }) => days > streaks.current);
  const progress = [
    ['Total XP', formatNumber(log.xp)],
    ['Best streak', formatStreak(streaks.best)],
  ];
  const details = [
    ['Weight', `${profile.weightKg} kg`],
    ['Height', `${profile.heightCm} cm`],
    ['Goal', goal],
    ['Activity', activityLabels[profile.activity].name],
    ['Birth year', String(profile.birthYear)],
    ['Sex', sexLabels[profile.sex]],
  ];

  return (
    <>
      <h1 className="unseen">Me</h1>
      <Segments label="Part of this screen" names={parts} value={part} onChange={setPart} />
      {part === 'You' && (
        <>
          <section className="panel goal">
            <h2>Your daily goal</h2>
            <p className="big-number">{formatNumber(target.goalKcal)} kcal</p>
            {profile.manualGoalKcal !== null && (
              <p>Your own number. The calculator suggests {formatNumber(target.calculatedKcal)} kcal.</p>
            )}
          </section>
          <Details rows={details} />
          <div className="button-pair">
            <button type="button" className="button" onClick={() => setEditing(true)}>
              Edit details
            </button>
            <Link to="/foods" className="button quiet">
              My foods
            </Link>
          </div>
        </>
      )}
      {part === 'Progress' && (
        <>
          <WeightPanel weighIns={log.weighIns} today={today} />
          <Details rows={progress} />
          <p className="hint">
            {nextBonus && `A streak of ${nextBonus.days} days earns ${nextBonus.xp} bonus XP. `}A day counts for your
            streak once you log {mealsForLoggedDay} different meals. Each meal earns {mealXp.logged} XP, and{' '}
            {mealXp.proteinBonus} more with at least {mealXp.proteinBonusFromG} g of protein.
          </p>
        </>
      )}
      {part === 'Data' && (
        <>
          <section className="panel goal" aria-label="Your data">
            <h2>Your data</h2>
            {/* A copy saved now would hold the made-up data, and restoring would replace the real data. */}
            {testing ? (
              <p>Saving and restoring copies is off in test mode.</p>
            ) : (
              <>
                <p>Everything is only on this phone. Save a copy now and then, for example to Files or iCloud Drive.</p>
                <button
                  type="button"
                  className="button"
                  onClick={() => void shareFile(`levelup-${today}.json`, makeBackup(profile, log, today))}
                >
                  Save a copy
                </button>
                <RestoreFile today={today} replaces onRestore={onRestore} />
              </>
            )}
          </section>
          <Link to="/debug" className="button debug-link">
            Debug menu
          </Link>
          <p className="hint">
            Basic food values come from the US Department of Agriculture’s{' '}
            <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noreferrer">
              FoodData Central
            </a>
            . Online search and barcodes use{' '}
            <a href="https://world.openfoodfacts.org/" target="_blank" rel="noreferrer">
              Open Food Facts
            </a>
            , under the{' '}
            <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">
              Open Database License
            </a>
            . They send only the words or barcode you look up.
          </p>
        </>
      )}
    </>
  );
}

function Details({ rows }: { rows: string[][] }) {
  return (
    <dl className="panel details">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
