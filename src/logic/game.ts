import { dayBands, mealsForLoggedDay, streakBonuses, workoutDayXp, xpPerLevelStep } from '../config/rules';
import { trophies, trophyXp } from '../config/trophies';
import { addDays } from './dates';
import { mealsXp, totalsFor } from './meals';
import type { FoodLog, MealItem, StreakBonus } from './types';

export type Band = 'full' | 'near' | 'under' | 'over' | 'incomplete';

export interface DayResult {
  band: Band;
  xp: number;
}

/** The whole calories that land in each range, both ends included. */
export function bandKcal(goalKcal: number) {
  const range = ({ fromPercent, toPercent }: { fromPercent: number; toPercent: number }) => ({
    from: Math.ceil((goalKcal * fromPercent) / 100),
    to: Math.floor((goalKcal * toPercent) / 100),
  });
  return { full: range(dayBands.full), near: range(dayBands.near) };
}

const isLoggedDay = (items: readonly MealItem[]) =>
  new Set(items.map((item) => item.slot)).size >= mealsForLoggedDay;

/** How one day went. Uses the rounded calories, the same number the player sees. */
export function dayResult(items: readonly MealItem[], goalKcal: number): DayResult {
  if (!isLoggedDay(items)) return { band: 'incomplete', xp: 0 };
  const eaten = Math.round(totalsFor(items).kcal);
  const { full, near } = bandKcal(goalKcal);
  if (eaten < near.from) return { band: 'under', xp: 0 };
  if (eaten > near.to) return { band: 'over', xp: 0 };
  const band = eaten >= full.from && eaten <= full.to ? 'full' : 'near';
  return { band, xp: dayBands[band].xp };
}

export interface Level {
  level: number;
  /** XP earned since this level began. */
  into: number;
  /** XP between this level and the next. */
  needed: number;
}

export function levelFor(xp: number): Level {
  let level = 1;
  let into = xp;
  while (into >= level * xpPerLevelStep) {
    into -= level * xpPerLevelStep;
    level += 1;
  }
  return { level, into, needed: level * xpPerLevelStep };
}

export function byDate(items: readonly MealItem[]): Map<string, MealItem[]> {
  const days = new Map<string, MealItem[]>();
  for (const item of items) {
    const day = days.get(item.date);
    if (day) day.push(item);
    else days.set(item.date, [item]);
  }
  return days;
}

interface Run {
  start: string;
  end: string;
  length: number;
}

/** The days that count for a streak, oldest first. */
export const loggedDates = (items: readonly MealItem[]) =>
  [...byDate(items)].filter(([, day]) => isLoggedDay(day)).map(([date]) => date).sort();

/** Every unbroken run of days, oldest first. The dates must be in order. */
function runsOf(dates: readonly string[]): Run[] {
  const runs: Run[] = [];
  for (const date of dates) {
    const last = runs.at(-1);
    if (last && addDays(last.end, 1) === date) {
      last.end = date;
      last.length += 1;
    } else runs.push({ start: date, end: date, length: 1 });
  }
  return runs;
}

export const longestRun = (dates: readonly string[]) => Math.max(0, ...runsOf(dates).map((run) => run.length));

/** Today doesn't break a streak until it is over. */
export function streaksOf(items: readonly MealItem[], today: string): { current: number; best: number } {
  const dates = loggedDates(items);
  const runs = runsOf(dates);
  const yesterday = addDays(today, -1);
  return {
    current: runs.find((run) => run.end === today || run.end === yesterday)?.length ?? 0,
    best: longestRun(dates),
  };
}

/** The bonuses these days have earned on top of the ones the player already has. */
export function earnedBonuses(items: readonly MealItem[], had: readonly StreakBonus[]): StreakBonus[] {
  return runsOf(loggedDates(items)).flatMap((run) =>
    streakBonuses
      .filter(({ days }) => days <= run.length)
      .filter(({ days }) => !had.some((bonus) => bonus.days === days && bonus.date >= run.start && bonus.date <= run.end))
      .map(({ days, xp }) => ({ date: addDays(run.start, days - 1), days, xp })),
  );
}

export function xpFrom({ items, days, bonuses, unlocks, workouts }: FoodLog): number {
  const eaten = byDate(items);
  const results = days
    .filter((day) => day.finished)
    .reduce((sum, day) => sum + dayResult(eaten.get(day.date) ?? [], day.goalKcal).xp, 0);
  const had = new Set(unlocks.map(({ id }) => id));
  const fromTrophies = trophies.filter(({ id }) => had.has(id)).reduce((sum, { tier }) => sum + trophyXp[tier], 0);
  const fromWorkouts = new Set(workouts.map(({ date }) => date)).size * workoutDayXp;
  return mealsXp(items) + results + fromTrophies + fromWorkouts + bonuses.reduce((sum, bonus) => sum + bonus.xp, 0);
}

/** Past days with food whose result the player hasn't seen yet, oldest first. */
export function unfinishedDays({ items, days }: Pick<FoodLog, 'items' | 'days'>, today: string): string[] {
  const finished = new Set(days.filter((day) => day.finished).map((day) => day.date));
  return [...byDate(items).keys()].filter((date) => date < today && !finished.has(date)).sort();
}
