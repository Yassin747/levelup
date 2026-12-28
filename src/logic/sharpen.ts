const STRENGTH = 4;

/**
 * Makes the edges in a camera picture (RGBA) crisper and the picture gray, so blurry barcodes can
 * be read. Each dot moves away from the average of its four neighbors.
 */
export function sharpen(pixels: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray<ArrayBuffer> {
  const gray = new Uint8ClampedArray(width * height);
  for (let i = 0; i < gray.length; i += 1) {
    gray[i] = 0.3 * pixels[i * 4]! + 0.59 * pixels[i * 4 + 1]! + 0.11 * pixels[i * 4 + 2]!;
  }
  const result = new Uint8ClampedArray(pixels.length);
  for (let i = 0; i < gray.length; i += 1) {
    const x = i % width;
    const here = gray[i]!;
    const isEdge = x === 0 || x === width - 1 || i < width || i >= width * (height - 1);
    const around = isEdge ? here : (gray[i - 1]! + gray[i + 1]! + gray[i - width]! + gray[i + width]!) / 4;
    const crisp = here + STRENGTH * (here - around);
    result[i * 4] = crisp;
    result[i * 4 + 1] = crisp;
    result[i * 4 + 2] = crisp;
    result[i * 4 + 3] = 255;
  }
  return result;
}
