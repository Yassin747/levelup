import { useState } from 'react';
import { Link } from 'react-router';
import { calculateTarget } from '../logic/calorie';
import type { Profile } from '../logic/types';
import { activityLabels, formatNumber, goalLabels, sexLabels } from './labels';
import { ProfileForm } from './ProfileForm';

interface Props {
  profile: Profile;
  onSave: (profile: Profile) => Promise<void>;
}

export function MeScreen({ profile, onSave }: Props) {
  const [editing, setEditing] = useState(false);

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
      <h1>Me</h1>
      <section className="panel goal">
        <h2>Your daily goal</h2>
        <p className="big-number">{formatNumber(target.goalKcal)} kcal</p>
        {profile.manualGoalKcal !== null && (
          <p>Your own number. The calculator suggests {formatNumber(target.calculatedKcal)} kcal.</p>
        )}
      </section>
      <dl className="panel details">
        {details.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="button" onClick={() => setEditing(true)}>
        Edit details
      </button>
      <Link to="/foods" className="button quiet">
        My foods
      </Link>
      <Link to="/scan-test" className="button quiet">
        Test the barcode camera
      </Link>
      <p className="hint">
        Basic food values come from the US Department of Agriculture’s{' '}
        <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noreferrer">
          FoodData Central
        </a>
        .
      </p>
    </>
  );
}
