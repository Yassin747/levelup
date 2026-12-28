import { type FormEvent, useEffect, useState } from 'react';
import type { ProductSource } from '../data/openFoodFacts';
import type { Product } from '../logic/product';
import { ScreenHeader } from './ScreenHeader';
import { useRequest } from './useRequest';

/** An answered search. Kept while the player looks at a product, so going back doesn't ask again. */
export interface OnlineSearch {
  words: string;
  results: Product[];
}

interface Props {
  products: ProductSource;
  startingQuery: string;
  last: OnlineSearch | null;
  onAnswer: (search: OnlineSearch | null) => void;
  onPick: (product: Product) => void;
  onBack: () => void;
}

const basisLabels = { g: 'per 100 g', ml: 'per 100 ml', serving: 'per serving' };

export function OnlineSearchScreen({ products, startingQuery, last, onAnswer, onPick, onBack }: Props) {
  const [query, setQuery] = useState(last?.words ?? startingQuery);
  const results = last?.results;
  const { run, state } = useRequest();

  function search() {
    const words = query.trim();
    if (!words) return;
    onAnswer(null);
    void run(
      () => products.search(words),
      (found) => onAnswer({ words, results: found }),
    );
  }

  // Opening this screen with words already typed is the tap that asks for the search.
  useEffect(() => {
    if (!last) search();
  }, []);

  return (
    <>
      <ScreenHeader title="Search online" onBack={onBack} />
      <form
        className="online-search"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          search();
        }}
      >
        <div className="number-input">
          <input
            type="search"
            dir="auto"
            aria-label="Search packaged foods"
            placeholder="Brand and product"
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <button type="submit" className="button" disabled={state === 'waiting'}>
          Search
        </button>
      </form>
      {state === 'waiting' && (
        <p className="panel" role="status">
          Searching…
        </p>
      )}
      {state === 'failed' && (
        <p className="panel" role="alert">
          The search didn’t answer. You may be offline, or it may be busy, which happens often. Try again in a minute,
          scan the barcode, or go back and use New food or Quick add.
        </p>
      )}
      {results?.length === 0 && (
        <p className="panel">Nothing found. Try fewer words, or go back and add it from its label with New food.</p>
      )}
      {results && results.length > 0 && (
        <ul className="panel food-list">
          {results.map((product) => (
            <li key={product.barcode}>
              <button type="button" className="food-row" onClick={() => onPick(product)}>
                <span className="food-name">
                  <span dir="auto">{product.draft.name}</span>
                  <span className="hint">
                    {product.draft.kcal ? basisLabels[product.draft.basis] : 'calories missing'}
                  </span>
                </span>
                {product.draft.kcal && (
                  <span className="food-kcal">{Math.round(Number(product.draft.kcal))} kcal</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
