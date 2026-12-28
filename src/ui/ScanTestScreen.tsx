import { useRef, useState } from 'react';
import { BarcodeScanner } from './BarcodeScanner';
import { ScreenHeader } from './ScreenHeader';

/** Temporary: finds out whether the camera reads barcodes well on the player's phone. */
export function ScanTestScreen({ onBack }: { onBack: () => void }) {
  const [round, setRound] = useState(1);
  const [result, setResult] = useState<{ barcode: string; seconds: string } | null>(null);
  const started = useRef(performance.now());

  function again() {
    started.current = performance.now();
    setResult(null);
    setRound((current) => current + 1);
  }

  return (
    <>
      <ScreenHeader title="Camera test" onBack={onBack} />
      {result ? (
        <section className="panel goal" role="status">
          <h2>It works</h2>
          <p className="big-number">{result.barcode}</p>
          <p>Read in {result.seconds} seconds. Check it against the number under the bars.</p>
        </section>
      ) : (
        <BarcodeScanner
          key={round}
          onFound={(barcode) =>
            setResult({ barcode, seconds: ((performance.now() - started.current) / 1000).toFixed(1) })
          }
        />
      )}
      <button type="button" className="button" onClick={again}>
        {result ? 'Scan another' : 'Start again'}
      </button>
    </>
  );
}
