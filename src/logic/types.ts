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
  /** How the character looks. Missing until the player changes it. */
  look?: Look;
  /** The body picked in test mode. Never saved. */
  testBody?: number;
}

/** Each number is the place in the lists of config/backyard.ts. */
export interface Look {
  skin: number;
  /** The color. */
  hair: number;
  /** Missing in looks saved before there were hairstyles. */
  style?: number;
  /** Only in those older looks. */
  long?: boolean;
  outfit: number;
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export const mealSlots: readonly MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export interface Nutrients {
  kcal: number;
  /** Null when nobody entered it, so it isn't mistaken for zero. */
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

/** A handy amount, such as "medium plate", in the food's own unit. */
export interface Portion {
  name: string;
  qty: number;
}

export interface Food {
  id: string;
  name: string;
  nameAr?: string;
  /** Other spellings people search for. */
  also?: string;
  unit: 'g' | 'ml' | 'serving';
  /** How much the nutrients below describe, in `unit`. */
  baseQty: number;
  nutrients: Nutrients;
  portions: Portion[];
  /** An estimate is worked out from a typical recipe, or is a chain's number from another country. */
  source: 'usda' | 'chain' | 'estimate' | 'mine' | 'quick';
  /** On a packaged food the player saved, so scanning it again finds it without internet. */
  barcode?: string;
  /** Whose menu a restaurant item's numbers come from. */
  valuesFrom?: string;
}

/** How much was eaten: a number of portions, or of the food's own unit when there is no portion. */
export interface Amount {
  count: number;
  portion: Portion | null;
}

/** One logged food. It keeps its own copy of the food, so later corrections don't rewrite past days. */
export interface MealItem extends Amount {
  id: string;
  /** Local date, YYYY-MM-DD. */
  date: string;
  slot: MealSlot;
  food: Food;
  /** Milliseconds since 1970, only for ordering. */
  addedAt: number;
}

/** The goal that applied on a day with logged food. */
export interface Day {
  date: string;
  goalKcal: number;
  /** Set once the player has seen the day's result. Its XP counts from then on. */
  finished?: boolean;
}

/** Earned when a streak reaches a set number of days. Kept for good, whatever changes later. */
export interface StreakBonus {
  /** The day the streak got there. */
  date: string;
  days: number;
  xp: number;
}

/** A trophy the player has. Kept for good, whatever changes later. */
export interface Unlock {
  id: string;
  date: string;
}

export interface Exercise {
  name: string;
  /** Zero kg means body weight. */
  sets: { kg: number; reps: number }[];
}

export interface Workout {
  id: string;
  date: string;
  name: string;
  exercises: Exercise[];
  /** Milliseconds since 1970, only for ordering. */
  addedAt: number;
}

/** At most one a day. */
export interface WeighIn {
  date: string;
  kg: number;
}

/** Everything the player has logged. */
export interface FoodLog {
  items: MealItem[];
  days: Day[];
  /** The foods the player saved. */
  foods: Food[];
  bonuses: StreakBonus[];
  unlocks: Unlock[];
  workouts: Workout[];
  weighIns: WeighIn[];
}

export const emptyLog: FoodLog = {
  items: [],
  days: [],
  foods: [],
  bonuses: [],
  unlocks: [],
  workouts: [],
  weighIns: [],
};
