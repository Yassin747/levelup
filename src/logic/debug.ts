import { outfits, yardItems } from '../config/backyard';
import { dayBands } from '../config/rules';
import { type Trophy, type Tier, trophies } from '../config/trophies';
import type { Storage } from '../data/storage';
import { addDays } from './dates';
import { type Band, levelFor, xpFrom } from './game';
import { emptyLog, type FoodLog, type MealItem, type MealSlot } from './types';

/** Changes for test mode, where the player tries things on a copy of their data. */

/** Goes in the place of the phone's storage, so nothing done in test mode is ever saved. */
export const forgetful = (): Storage => {
  const forget = async () => {};
  return {
    loadProfile: async () => null,
    loadLog: async () => emptyLog,
    saveProfile: forget,
    putItems: forget,
    deleteItem: forget,
    putDay: forget,
    putUnlocks: forget,
    putWorkout: forget,
    deleteWorkout: forget,
    putWeighIns: forget,
    deleteWeighIn: forget,
    putFood: forget,
    deleteFood: forget,
    replaceAll: forget,
  };
};

const xpToReach = (level: number) => {
  let xp = 0;
  while (levelFor(xp).level < level) xp += levelFor(xp).needed;
  return xp;
};

/** The start of a level. The difference in XP goes in as a bonus, which can also be negative. */
export function atLevel(log: FoodLog, level: number, today: string): FoodLog {
  const xp = xpToReach(level) - xpFrom(log);
  return { ...log, bonuses: [...log.bonuses, { date: today, days: 0, xp }] };
}

/** Every trophy, and a level high enough for every outfit and backyard item. */
export function withEverything(log: FoodLog, today: string): FoodLog {
  const levels = [
    ...outfits.map(({ level }) => level),
    ...yardItems.flatMap(({ needs }) => ('level' in needs ? [needs.level] : [])),
  ];
  const had = new Set(log.unlocks.map(({ id }) => id));
  const unlocks = [
    ...log.unlocks,
    ...trophies.filter(({ id }) => !had.has(id)).map(({ id }) => ({ id, date: today })),
  ];
  return atLevel({ ...log, unlocks }, Math.max(levelFor(xpFrom(log)).level, ...levels), today);
}

/** A player on their first day. The trophy for setting a goal comes with it, so it doesn't pop up. */
export const brandNew = (today: string): FoodLog =>
  atLevel({ ...emptyLog, unlocks: [{ id: 'setup_complete', date: today }] }, 1, today);

/** The next trophy of this kind the player doesn't have, or the first one again. */
export const trophyToWin = ({ unlocks }: Pick<FoodLog, 'unlocks'>, tier: Tier): Trophy | undefined => {
  const inTier = trophies.filter((trophy) => trophy.tier === tier);
  return inTier.find(({ id }) => !unlocks.some((unlock) => unlock.id === id)) ?? inTier[0];
};

const percentFor: Record<Exclude<Band, 'incomplete'>, number> = {
  full: 100,
  near: (dayBands.near.fromPercent + dayBands.full.fromPercent) / 2,
  under: dayBands.near.fromPercent / 2,
  over: dayBands.near.toPercent + 25,
};

/** Swaps yesterday for a made-up day that ends this way and still has its result to come. */
export function withYesterday(log: FoodLog, band: keyof typeof percentFor, goalKcal: number, today: string): FoodLog {
  const date = addDays(today, -1);
  const [year, month, day] = date.split('-').map(Number);
  const noon = new Date(year!, month! - 1, day!, 12).getTime();
  const meal = (slot: MealSlot): MealItem => ({
    id: `test-${slot}`,
    date,
    slot,
    food: {
      id: 'test-food',
      name: 'Test meal',
      unit: 'serving',
      baseQty: 1,
      nutrients: { kcal: (goalKcal * percentFor[band]) / 200, proteinG: null, carbsG: null, fatG: null },
      portions: [],
      source: 'quick',
    },
    count: 1,
    portion: null,
    addedAt: noon,
  });
  return {
    ...log,
    items: [...log.items.filter((item) => item.date !== date), meal('lunch'), meal('dinner')],
    days: [...log.days.filter((entry) => entry.date !== date), { date, goalKcal }],
  };
}
