import type { Food } from '../logic/types';
import list from './foods.json';

/**
 * The built-in foods. "usda" values come from the US Department of Agriculture's FoodData Central
 * (public domain; fdcId is the entry there). "estimate" values are worked out from typical recipes.
 */
export const builtInFoods: readonly Food[] = list.map(({ per100, fdcId: _, ...food }) => ({
  ...food,
  unit: food.unit as Food['unit'],
  source: food.source as Food['source'],
  baseQty: 100,
  nutrients: { kcal: per100[0]!, proteinG: per100[1]!, carbsG: per100[2]!, fatG: per100[3]! },
}));
