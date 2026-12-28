import { profileLimits } from '../config/rules';
import type { CalorieInputs } from './calorie';
import type { Activity, GoalType, Profile, Sex, WeeklyRateKg } from './types';

/** What the form holds while someone is typing. */
export interface ProfileDraft {
  sex: Sex | null;
  birthYear: string;
  heightCm: string;
  weightKg: string;
  activity: Activity | null;
  goalType: GoalType | null;
  weeklyRateKg: WeeklyRateKg;
  useOwnGoal: boolean;
  ownGoalKcal: string;
}

export type DraftErrors = Partial<Record<keyof ProfileDraft, string>>;

export const emptyDraft: ProfileDraft = {
  sex: null,
  birthYear: '',
  heightCm: '',
  weightKg: '',
  activity: null,
  goalType: null,
  weeklyRateKg: 0.5,
  useOwnGoal: false,
  ownGoalKcal: '',
};

export function draftFromProfile(profile: Profile): ProfileDraft {
  return {
    sex: profile.sex,
    birthYear: String(profile.birthYear),
    heightCm: String(profile.heightCm),
    weightKg: String(profile.weightKg),
    activity: profile.activity,
    goalType: profile.goalType,
    weeklyRateKg: profile.weeklyRateKg,
    useOwnGoal: profile.manualGoalKcal !== null,
    ownGoalKcal: profile.manualGoalKcal === null ? '' : String(profile.manualGoalKcal),
  };
}

/** Reads a typed number. Accepts a decimal comma and Arabic digits, which iPhone keyboards can produce. */
export function parseNumber(text: string): number | null {
  const plain = text
    .trim()
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[,٫]/g, '.');
  return /^\d+(\.\d+)?$/.test(plain) ? Number(plain) : null;
}

const within = (value: number | null, limits: { min: number; max: number }): value is number =>
  value !== null && value >= limits.min && value <= limits.max;

export function readDraft(
  draft: ProfileDraft,
  currentYear: number,
): { inputs: CalorieInputs | null; errors: DraftErrors } {
  const { age, heightCm, weightKg, manualGoalKcal } = profileLimits;
  const birthYear = parseNumber(draft.birthYear);
  const height = parseNumber(draft.heightCm);
  const weight = parseNumber(draft.weightKg);
  const ownGoal = parseNumber(draft.ownGoalKcal);
  const errors: DraftErrors = {};

  if (!draft.sex) errors.sex = 'Pick one.';
  if (birthYear === null || !Number.isInteger(birthYear) || birthYear < currentYear - age.max || birthYear > currentYear) {
    errors.birthYear = 'Enter a 4-digit year, such as 1995.';
  } else if (currentYear - birthYear < age.min) {
    errors.birthYear = `The calculator is made for people aged ${age.min} and over.`;
  }
  if (!within(height, heightCm)) {
    errors.heightCm = `Enter a height from ${heightCm.min} to ${heightCm.max} cm.`;
  }
  if (!within(weight, weightKg)) {
    errors.weightKg = `Enter a weight from ${weightKg.min} to ${weightKg.max} kg.`;
  }
  if (!draft.activity) errors.activity = 'Pick one.';
  if (!draft.goalType) errors.goalType = 'Pick one.';
  if (draft.useOwnGoal && !(within(ownGoal, manualGoalKcal) && Number.isInteger(ownGoal))) {
    errors.ownGoalKcal = `Enter a whole number from ${manualGoalKcal.min} to ${manualGoalKcal.max}.`;
  }

  if (Object.keys(errors).length > 0) return { inputs: null, errors };
  return {
    errors,
    inputs: {
      sex: draft.sex!,
      birthYear: birthYear!,
      heightCm: height!,
      weightKg: weight!,
      activity: draft.activity!,
      goalType: draft.goalType!,
      weeklyRateKg: draft.weeklyRateKg,
      manualGoalKcal: draft.useOwnGoal ? ownGoal : null,
    },
  };
}
