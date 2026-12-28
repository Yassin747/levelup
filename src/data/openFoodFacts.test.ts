import { afterEach, expect, test, vi } from 'vitest';
import { openFoodFacts } from './openFoodFacts';

afterEach(() => vi.unstubAllGlobals());

function answer(body: unknown, status = 200) {
  const fetch = vi.fn(async (_url: string, _options: RequestInit) =>
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

test('finds a product by its barcode', async () => {
  const fetch = answer({ status: 1, product: { product_name: 'Chips', nutriments: { 'energy-kcal_100g': 530 } } });
  expect(await openFoodFacts.find('6221033101234')).toMatchObject({
    barcode: '6221033101234',
    draft: { name: 'Chips', kcal: '530' },
  });
  expect(fetch.mock.calls[0]![0]).toContain('/api/v2/product/6221033101234.json?');
});

test('an unknown product is null, but a busy service is an error', async () => {
  answer({ status: 0 }, 404);
  expect(await openFoodFacts.find('1')).toBeNull();
  answer('<html>busy</html>', 503);
  await expect(openFoodFacts.find('1')).rejects.toThrow();
  await expect(openFoodFacts.search('milk')).rejects.toThrow();
  answer('<html>busy</html>', 200);
  await expect(openFoodFacts.search('milk')).rejects.toThrow();
});

test('search sends the words, and skips products without a name', async () => {
  const fetch = answer({ products: [{ code: '1', product_name: 'Milk' }, { code: '2' }] });
  expect((await openFoodFacts.search('juhayna & لبن')).map((product) => product.draft.name)).toEqual(['Milk']);
  expect(new URL(fetch.mock.calls[0]![0]).searchParams.get('search_terms')).toBe('juhayna & لبن');
});
