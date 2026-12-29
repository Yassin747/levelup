import type { CSSProperties } from 'react';

const PIECES = 22;
const colors = ['gold', 'flame', 'good', 'text', 'error'];

/** Thrown up from one point and falling down again. Spread by hand-picked steps, so it always looks the same. */
const pieces = Array.from({ length: PIECES }, (_, index) => ({
  '--side': ((index * 7) % PIECES) / (PIECES - 1) - 0.5,
  '--up': 0.45 + ((index * 5) % 9) / 14,
  '--wait': `${(index % 4) * 0.05}s`,
  background: `var(--color-${colors[index % colors.length]})`,
})) as CSSProperties[];

/** One burst, centered on the place it is put in. */
export const Confetti = () => (
  <span className="confetti" aria-hidden="true">
    {pieces.map((style, index) => (
      <i key={index} style={style} />
    ))}
  </span>
);
