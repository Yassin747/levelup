import {
  bmiPerMuscleStep,
  muscleHalfLifeDays,
  muscleSteps,
  neutralBody,
  type Needs,
  outfits,
  type YardItem,
  weightSteps,
  yardItems,
} from '../config/backyard';
import { trophies } from '../config/trophies';
import { dayNumber } from './dates';
import type { Look, Profile, Unlock, Workout } from './types';

const stepsReached = (value: number, steps: readonly number[]) => steps.filter((step) => value >= step).length;

/**
 * The character's body follows what the player logs. Weight moves it toward the heavy end and every step
 * of muscle moves it back, so somebody heavy who trains sees each step too.
 */
export function bodyOf(
  { weightKg, heightCm }: Pick<Profile, 'weightKg' | 'heightCm'>,
  workouts: readonly Workout[],
  today: string,
): number {
  const trained = [...new Set(workouts.map(({ date }) => date))]
    .map((date) => 0.5 ** ((dayNumber(today) - dayNumber(date)) / muscleHalfLifeDays))
    .reduce((sum, share) => sum + share, 0);
  const muscle = stepsReached(trained, muscleSteps);
  const bmi = weightKg / (heightCm / 100) ** 2;
  return neutralBody + muscle - stepsReached(bmi - muscle * bmiPerMuscleStep, weightSteps);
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

const TEXTURED_CROP = 1;
const CURTAINS = 5;

/** What the character wears now. An outfit can be lost again if a level is. */
export function lookOf({ sex, look }: Pick<Profile, 'sex' | 'look'>, level: number): Required<Omit<Look, 'long'>> {
  const { skin, hair, outfit, style, long } = look ?? { skin: 1, hair: 1, outfit: 0, long: sex === 'female' };
  return {
    skin,
    hair,
    // Looks saved before there were hairstyles only know short and long.
    style: style ?? (long ? CURTAINS : TEXTURED_CROP),
    outfit: level >= (outfits[outfit]?.level ?? Infinity) ? outfit : 0,
  };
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
