import { mealXp } from '../config/rules';
import { type Trophy, trophies } from '../config/trophies';
import { addDays, localDate, weekNumber } from './dates';
import { byDate, dayResult, levelFor, longestRun, loggedDates, xpFrom } from './game';
import { mealsFrom, totalsFor } from './meals';
import type { FoodLog, Unlock, Workout } from './types';

/** This many days without logging make the next one a comeback. */
const COMEBACK_DAYS = 5;
const DEAD_CENTRE_KCAL = 5;
const NIGHT_ENDS_HOUR = 4;

/** Different days with a workout that make a gym week, and a hard one. */
const GYM_WEEK_DAYS = 2;
const HARD_WEEK_DAYS = 3;

/** The longest run of weeks that each have at least this many days with a workout. */
function weeksInARow(workouts: readonly Workout[], daysNeeded: number): number {
  const days = new Map<number, number>();
  for (const date of new Set(workouts.map((workout) => workout.date))) {
    days.set(weekNumber(date), (days.get(weekNumber(date)) ?? 0) + 1);
  }
  const weeks = new Set([...days].filter(([, count]) => count >= daysNeeded).map(([week]) => week));
  let best = 0;
  for (const week of weeks) {
    let length = 1;
    while (weeks.has(week - length)) length += 1;
    best = Math.max(best, length);
  }
  return best;
}

/** How often a day's heaviest set beat every earlier day of the same exercise. */
function countNewBests(workouts: readonly Workout[]): number {
  const best = new Map<string, { date: string; kg: number }>();
  let count = 0;
  for (const { date, exercises } of [...workouts].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const { name, sets } of exercises) {
      const key = name.trim().toLowerCase();
      const kg = Math.max(0, ...sets.map((set) => set.kg));
      const before = best.get(key);
      if (before && kg <= before.kg) continue;
      if (before && before.date < date) count += 1;
      best.set(key, { date, kg });
    }
  }
  return count;
}

/** Everything trophies look at, counted from what is logged. */
export function statsFrom(log: FoodLog) {
  const { items, days, foods, workouts, weighIns } = log;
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
    workoutDays: new Set(workouts.map(({ date }) => date)).size,
    gymWeeks: weeksInARow(workouts, GYM_WEEK_DAYS),
    hardWeeks: weeksInARow(workouts, HARD_WEEK_DAYS),
    newBests: countNewBests(workouts),
    heaviestKg: Math.max(0, ...workouts.flatMap(({ exercises }) => exercises.flatMap(({ sets }) => sets.map(({ kg }) => kg)))),
    weighWeeks: new Set(weighIns.map(({ date }) => weekNumber(date))).size,
    weighIns: weighIns.length,
    level: levelFor(xpFrom(log)).level,
  };
}

export type Stats = ReturnType<typeof statsFrom>;

/** Trophies whose target is reached but that aren't unlocked yet. */
export function newTrophies(stats: Stats, unlocks: readonly Unlock[]): Trophy[] {
  const had = new Set(unlocks.map(({ id }) => id));
  return trophies.filter(({ id, stat, target }) => !had.has(id) && stats[stat] >= target);
}
