import type { Activity, GoalType, Sex } from '../logic/types';

export const sexLabels: Record<Sex, string> = { female: 'Female', male: 'Male' };

export const activityLabels: Record<Activity, { name: string; detail: string }> = {
  sedentary: { name: 'Mostly sitting', detail: 'Little or no exercise' },
  light: { name: 'Lightly active', detail: 'Exercise 1 to 3 days a week' },
  moderate: { name: 'Active', detail: 'Exercise 3 to 5 days a week' },
  very: { name: 'Very active', detail: 'Exercise 6 or 7 days a week' },
  extra: { name: 'Extremely active', detail: 'Hard training or a physical job' },
};

export const goalLabels: Record<GoalType, string> = {
  lose: 'Lose',
  maintain: 'Maintain',
  gain: 'Gain',
};

export const formatNumber = (value: number) => value.toLocaleString('en-US');
