import { emptyFoodDraft, type FoodDraft } from './foodForm';

/** A packaged product from the online database, not checked by the player yet. */
export interface Product {
  barcode: string;
  /** The food form, filled in as far as the database goes. */
  draft: FoodDraft;
}

/** The parts of an Open Food Facts product the app asks for. Volunteers fill it in, so any may be missing. */
export interface OpenFoodFactsProduct {
  code?: string;
  product_name?: string;
  product_name_en?: string;
  product_name_ar?: string;
  brands?: string;
  product_quantity?: number | string;
  product_quantity_unit?: string;
  serving_quantity?: number | string;
  serving_quantity_unit?: string;
  nutriments?: Record<string, number | string | undefined>;
}

const KJ_PER_KCAL = 4.184;
/** Above this, the whole pack is unlikely to be one portion. */
const SINGLE_PACK_MAX = 150;

function amount(value: number | string | undefined): number | null {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number) && number >= 0 ? number : null;
}

const text = (value: number | null) => (value === null ? '' : String(Math.round(value * 10) / 10));

function nameOf(product: OpenFoodFactsProduct): string {
  const names = [product.product_name_en, product.product_name, product.product_name_ar];
  const name = names.map((entry) => entry?.trim()).find(Boolean) ?? '';
  const brand = product.brands?.split(',')[0]?.trim() ?? '';
  if (!brand || name.toLowerCase().includes(brand.toLowerCase())) return name;
  return name ? `${name} (${brand})` : brand;
}

export function readProduct(product: OpenFoodFactsProduct): Product | null {
  if (!product.code) return null;
  const found = product.nutriments ?? {};
  const energy = (per: '100g' | 'serving') => {
    const kj = amount(found[`energy_${per}`]);
    return amount(found[`energy-kcal_${per}`]) ?? (kj === null ? null : kj / KJ_PER_KCAL);
  };
  const per = energy('100g') === null && energy('serving') !== null ? 'serving' : '100g';

  const isLiquid = [product.product_quantity_unit, product.serving_quantity_unit].includes('ml');
  const pack = amount(product.product_quantity);
  const portion = pack && pack <= SINGLE_PACK_MAX ? pack : (amount(product.serving_quantity) ?? 0);

  return {
    barcode: fullBarcode(product.code),
    draft: {
      ...emptyFoodDraft,
      name: nameOf(product),
      basis: per === 'serving' ? 'serving' : isLiquid ? 'ml' : 'g',
      kcal: text(energy(per)),
      proteinG: text(amount(found[`proteins_${per}`])),
      carbsG: text(amount(found[`carbohydrates_${per}`])),
      fatG: text(amount(found[`fat_${per}`])),
      portionQty: portion > 0 ? text(portion) : '',
    },
  };
}

/** American 12-digit barcodes are the same as 13-digit ones that start with 0. */
export const fullBarcode = (barcode: string) => (barcode.length === 12 ? `0${barcode}` : barcode);

/** Reads a typed barcode. The last digit is a check on the others, so most typing mistakes give null. */
export function readBarcode(typed: string): string | null {
  const digits = typed
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\s-]/g, '');
  if (!/^(\d{8}|\d{12,13})$/.test(digits)) return null;
  const sum = [...digits].reverse().reduce((total, digit, index) => total + Number(digit) * (index % 2 ? 3 : 1), 0);
  return sum % 10 === 0 ? fullBarcode(digits) : null;
}
