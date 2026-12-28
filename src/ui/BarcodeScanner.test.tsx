import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { BarcodeScanner } from './BarcodeScanner';

const read = vi.hoisted(() => vi.fn());
vi.mock('../data/barcodeReader', () => ({ readProductBarcode: read }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'mediaDevices');
});

const sure = (barcode: string) => ({ barcode, isSure: true });
const unsure = (barcode: string) => ({ barcode, isSure: false });

function useCamera(getUserMedia: () => Promise<unknown>) {
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
}

function fakeCamera() {
  const stop = vi.fn();
  useCamera(async () => ({ getTracks: () => [{ stop }] }));
  vi.spyOn(HTMLVideoElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLVideoElement.prototype, 'videoWidth', 'get').mockReturnValue(640);
  vi.spyOn(HTMLVideoElement.prototype, 'videoHeight', 'get').mockReturnValue(480);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: () => {},
    getImageData: () => ({}),
  } as never);
  return stop;
}

test('reports a barcode once and turns the camera off', async () => {
  const stop = fakeCamera();
  read.mockResolvedValueOnce(null).mockResolvedValue(sure('6221033101234'));
  const onFound = vi.fn();
  render(<BarcodeScanner onFound={onFound} />);
  await waitFor(() => expect(onFound).toHaveBeenCalledWith('6221033101234'));
  expect(stop).toHaveBeenCalled();
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(onFound).toHaveBeenCalledTimes(1);
});

test('an unsure reading needs two pictures in a row that agree', async () => {
  fakeCamera();
  read
    .mockResolvedValueOnce(unsure('1'))
    .mockResolvedValueOnce(unsure('2'))
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(unsure('2'))
    .mockResolvedValue(unsure('3'));
  const onFound = vi.fn();
  render(<BarcodeScanner onFound={onFound} />);
  await waitFor(() => expect(onFound).toHaveBeenCalledWith('3'));
  expect(onFound).toHaveBeenCalledTimes(1);
});

test('turns the camera off when the screen is left', async () => {
  const stop = fakeCamera();
  read.mockResolvedValue(null);
  const { unmount } = render(<BarcodeScanner onFound={() => {}} />);
  await waitFor(() => expect(read).toHaveBeenCalled());
  unmount();
  expect(stop).toHaveBeenCalled();
});

test.each([
  ['NotAllowedError', /blocked/],
  ['NotFoundError', /No camera/],
  ['AbortError', /didn’t start/],
])('%s explains what to do', async (name, message) => {
  useCamera(() => Promise.reject(new DOMException('', name)));
  render(<BarcodeScanner onFound={() => {}} />);
  expect((await screen.findByRole('alert')).textContent).toMatch(message);
});
