import { dayBands, mealsForLoggedDay, streakBonuses, xpPerLevelStep } from '../config/rules';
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

function byDate(items: readonly MealItem[]): Map<string, MealItem[]> {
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

/** Every unbroken run of logged days, oldest first. */
function runsOf(items: readonly MealItem[]): Run[] {
  const dates = [...byDate(items)].filter(([, day]) => isLoggedDay(day)).map(([date]) => date).sort();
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

/** Today doesn't break a streak until it is over. */
export function streaksOf(items: readonly MealItem[], today: string): { current: number; best: number } {
  const runs = runsOf(items);
  const yesterday = addDays(today, -1);
  return {
    current: runs.find((run) => run.end === today || run.end === yesterday)?.length ?? 0,
    best: Math.max(0, ...runs.map((run) => run.length)),
  };
}

/** The bonuses these days have earned on top of the ones the player already has. */
export function earnedBonuses(items: readonly MealItem[], had: readonly StreakBonus[]): StreakBonus[] {
  return runsOf(items).flatMap((run) =>
    streakBonuses
      .filter(({ days }) => days <= run.length)
      .filter(({ days }) => !had.some((bonus) => bonus.days === days && bonus.date >= run.start && bonus.date <= run.end))
      .map(({ days, xp }) => ({ date: addDays(run.start, days - 1), days, xp })),
  );
}

export function xpFrom({ items, days, bonuses }: Pick<FoodLog, 'items' | 'days' | 'bonuses'>): number {
  const eaten = byDate(items);
  const results = days
    .filter((day) => day.finished)
    .reduce((sum, day) => sum + dayResult(eaten.get(day.date) ?? [], day.goalKcal).xp, 0);
  return mealsXp(items) + results + bonuses.reduce((sum, bonus) => sum + bonus.xp, 0);
}

/** Past days with food whose result the player hasn't seen yet, oldest first. */
export function unfinishedDays({ items, days }: Pick<FoodLog, 'items' | 'days'>, today: string): string[] {
  const finished = new Set(days.filter((day) => day.finished).map((day) => day.date));
  return [...byDate(items).keys()].filter((date) => date < today && !finished.has(date)).sort();
}
