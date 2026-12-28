import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import { sharpen } from '../logic/sharpen';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

// iPhones have no barcode reader for web apps, so the app brings its own. This file is big, so
// only import it when the scanner opens.
prepareZXingModule({
  overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) },
});

export interface Reading {
  barcode: string;
  /** False when it took sharpening to read, which now and then gives a wrong number. */
  isSure: boolean;
}

/** Reads a food product's barcode from a picture, or null when there is none to be read. */
export async function readProductBarcode(picture: ImageData): Promise<Reading | null> {
  const barcode = await read(picture);
  if (barcode) return { barcode, isSure: true };
  const { data, width, height } = picture;
  const sharpened = await read(new ImageData(sharpen(data, width, height), width, height));
  return sharpened ? { barcode: sharpened, isSure: false } : null;
}

async function read(picture: ImageData): Promise<string | null> {
  const found = await readBarcodes(picture, {
    formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'],
    maxNumberOfSymbols: 1,
  });
  return found.find((barcode) => barcode.isValid)?.text ?? null;
}
