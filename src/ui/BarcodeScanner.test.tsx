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
  read.mockResolvedValueOnce(null).mockResolvedValue('6221033101234');
  const onFound = vi.fn();
  render(<BarcodeScanner onFound={onFound} />);
  await waitFor(() => expect(onFound).toHaveBeenCalledWith('6221033101234'));
  expect(stop).toHaveBeenCalled();
  await new Promise((resolve) => setTimeout(resolve, 200));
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
