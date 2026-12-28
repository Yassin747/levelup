import { expect, test } from 'vitest';
import { mealsFrom, mealXpFor, nutrientsFor, totalsFor, totalXp } from './meals';
import { logged, rice, withProtein } from './testFood';
import { mealSlots } from './types';

test('150 g of a food with 130 kcal per 100 g is 195 kcal', () => {
  expect(nutrientsFor(rice, { count: 150, portion: null }).kcal).toBe(195);
});

test('portions count by their weight', () => {
  expect(nutrientsFor(rice, { count: 0.5, portion: { name: 'cup', qty: 160 } }).kcal).toBe(104);
});

test('unknown protein stays unknown, and adds nothing to a total', () => {
  const food = withProtein(null);
  expect(nutrientsFor(food, { count: 100, portion: null }).proteinG).toBeNull();
  expect(totalsFor([logged({ food })])).toEqual({ kcal: 130, proteinG: 0 });
});

test('a meal earns 2 XP however many foods it has, and nothing when empty', () => {
  expect(mealXpFor([])).toBe(0);
  expect(mealXpFor([logged()])).toBe(2);
  expect(mealXpFor([logged(), logged()])).toBe(2);
});

test('the protein bonus starts at exactly 25 g for the whole meal', () => {
  expect(mealXpFor([logged({ food: withProtein(24.9) })])).toBe(2);
  expect(mealXpFor([logged({ food: withProtein(25) })])).toBe(4);
  const pieces = [8.1, 8.2, 8.7].map((grams) => logged({ food: withProtein(grams) }));
  expect(mealXpFor(pieces)).toBe(4);
});

test('XP adds up over meals and days, with at most four meals a day', () => {
  const day = mealSlots.flatMap((slot) => [logged({ slot }), logged({ slot })]);
  expect(totalXp(day)).toBe(8);
  expect(totalXp([...day, logged({ date: '2026-03-09' })])).toBe(10);
});

test('meals come newest day first, in the order of the day', () => {
  const meals = mealsFrom([
    logged({ slot: 'dinner' }),
    logged({ date: '2026-03-11', slot: 'lunch' }),
    logged({ slot: 'breakfast' }),
  ]);
  expect(meals.map((meal) => `${meal.date} ${meal.slot}`)).toEqual([
    '2026-03-11 lunch',
    '2026-03-10 breakfast',
    '2026-03-10 dinner',
  ]);
});
