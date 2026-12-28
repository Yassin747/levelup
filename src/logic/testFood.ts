import type { Food, MealItem } from './types';

/** Building blocks for tests. */
export const rice: Food = {
  id: 'rice',
  name: 'White rice',
  nameAr: 'أرز أبيض',
  unit: 'g',
  baseQty: 100,
  nutrients: { kcal: 130, proteinG: 2.5, carbsG: 28, fatG: 0.3 },
  portions: [{ name: 'cup', qty: 160 }],
  source: 'usda',
};

let nextId = 0;

export function logged(changes: Partial<MealItem> = {}): MealItem {
  nextId += 1;
  return {
    id: `item-${nextId}`,
    date: '2026-03-10',
    slot: 'lunch',
    food: rice,
    count: 100,
    portion: null,
    addedAt: nextId,
    ...changes,
  };
}

export const withProtein = (proteinG: number | null): Food => ({
  ...rice,
  id: `protein-${proteinG}`,
  nutrients: { ...rice.nutrients, proteinG },
});
