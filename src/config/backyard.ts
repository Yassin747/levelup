import type { Tier } from './trophies';
import type art from './backyardArt.json';

/** What the player needs before something is theirs. */
export type Needs = { level: number } | { trophy: string } | { tier: Tier };

export interface YardItem {
  id: keyof typeof art.items;
  name: string;
  needs: Needs;
  /** Stands closer than the character. */
  front?: boolean;
}

/** Drawn in this order, from the back of the yard to the front. Pictures come from tools/draw-art.py. */
export const yardItems: readonly YardItem[] = [
  { id: 'lights', name: 'Fairy lights', needs: { trophy: 'week_warrior' } },
  { id: 'target', name: 'Target', needs: { trophy: 'bullseye' } },
  { id: 'cat', name: 'Night cat', needs: { trophy: 'midnight_snack' } },
  { id: 'pullup-bar', name: 'Pull-up bar', needs: { trophy: 'fifty_workouts' } },
  { id: 'grill', name: 'Grill', needs: { level: 6 } },
  { id: 'punching-bag', name: 'Punching bag', needs: { trophy: 'warmed_up' } },
  { id: 'statue', name: 'Golden statue', needs: { tier: 'platinum' } },
  { id: 'flowers', name: 'Wildflowers', needs: { level: 2 } },
  { id: 'chicken', name: 'Chicken', needs: { trophy: 'protein_pusher' } },
  { id: 'bench-press', name: 'Bench press', needs: { trophy: 'gym_month' } },
  { id: 'fire-pit', name: 'Fire pit', needs: { level: 7 } },
  { id: 'deck-chair', name: 'Deck chair', needs: { level: 4 }, front: true },
  { id: 'dumbbells', name: 'Dumbbells', needs: { trophy: 'first_rep' }, front: true },
  { id: 'garden-bed', name: 'Flower bed', needs: { level: 3 }, front: true },
  { id: 'dog', name: 'Dog', needs: { level: 10 }, front: true },
];

/** In the order of the pictures. The first one is for everybody. */
export const outfits = [
  { name: 'Old gym clothes', level: 1 },
  { name: 'Green kit', level: 3 },
  { name: 'Red vest', level: 5 },
  { name: 'Night runner', level: 8 },
  { name: 'Champion', level: 12 },
] as const;

export const skinNames = ['Light', 'Tan', 'Brown', 'Dark'] as const;
export const hairNames = ['Black', 'Brown', 'Blond', 'Red'] as const;

/** A workout counts half as much after this many days, so muscle fades during a break. */
export const muscleHalfLifeDays = 28;
/** What recent workouts must add up to for each step of muscle. Three a week settles at about 17. */
export const muscleSteps = [2, 5, 7.5, 13] as const;
/** Weight for height (BMI) where the character gets a wider build. */
export const buildSteps = [25, 30] as const;
/** Muscle weighs too, so each step of it moves those limits up. */
export const bmiPerMuscleStep = 1;
