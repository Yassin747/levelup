import type { Amount, Food, MealItem } from './types';

/** Makes spelling variants equal: accents, letter case, and Arabic letters people swap. */
export function foldText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u0655\u0640]/g, '')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const words = (text: string) => foldText(text).split(' ').filter(Boolean);

/** Arabic names often carry "ال" (the), which shouldn't matter. */
const startsWord = (word: string, typed: string) =>
  word.startsWith(typed) || word.replace(/^ال/, '').startsWith(typed.replace(/^ال(?=..)/, ''));

/** Finds foods where every typed word starts a word of the name. Earlier foods win ties. */
export function searchFoods(query: string, foods: readonly Food[]): Food[] {
  const typed = words(query);
  if (typed.length === 0) return [];
  const whole = typed.join(' ');
  const found: { food: Food; rank: number }[] = [];
  for (const food of foods) {
    const names = [food.name, food.nameAr ?? ''].map(foldText);
    const own = names.flatMap((name) => name.split(' '));
    const all = [...own, ...words(food.also ?? '')];
    if (!typed.every((part) => all.some((word) => startsWord(word, part)))) continue;
    const mine = food.source === 'mine' ? 0 : 10;
    const closeness = names.includes(whole)
      ? 0
      : names.some((name) => name.startsWith(whole))
        ? 1
        : typed.every((part) => own.some((word) => startsWord(word, part)))
          ? 2
          : 3;
    found.push({ food, rank: mine + closeness });
  }
  return found.sort((a, b) => a.rank - b.rank).map(({ food }) => food);
}

export interface UsedFood {
  food: Food;
  /** What was eaten last time, ready to log again. */
  last: Amount;
}

const HALF_LIFE_DAYS = 14;
const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

/**
 * The foods eaten most, with recent days counting more. `current` holds today's version of the
 * saved and built-in foods: a corrected food is offered corrected, a deleted one not at all.
 */
export function usualFoods(
  items: readonly MealItem[],
  current: ReadonlyMap<string, Food>,
  today: string,
  limit: number,
): UsedFood[] {
  const used = new Map<string, { latest: MealItem; score: number }>();
  for (const item of items) {
    const known = item.food.source === 'quick' || current.has(item.food.id);
    if (!known) continue;
    const entry = used.get(item.food.id) ?? { latest: item, score: 0 };
    entry.score += 0.5 ** (Math.max(0, daysBetween(item.date, today)) / HALF_LIFE_DAYS);
    if (item.addedAt >= entry.latest.addedAt) entry.latest = item;
    used.set(item.food.id, entry);
  }
  return [...used.values()]
    .sort((a, b) => b.score - a.score || b.latest.addedAt - a.latest.addedAt)
    .slice(0, limit)
    .map(({ latest }) => ({
      food: current.get(latest.food.id) ?? latest.food,
      last: { count: latest.count, portion: latest.portion },
    }));
}
