import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

// iPhones have no barcode reader for web apps, so the app brings its own. This file is big, so
// only import it when the scanner opens.
prepareZXingModule({
  overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) },
});

/** Reads a food product's barcode from a picture, or null when there is none to be read. */
export async function readProductBarcode(picture: ImageData): Promise<string | null> {
  const found = await readBarcodes(picture, {
    formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'],
    maxNumberOfSymbols: 1,
  });
  return found.find((barcode) => barcode.isValid)?.text ?? null;
}
