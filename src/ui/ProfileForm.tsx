import { type FormEvent, useRef, useState } from 'react';
import { weeklyRatesKg } from '../config/rules';
import { calculateTarget } from '../logic/calorie';
import { localDate } from '../logic/dates';
import { draftFromProfile, emptyDraft, type ProfileDraft, readDraft } from '../logic/profileForm';
import type { Activity, GoalType, Profile, Sex } from '../logic/types';
import { ChoiceGroup } from './ChoiceGroup';
import { activityLabels, formatNumber, goalLabels, sexLabels } from './labels';
import { NumberField } from './NumberField';

interface Props {
  title: string;
  intro?: string;
  saveLabel: string;
  profile: Profile | null;
  onSave: (profile: Profile) => Promise<void>;
  onCancel?: () => void;
}

const sexes = Object.keys(sexLabels) as Sex[];
const activities = Object.keys(activityLabels) as Activity[];
const goals = Object.keys(goalLabels) as GoalType[];

export function ProfileForm({ title, intro, saveLabel, profile, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState<ProfileDraft>(profile ? draftFromProfile(profile) : emptyDraft);
  const [showErrors, setShowErrors] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const now = new Date();
  const { inputs, errors } = readDraft(draft, now.getFullYear());
  const shown = showErrors ? errors : {};
  // The goal can be worked out before "my own number" is filled in.
  const preview = readDraft({ ...draft, useOwnGoal: false }, now.getFullYear()).inputs;
  const target = inputs
    ? calculateTarget(inputs, now.getFullYear())
    : preview && calculateTarget(preview, now.getFullYear());

  const set = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!inputs) {
      setShowErrors(true);
      // Wait for the messages to appear, then bring the first one into view.
      requestAnimationFrame(() =>
        form.current?.querySelector('.error')?.closest('.field')?.scrollIntoView({ block: 'center' }),
      );
      return;
    }
    try {
      await onSave({ ...inputs, createdOn: profile?.createdOn ?? localDate(now) });
    } catch {
      setSaveFailed(true);
    }
  }

  return (
    <form ref={form} className="profile-form" onSubmit={submit} noValidate>
      <h1>{title}</h1>
      {intro && <p className="intro">{intro}</p>}

      <ChoiceGroup
        legend="Sex"
        hint="Only used for the calorie formula."
        choices={sexes.map((value) => ({ value, name: sexLabels[value] }))}
        value={draft.sex}
        onChange={(value) => set('sex', value)}
        error={shown.sex}
      />
      <NumberField
        label="Birth year"
        value={draft.birthYear}
        onChange={(value) => set('birthYear', value)}
        error={shown.birthYear}
      />
      <div className="field-pair">
        <NumberField
          label="Height"
          unit="cm"
          decimal
          value={draft.heightCm}
          onChange={(value) => set('heightCm', value)}
          error={shown.heightCm}
        />
        <NumberField
          label="Weight"
          unit="kg"
          decimal
          value={draft.weightKg}
          onChange={(value) => set('weightKg', value)}
          error={shown.weightKg}
        />
      </div>
      <ChoiceGroup
        legend="How active are you?"
        stacked
        choices={activities.map((value) => ({ value, ...activityLabels[value] }))}
        value={draft.activity}
        onChange={(value) => set('activity', value)}
        error={shown.activity}
      />
      <ChoiceGroup
        legend="What do you want your weight to do?"
        choices={goals.map((value) => ({ value, name: goalLabels[value] }))}
        value={draft.goalType}
        onChange={(value) => set('goalType', value)}
        error={shown.goalType}
      />
      {(draft.goalType === 'lose' || draft.goalType === 'gain') && (
        <ChoiceGroup
          legend="How much each week?"
          choices={weeklyRatesKg.map((value) => ({ value, name: `${value} kg` }))}
          value={draft.weeklyRateKg}
          onChange={(value) => set('weeklyRateKg', value)}
        />
      )}

      <section className="panel goal" aria-live="polite">
        <h2>Your daily goal</h2>
        {target ? (
          <>
            <p className="big-number">{formatNumber(target.goalKcal)} kcal</p>
            {target.floorApplied && !inputs?.manualGoalKcal && (
              <p>
                {draft.goalType === 'lose'
                  ? `That pace would put you under ${formatNumber(target.floorKcal)} kcal a day, so your goal stops there. You’ll lose weight more slowly.`
                  : `The calculator never suggests less than ${formatNumber(target.floorKcal)} kcal a day.`}
              </p>
            )}
            {inputs?.manualGoalKcal != null && (
              <p>The calculator suggests {formatNumber(target.calculatedKcal)} kcal.</p>
            )}
            {target.manualBelowFloor && (
              <p>
                This is under {formatNumber(target.floorKcal)} kcal, which is very low. Check with a doctor
                before eating this little.
              </p>
            )}
          </>
        ) : (
          <p>Fill in your details to see it.</p>
        )}
        <label className="checkbox">
          <input
            type="checkbox"
            checked={draft.useOwnGoal}
            onChange={(event) => set('useOwnGoal', event.target.checked)}
          />
          Use my own number
        </label>
        {draft.useOwnGoal && (
          <NumberField
            label="My daily goal"
            unit="kcal"
            value={draft.ownGoalKcal}
            onChange={(value) => set('ownGoalKcal', value)}
            error={shown.ownGoalKcal}
          />
        )}
      </section>

      {saveFailed && (
        <p className="error" role="alert">
          Your details weren’t saved. Check that your phone has free space, then try again.
        </p>
      )}
      <button type="submit" className="button">
        {saveLabel}
      </button>
      {onCancel && (
        <button type="button" className="button quiet" onClick={onCancel}>
          Cancel
        </button>
      )}
    </form>
  );
}
