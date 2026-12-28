import { foodLimits } from '../config/rules';
import { parseNumber } from './profileForm';
import type { Food, Nutrients, Portion } from './types';

/** What the numbers on a label describe. */
export type FoodBasis = 'g' | 'ml' | 'serving';

export interface FoodDraft {
  name: string;
  basis: FoodBasis;
  kcal: string;
  proteinG: string;
  carbsG: string;
  fatG: string;
  /** The weight of one packet or piece. Optional, and only for foods measured in g or ml. */
  portionQty: string;
}

export type FoodDraftErrors = Partial<Record<keyof FoodDraft, string>>;

export const emptyFoodDraft: FoodDraft = {
  name: '',
  basis: 'g',
  kcal: '',
  proteinG: '',
  carbsG: '',
  fatG: '',
  portionQty: '',
};

const PORTION_NAME = 'packet or piece';
const text = (value: number | null | undefined) => (value == null ? '' : String(value));

export function draftFromFood(food: Food): FoodDraft {
  return {
    name: food.name,
    basis: food.unit,
    kcal: text(food.nutrients.kcal),
    proteinG: text(food.nutrients.proteinG),
    carbsG: text(food.nutrients.carbsG),
    fatG: text(food.nutrients.fatG),
    portionQty: text(food.portions[0]?.qty),
  };
}

const outside = (value: number | null, { min, max }: { min: number; max: number }) =>
  value === null || value < min || value > max;

export function readFoodDraft(draft: FoodDraft): {
  food: Omit<Food, 'id' | 'source'> | null;
  errors: FoodDraftErrors;
} {
  const errors: FoodDraftErrors = {};
  const name = draft.name.trim();
  if (!name) errors.name = 'Give it a name.';

  const kcal = parseNumber(draft.kcal);
  if (outside(kcal, foodLimits.kcal)) {
    errors.kcal = `Enter a number from ${foodLimits.kcal.min} to ${foodLimits.kcal.max}.`;
  }

  const optional = (key: 'proteinG' | 'carbsG' | 'fatG') => {
    if (!draft[key].trim()) return null;
    const value = parseNumber(draft[key]);
    if (outside(value, foodLimits.macroG)) errors[key] = 'Enter grams, or leave it empty.';
    return value;
  };
  const nutrients: Nutrients = {
    kcal: kcal ?? 0,
    proteinG: optional('proteinG'),
    carbsG: optional('carbsG'),
    fatG: optional('fatG'),
  };

  const portions: Portion[] = [];
  if (draft.basis !== 'serving' && draft.portionQty.trim()) {
    const qty = parseNumber(draft.portionQty);
    if (outside(qty, foodLimits.portionQty)) errors.portionQty = 'Enter its weight, or leave it empty.';
    else portions.push({ name: PORTION_NAME, qty: qty! });
  }

  if (Object.keys(errors).length > 0) return { food: null, errors };
  return {
    errors,
    food: { name, unit: draft.basis, baseQty: draft.basis === 'serving' ? 1 : 100, nutrients, portions },
  };
}

/** Roughly what the protein, carbs and fat add up to. Labels round, and fiber counts for less. */
export function numbersFit({ kcal, proteinG, carbsG, fatG }: Nutrients): boolean {
  if (proteinG === null || carbsG === null || fatG === null) return true;
  return Math.abs(kcal - (4 * proteinG + 4 * carbsG + 9 * fatG)) <= Math.max(25, kcal * 0.18);
}

export function readCount(typed: string): number | null {
  const count = parseNumber(typed);
  return outside(count, foodLimits.amount) ? null : count;
}
