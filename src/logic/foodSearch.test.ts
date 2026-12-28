import { expect, test } from 'vitest';
import { builtInFoods } from '../config/foods';
import { searchFoods, usualFoods } from './foodSearch';
import { logged, rice } from './testFood';
import type { Food } from './types';

const names = (query: string, foods: readonly Food[] = builtInFoods) =>
  searchFoods(query, foods).map((food) => food.name);

test('finds foods by the start of any word, in any order', () => {
  expect(names('grilled chicken')).toContain('Chicken breast, grilled, no skin');
  expect(names('kosh')).toEqual(['Koshari']);
  expect(names('oshari')).toEqual([]);
  expect(names('   ')).toEqual([]);
});

test('finds other spellings', () => {
  expect(names('koshary')).toEqual(['Koshari']);
  expect(names('zucchini')).toContain('Courgette stew');
});

test('finds Arabic names whichever way the letters are typed', () => {
  expect(names('كشري')).toEqual(['Koshari']);
  expect(names('الكشرى')).toEqual(['Koshari']);
  expect(names('ارز ابيض')).toContain('White rice, cooked');
  expect(names('طعميه')).toContain('Taameya (Egyptian falafel)');
});

test('the closest names come first, and the player’s own foods before those', () => {
  expect(names('apple')[0]).toBe('Apple');
  const mine: Food = { ...rice, id: 'mine', name: 'Pineapple and apple mix', source: 'mine' };
  expect(names('apple', [...builtInFoods, mine])[0]).toBe('Pineapple and apple mix');
});

const today = '2026-03-10';
const current = new Map([[rice.id, rice]]);

test('offers the last amount of a food, using its corrected version', () => {
  const fixed = { ...rice, name: 'White rice, fixed' };
  const items = [logged({ count: 200 }), logged({ count: 2, portion: { name: 'cup', qty: 160 } })];
  expect(usualFoods(items, new Map([[rice.id, fixed]]), today, 5)).toEqual([
    { food: fixed, last: { count: 2, portion: { name: 'cup', qty: 160 } } },
  ]);
});

test('ranks by how often and how recently, and leaves out deleted foods', () => {
  const bread = { ...rice, id: 'bread' };
  const gone = { ...rice, id: 'gone', source: 'mine' as const };
  const items = [
    ...Array.from({ length: 3 }, () => logged({ food: bread, date: '2025-06-01' })),
    logged(),
    logged({ food: gone }),
  ];
  const known = new Map([...current, [bread.id, bread]]);
  expect(usualFoods(items, known, today, 5).map(({ food }) => food.id)).toEqual(['rice', 'bread']);
  expect(usualFoods(items, known, today, 1)).toHaveLength(1);
});

test('finds restaurant items by dish, or a whole menu by the chain’s name', () => {
  expect(names('big mac')[0]).toBe("Big Mac (McDonald's)");
  expect(names('zinger')).toContain('Zinger Burger (KFC)');
  for (const typed of ['chilis', "Chili's", 'chili’s', 'تشيليز']) {
    expect(names(typed).filter((name) => name.endsWith("(Chili's)")).length, typed).toBeGreaterThan(40);
  }
  expect(names('mcdonalds nuggets')).toHaveLength(3);
  expect(names('buffalo burger')[0]).toMatch(/^Restaurant/);
});
