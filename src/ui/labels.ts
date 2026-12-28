import { addDays } from '../logic/dates';
import { type Band, bandKcal } from '../logic/game';
import type { Activity, Amount, Food, GoalType, MealSlot, Sex } from '../logic/types';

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

export const slotLabels: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snacks',
};

export const formatKcal = (kcal: number) => `${formatNumber(Math.round(kcal))} kcal`;
export const bandLabels: Record<Band, string> = {
  full: 'On target!',
  near: 'So close!',
  under: 'Under your range',
  over: 'Over your range',
  incomplete: 'Not enough logged',
};

/** The calories that earn the full result. */
export function formatRange(goalKcal: number): string {
  const { from, to } = bandKcal(goalKcal).full;
  return `${formatNumber(from)} to ${formatKcal(to)}`;
}

export const formatXp = (xp: number) => (xp > 0 ? `+${formatNumber(xp)} XP` : '0 XP');

export const formatStreak = (days: number) => (days === 1 ? '1 day' : `${formatNumber(days)} days in a row`);

export const formatGrams = (grams: number) => `${formatNumber(Math.round(grams))} g`;

export function formatAmount({ count, portion }: Amount, unit: Food['unit']): string {
  const number = formatNumber(count);
  if (portion) {
    if (count !== 1) return `${number} × ${portion.name}`;
    return /^\d/.test(portion.name) ? portion.name : `1 ${portion.name}`;
  }
  if (unit === 'serving') return count === 1 ? '1 serving' : `${number} servings`;
  return `${number} ${unit}`;
}

export function formatDay(date: string, today: string): string {
  if (date === today) return 'Today';
  if (date === addDays(today, -1)) return 'Yesterday';
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year!, month! - 1, day!).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(date.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }),
  });
}

/** The same day in the middle of a sentence. */
export const formatDayInText = (date: string, today: string) =>
  formatDay(date, today).replace(/^(Today|Yesterday)$/, (word) => word.toLowerCase());
