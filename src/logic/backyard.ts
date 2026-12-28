import {
  bmiPerMuscleStep,
  buildSteps,
  muscleHalfLifeDays,
  muscleSteps,
  type Needs,
  outfits,
  type YardItem,
  yardItems,
} from '../config/backyard';
import { trophies } from '../config/trophies';
import { dayNumber } from './dates';
import type { Look, Profile, Unlock, Workout } from './types';

export interface Body {
  /** 0 to 4. */
  muscle: number;
  /** 0 to 2. */
  build: number;
}

const stepsReached = (value: number, steps: readonly number[]) => steps.filter((step) => value >= step).length;

/** The character's body follows what the player logs: training and weight. */
export function bodyOf(
  { weightKg, heightCm }: Pick<Profile, 'weightKg' | 'heightCm'>,
  workouts: readonly Workout[],
  today: string,
): Body {
  const trained = [...new Set(workouts.map(({ date }) => date))]
    .map((date) => 0.5 ** ((dayNumber(today) - dayNumber(date)) / muscleHalfLifeDays))
    .reduce((sum, share) => sum + share, 0);
  const muscle = stepsReached(trained, muscleSteps);
  const bmi = weightKg / (heightCm / 100) ** 2;
  return { muscle, build: stepsReached(bmi - muscle * bmiPerMuscleStep, buildSteps) };
}

export function hasUnlock(needs: Needs, level: number, unlocks: readonly Unlock[]): boolean {
  if ('level' in needs) return level >= needs.level;
  if ('trophy' in needs) return unlocks.some(({ id }) => id === needs.trophy);
  return trophies.some(({ id, tier }) => tier === needs.tier && unlocks.some((unlock) => unlock.id === id));
}

export const itemForTrophy = (trophyId: string): YardItem | undefined =>
  yardItems.find(({ needs }) => 'trophy' in needs && needs.trophy === trophyId);

/** What going up from one level to another gives. */
export function namesForLevels(from: number, to: number): string[] {
  const reached = (level: number) => level > from && level <= to;
  return [
    ...yardItems.filter(({ needs }) => 'level' in needs && reached(needs.level)).map(({ name }) => name),
    ...outfits.filter(({ level }) => reached(level)).map(({ name }) => name),
  ];
}

/** What the character wears now. An outfit can be lost again if a level is. */
export function lookOf({ sex, look }: Pick<Profile, 'sex' | 'look'>, level: number): Look {
  const chosen = look ?? { skin: 1, hair: 0, long: sex === 'female', outfit: 0 };
  return { ...chosen, outfit: level >= (outfits[chosen.outfit]?.level ?? Infinity) ? chosen.outfit : 0 };
}

export interface NextUnlock {
  name: string;
  level: number;
  /** Either a thing for the backyard or an outfit. */
  item?: YardItem['id'];
  outfit?: number;
}

/** The closest level ahead that brings something, and what it brings. Null when all of it is unlocked. */
export function nextUnlock(level: number): NextUnlock | null {
  const ahead: NextUnlock[] = [
    ...yardItems.flatMap(({ id, name, needs }) => ('level' in needs ? [{ name, level: needs.level, item: id }] : [])),
    ...outfits.map((outfit, index) => ({ name: outfit.name, level: outfit.level, outfit: index })),
  ];
  return ahead.filter((entry) => entry.level > level).sort((a, b) => a.level - b.level)[0] ?? null;
}
