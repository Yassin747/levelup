import {
  activityFactors,
  goalFloorKcal,
  goalRoundingKcal,
  kcalPerDayPerWeeklyKg,
} from '../config/rules';
import type { Profile } from './types';

export interface CalorieTarget {
  /** Energy used at rest (Mifflin-St Jeor). */
  bmr: number;
  /** Energy used in a normal day. */
  tdee: number;
  /** What the formula suggests, after the floor and rounding. */
  calculatedKcal: number;
  /** The goal to use: your own number if you set one, otherwise the calculated one. */
  goalKcal: number;
  floorKcal: number;
  floorApplied: boolean;
  /** Your own number is under the floor. It is still used. */
  manualBelowFloor: boolean;
}

export type CalorieInputs = Omit<Profile, 'createdOn'>;

export function calculateTarget(profile: CalorieInputs, currentYear: number): CalorieTarget {
  const age = currentYear - profile.birthYear;
  const bmr =
    10 * profile.weightKg +
    6.25 * profile.heightCm -
    5 * age +
    (profile.sex === 'male' ? 5 : -161);
  const tdee = bmr * activityFactors[profile.activity];

  const direction = { lose: -1, maintain: 0, gain: 1 }[profile.goalType];
  const raw = tdee + direction * kcalPerDayPerWeeklyKg * profile.weeklyRateKg;

  const floorKcal = goalFloorKcal[profile.sex];
  const floorApplied = raw < floorKcal;
  const calculatedKcal =
    Math.round(Math.max(raw, floorKcal) / goalRoundingKcal) * goalRoundingKcal;

  const { manualGoalKcal } = profile;
  return {
    bmr,
    tdee,
    calculatedKcal,
    goalKcal: manualGoalKcal ?? calculatedKcal,
    floorKcal,
    floorApplied,
    manualBelowFloor: manualGoalKcal !== null && manualGoalKcal < floorKcal,
  };
}
