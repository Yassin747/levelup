import type { activityFactors, weeklyRatesKg } from '../config/rules';

export type Sex = 'female' | 'male';
export type Activity = keyof typeof activityFactors;
export type GoalType = 'lose' | 'maintain' | 'gain';
export type WeeklyRateKg = (typeof weeklyRatesKg)[number];

export interface Profile {
  /** Used only for the calorie formula. */
  sex: Sex;
  birthYear: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goalType: GoalType;
  /** Ignored when maintaining. */
  weeklyRateKg: WeeklyRateKg;
  /** Replaces the calculated goal when set. */
  manualGoalKcal: number | null;
  /** Local date, YYYY-MM-DD. */
  createdOn: string;
}
