import { cleanup, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { localDate } from '../logic/dates';
import type { Product } from '../logic/product';
import { emptyFoodDraft } from '../logic/foodForm';
import { rice } from '../logic/testFood';
import { fakeStorage, heading, noProducts, open, press, saved, type } from './testApp';

// Trophies have their own tests. Without them the XP here is easier to follow.
vi.mock('../config/trophies', () => ({ trophies: [], trophyXp: {} }));

afterEach(cleanup);

const today = localDate(new Date());
const barcode = '5449000000996';
const chips: Product = {
  barcode,
  draft: { ...emptyFoodDraft, name: 'Chips', kcal: '530', proteinG: '6', carbsG: '53', fatG: '33', portionQty: '40' },
};
const mine = { ...rice, id: 'mine-1', name: 'My chips', source: 'mine' as const, barcode };
const lunch = `/add/${today}/lunch`;

async function typeBarcode(code: string) {
  await heading('Lunch');
  press('Scan barcode');
  type('Or type the number under the bars', code);
  press('Find product');
}

test('a product found online is checked, saved with its barcode, and logged', async () => {
  const storage = fakeStorage(saved);
  open(storage, lunch, { ...noProducts, find: async () => chips });
  await typeBarcode(barcode);
  await heading('Check the label');
  press('Save food');
  await heading('Amount');
  expect(storage.putFood.mock.calls[0]![0]).toMatchObject({ name: 'Chips', barcode, source: 'mine' });
  expect(screen.getByText('212 kcal')).toBeTruthy();
  press('Add to lunch');
  await heading('Diary');
});

test('a product saved before opens without asking online', async () => {
  const find = vi.fn(noProducts.find);
  open(fakeStorage(saved, { foods: [mine] }), lunch, { ...noProducts, find });
  await typeBarcode(barcode);
  await heading('Amount');
  expect(screen.getByText('My chips')).toBeTruthy();
  expect(find).not.toHaveBeenCalled();
});

test('an unknown product is typed once and keeps its barcode', async () => {
  const storage = fakeStorage(saved);
  open(storage, lunch, { ...noProducts, find: async () => null });
  await typeBarcode(barcode);
  await heading('New food');
  type('Name', 'Local biscuits');
  type('Calories', '450');
  press('Save food');
  await heading('Amount');
  expect(storage.putFood.mock.calls[0]![0].barcode).toBe(barcode);
});

test('without internet it says so, and the label can still be typed', async () => {
  open(fakeStorage(saved), lunch);
  await typeBarcode(barcode);
  expect((await screen.findByRole('alert')).textContent).toMatch(/didn’t answer/);
  press('Type the label');
  await heading('New food');
});

test('a mistyped barcode is caught before asking', async () => {
  const find = vi.fn(noProducts.find);
  open(fakeStorage(saved), lunch, { ...noProducts, find });
  await typeBarcode('5449000000997');
  expect(screen.getByText(/doesn’t look right/)).toBeTruthy();
  expect(find).not.toHaveBeenCalled();
});

test('an answer that comes after leaving the scanner is ignored', async () => {
  let answer = (_: Product) => {};
  open(fakeStorage(saved), lunch, { ...noProducts, find: () => new Promise((resolve) => (answer = resolve)) });
  await typeBarcode(barcode);
  press(/Back/);
  answer(chips);
  await new Promise((resolve) => setTimeout(resolve));
  await heading('Lunch');
});

test('online search starts with the words already typed, and going back keeps the results', async () => {
  const search = vi.fn(async () => [chips, { barcode: '96385074', draft: { ...emptyFoodDraft, name: 'Mystery bar' } }]);
  open(fakeStorage(saved), lunch, { ...noProducts, search });
  await heading('Lunch');
  type('Search foods', 'chips');
  press('Search online');
  await screen.findByRole('button', { name: /^Chips.*530 kcal/ });
  press(/^Mystery bar.*calories missing/);
  await heading('Check the label');
  expect(screen.getByText(/has no calories/)).toBeTruthy();
  press(/Back/);
  expect(screen.getByRole('button', { name: /^Chips/ })).toBeTruthy();
  expect(search.mock.calls).toEqual([['chips']]);
});

test('a busy search says so and can be tried again', async () => {
  const search = vi.fn(noProducts.search);
  open(fakeStorage(saved), lunch, { ...noProducts, search });
  await heading('Lunch');
  press('Search online');
  expect(search).not.toHaveBeenCalled();
  type('Search packaged foods', 'milk');
  press('Search');
  expect((await screen.findByRole('alert')).textContent).toMatch(/may be busy/);
  search.mockResolvedValueOnce([]);
  press('Search');
  expect(await screen.findByText(/Nothing found/)).toBeTruthy();
});

test('warns when a label’s numbers don’t fit together', async () => {
  open(fakeStorage(saved), lunch, {
    ...noProducts,
    find: async () => ({ ...chips, draft: { ...chips.draft, kcal: '53' } }),
  });
  await typeBarcode(barcode);
  await heading('Check the label');
  expect(screen.getByText(/don’t fit/)).toBeTruthy();
  type('Calories', '530');
  expect(screen.queryByText(/don’t fit/)).toBeNull();
});

test('correcting a saved product keeps its barcode', async () => {
  const storage = fakeStorage(saved, { foods: [mine] });
  open(storage, '/foods');
  await heading('My foods');
  press(/^My chips/);
  type('Calories', '500');
  press('Save food');
  await heading('My foods');
  expect(storage.putFood.mock.calls[0]![0]).toMatchObject({ id: 'mine-1', barcode });
});
