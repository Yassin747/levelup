import { type OpenFoodFactsProduct, type Product, readProduct } from '../logic/product';

/** Where packaged products are looked up. Both throw when there is no internet or the service is busy. */
export interface ProductSource {
  /** Null when nobody has added the product yet. */
  find(barcode: string): Promise<Product | null>;
  search(words: string): Promise<Product[]>;
}

const SITE = 'https://world.openfoodfacts.org';
const FIELDS =
  'code,product_name,product_name_en,product_name_ar,brands,product_quantity,product_quantity_unit,' +
  'serving_quantity,serving_quantity_unit,nutriments';
const WAIT_MS = 15_000;
const MOST_RESULTS = 24;

const ask = (path: string, query: Record<string, string>) =>
  fetch(`${SITE}${path}?${new URLSearchParams(query)}`, {
    signal: AbortSignal.timeout(WAIT_MS),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });

/**
 * Open Food Facts allows 15 product lookups and 10 searches a minute, so ask only when the player
 * taps, and never retry automatically. https://openfoodfacts.github.io/openfoodfacts-server/api/
 */
export const openFoodFacts: ProductSource = {
  async find(barcode) {
    const response = await ask(`/api/v2/product/${encodeURIComponent(barcode)}.json`, { fields: FIELDS });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Open Food Facts answered ${response.status}`);
    const { product }: { product?: OpenFoodFactsProduct } = await response.json();
    return product ? readProduct({ ...product, code: barcode }) : null;
  },

  async search(words) {
    const response = await ask('/cgi/search.pl', {
      search_terms: words,
      search_simple: '1',
      action: 'process',
      json: '1',
      page_size: String(MOST_RESULTS),
      fields: FIELDS,
    });
    if (!response.ok) throw new Error(`Open Food Facts answered ${response.status}`);
    // When it is busy, it can answer with a web page, which fails here.
    const { products }: { products: OpenFoodFactsProduct[] } = await response.json();
    return products.map(readProduct).filter((product) => product !== null && product.draft.name !== '') as Product[];
  },
};
