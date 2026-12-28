import { useEffect, useRef, useState } from 'react';

type Problem = 'blocked' | 'no-camera' | 'failed';

const problems: Record<Problem, string> = {
  blocked:
    'The camera is blocked. On your iPhone, open Settings, Apps, Safari, Camera, choose Ask or Allow, then try again.',
  'no-camera': 'No camera was found.',
  failed: 'The scanner didn’t start. Check your internet connection, then try again.',
};

const PAUSE_MS = 80;

function problemFrom(error: unknown): Problem {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError') return 'blocked';
  return name === 'NotFoundError' || name === 'OverconstrainedError' ? 'no-camera' : 'failed';
}

/** Shows the back camera and reports the first product barcode it can read, then stops. */
export function BarcodeScanner({ onFound }: { onFound: (barcode: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const report = useRef(onFound);
  report.current = onFound;
  const [problem, setProblem] = useState<Problem | null>(null);

  useEffect(() => {
    const view = video.current!;
    let stopped = false;
    let stream: MediaStream | undefined;

    function stop() {
      stopped = true;
      stream?.getTracks().forEach((track) => track.stop());
      view.srcObject = null;
    }

    async function scan() {
      if (!navigator.mediaDevices) throw new DOMException('No camera access', 'NotFoundError');
      const reader = import('../data/barcodeReader');
      reader.catch(() => {}); // Reported below, once the camera has answered.
      const camera = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      stream = camera;
      if (stopped) return stop();
      view.srcObject = camera;
      await view.play();
      const { readProductBarcode } = await reader;

      const canvas = document.createElement('canvas');
      const pen = canvas.getContext('2d', { willReadFrequently: true })!;
      let unsure: string | null = null;
      while (!stopped) {
        const { videoWidth: width, videoHeight: height } = view;
        if (width > 0) {
          canvas.width = width;
          canvas.height = height;
          pen.drawImage(view, 0, 0);
          const reading = await readProductBarcode(pen.getImageData(0, 0, width, height));
          if (stopped) return;
          // An unsure reading counts once two pictures in a row agree.
          if (reading && (reading.isSure || reading.barcode === unsure)) {
            stop();
            report.current(reading.barcode);
          }
          unsure = reading?.barcode ?? null;
        }
        await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
      }
    }

    scan().catch((error: unknown) => {
      if (stopped) return;
      stop();
      setProblem(problemFrom(error));
    });
    return stop;
  }, []);

  if (problem) {
    return (
      <p className="panel error" role="alert">
        {problems[problem]}
      </p>
    );
  }
  return (
    <div className="scanner">
      <video ref={video} muted playsInline aria-label="Camera" />
      <p className="hint">Hold the barcode flat, about a hand’s width away.</p>
    </div>
  );
}
