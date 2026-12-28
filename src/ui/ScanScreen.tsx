import { type FormEvent, useState } from 'react';
import type { ProductSource } from '../data/openFoodFacts';
import { fullBarcode, type Product, readBarcode } from '../logic/product';
import type { Food } from '../logic/types';
import { BarcodeScanner } from './BarcodeScanner';
import { NumberField } from './NumberField';
import { ScreenHeader } from './ScreenHeader';
import { useRequest } from './useRequest';

interface Props {
  products: ProductSource;
  myFoods: readonly Food[];
  /** The player saved this product before. */
  onKnown: (food: Food) => void;
  /** `product` is null when it has to be typed from the label. */
  onNew: (barcode: string, product: Product | null) => void;
  onBack: () => void;
}

export function ScanScreen({ products, myFoods, onKnown, onNew, onBack }: Props) {
  const [barcode, setBarcode] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [mistyped, setMistyped] = useState(false);
  const { run, state } = useRequest();

  function lookUp(code: string) {
    const known = myFoods.find((food) => food.barcode === code);
    if (known) return onKnown(known);
    setBarcode(code);
    void run(
      () => products.find(code),
      (product) => onNew(code, product),
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const code = readBarcode(typed);
    setMistyped(!code);
    if (code) lookUp(code);
  }

  return (
    <>
      <ScreenHeader title="Scan barcode" onBack={onBack} />
      {barcode && state === 'waiting' && (
        <p className="panel" role="status">
          Looking up {barcode}…
        </p>
      )}
      {barcode && state === 'failed' && (
        <>
          <p className="panel" role="alert">
            The product list didn’t answer. You may be offline, or it may be busy. You can still log this from its
            label.
          </p>
          <button type="button" className="button" onClick={() => lookUp(barcode)}>
            Try again
          </button>
          <button type="button" className="button quiet" onClick={() => onNew(barcode, null)}>
            Type the label
          </button>
        </>
      )}
      {!barcode && (
        <>
          <BarcodeScanner onFound={(code) => lookUp(fullBarcode(code))} />
          <form className="profile-form" onSubmit={submit} noValidate>
            <NumberField
              label="Or type the number under the bars"
              value={typed}
              onChange={setTyped}
              error={mistyped ? 'That number doesn’t look right. Check each digit.' : undefined}
            />
            <button type="submit" className="button">
              Find product
            </button>
          </form>
        </>
      )}
    </>
  );
}
