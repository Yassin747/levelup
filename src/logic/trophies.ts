import { mealXp } from '../config/rules';
import { type Trophy, trophies } from '../config/trophies';
import { addDays, localDate } from './dates';
import { byDate, dayResult, levelFor, longestRun, loggedDates, xpFrom } from './game';
import { mealsFrom, totalsFor } from './meals';
import type { FoodLog, Unlock } from './types';

/** This many days without logging make the next one a comeback. */
const COMEBACK_DAYS = 5;
const DEAD_CENTRE_KCAL = 5;
const NIGHT_ENDS_HOUR = 4;

/** Everything trophies look at, counted from what is logged. */
export function statsFrom(log: FoodLog) {
  const { items, days, foods } = log;
  const meals = mealsFrom(items);
  const eaten = byDate(items);
  const dates = loggedDates(items);

  const finished = days.filter((day) => day.finished && eaten.has(day.date));
  const onTarget = finished.filter((day) => dayResult(eaten.get(day.date)!, day.goalKcal).band === 'full');

  return {
    setup: 1,
    meals: meals.length,
    proteinMeals: meals.filter((meal) => totalsFor(meal.items).proteinG >= mealXp.proteinBonusFromG).length,
    fullPlates: [...eaten.values()].filter((day) => new Set(day.map(({ slot }) => slot)).size === 4).length,
    loggedDays: dates.length,
    bestStreak: longestRun(dates),
    comebacks: dates.filter((date, index) => index > 0 && addDays(dates[index - 1]!, COMEBACK_DAYS) < date).length,
    targetDays: onTarget.length,
    targetRun: longestRun(onTarget.map(({ date }) => date).sort()),
    deadCentre: onTarget.filter(
      ({ date, goalKcal }) => Math.abs(Math.round(totalsFor(eaten.get(date)!).kcal) - goalKcal) <= DEAD_CENTRE_KCAL,
    ).length,
    differentFoods: new Set(items.map(({ food }) => food.id)).size,
    chains: new Set(items.flatMap(({ food }) => food.valuesFrom ?? [])).size,
    barcodes: items.filter(({ food }) => food.barcode).length,
    ownFoods: foods.length,
    lateAdds: items.filter(({ date, addedAt }) => localDate(new Date(addedAt)) > date).length,
    nightSnacks: items.filter(({ slot, addedAt }) => slot === 'snack' && new Date(addedAt).getHours() < NIGHT_ENDS_HOUR)
      .length,
    level: levelFor(xpFrom(log)).level,
  };
}

export type Stats = ReturnType<typeof statsFrom>;

/** Trophies whose target is reached but that aren't unlocked yet. */
export function newTrophies(stats: Stats, unlocks: readonly Unlock[]): Trophy[] {
  const had = new Set(unlocks.map(({ id }) => id));
  return trophies.filter(({ id, stat, target }) => !had.has(id) && stats[stat] >= target);
}
