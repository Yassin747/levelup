import { hairNames, outfits, skinNames, styleNames } from '../config/backyard';
import { activityFactors, weeklyRatesKg } from '../config/rules';
import { isDate } from './dates';
import { emptyLog, type FoodLog, mealSlots, type Profile } from './types';

export interface Backup {
  savedOn: string;
  profile: Profile;
  log: FoodLog;
}

const APP = 'levelup';
/** Goes up only when an older app could no longer read the file. */
const VERSION = 1;

export const makeBackup = (profile: Profile, log: FoodLog, savedOn: string): string =>
  JSON.stringify({
    app: APP,
    version: VERSION,
    savedOn,
    profile,
    // Only the saved lists, whatever else the caller carries along.
    log: Object.fromEntries(Object.keys(emptyLog).map((key) => [key, log[key as keyof FoodLog]])),
  });

type Check = (value: unknown) => boolean;

const isText: Check = (value) => typeof value === 'string';
const isNumber: Check = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const isDay: Check = (value) => typeof value === 'string' && isDate(value);
const isPlace = (list: readonly unknown[]): Check => (value) => Number.isInteger(value) && (value as number) >= 0 && (value as number) < list.length;
const oneOf = (list: readonly unknown[]): Check => (value) => list.includes(value);
const listOf = (check: Check): Check => (value) => Array.isArray(value) && value.every(check);
const orMissing = (check: Check): Check => (value) => value === undefined || check(value);
const orNull = (check: Check): Check => (value) => value === null || check(value);
const record = (fields: Record<string, Check>): Check => (value) =>
  typeof value === 'object' &&
  value !== null &&
  Object.entries(fields).every(([key, check]) => check((value as Record<string, unknown>)[key]));

const isPortion = record({ name: isText, qty: isNumber });
const isFood = record({
  id: isText,
  name: isText,
  unit: oneOf(['g', 'ml', 'serving']),
  baseQty: (value) => isNumber(value) && value !== 0,
  nutrients: record({ kcal: isNumber, proteinG: orNull(isNumber), carbsG: orNull(isNumber), fatG: orNull(isNumber) }),
  portions: listOf(isPortion),
  source: oneOf(['usda', 'chain', 'estimate', 'mine', 'quick']),
  nameAr: orMissing(isText),
  also: orMissing(isText),
  barcode: orMissing(isText),
  valuesFrom: orMissing(isText),
});

const isProfile = record({
  sex: oneOf(['female', 'male']),
  birthYear: isNumber,
  heightCm: (value) => isNumber(value) && value !== 0,
  weightKg: isNumber,
  activity: oneOf(Object.keys(activityFactors)),
  goalType: oneOf(['lose', 'maintain', 'gain']),
  weeklyRateKg: oneOf(weeklyRatesKg),
  manualGoalKcal: orNull(isNumber),
  createdOn: isDay,
  look: orMissing(
    record({
      skin: isPlace(skinNames), hair: isPlace(hairNames), outfit: isPlace(outfits),
      style: orMissing(isPlace(styleNames)), long: orMissing(oneOf([true, false])),
    }),
  ),
});

const lists: Record<keyof FoodLog, Check> = {
  items: record({
    id: isText, date: isDay, slot: oneOf(mealSlots), food: isFood, count: isNumber, portion: orNull(isPortion), addedAt: isNumber,
  }),
  days: record({ date: isDay, goalKcal: isNumber, finished: orMissing(oneOf([true, false])) }),
  foods: isFood,
  bonuses: record({ date: isDay, days: isNumber, xp: isNumber }),
  unlocks: record({ id: isText, date: isDay }),
  workouts: record({
    id: isText, date: isDay, name: isText, addedAt: isNumber,
    exercises: listOf(record({ name: isText, sets: listOf(record({ kg: isNumber, reps: isNumber })) })),
  }),
  weighIns: record({ date: isDay, kg: isNumber }),
};

const isBackup = record({
  app: oneOf([APP]),
  version: oneOf([VERSION]),
  savedOn: isDay,
  profile: isProfile,
  // A list that is missing didn't exist yet when the copy was made.
  log: record(Object.fromEntries(Object.entries(lists).map(([key, check]) => [key, orMissing(listOf(check))]))),
});

/** Null when the file isn't a whole, readable copy. Nothing is ever half restored. */
export function readBackup(text: string): Backup | null {
  try {
    const data: unknown = JSON.parse(text);
    if (!isBackup(data)) return null;
    const { savedOn, profile, log } = data as Backup;
    return { savedOn, profile, log: { ...emptyLog, ...log } };
  } catch {
    return null;
  }
}
