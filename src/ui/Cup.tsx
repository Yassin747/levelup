import type { Tier } from '../config/trophies';

/** l light, m main, d dark, s shadow, k the base, b its lighter edge. */
const rows = [
  '...lllllllllll....',
  '.mmmmmmmmmmmddmmm.',
  'mm.dmllmmmmmdds.dd',
  'm..dmllmmlmmdds..d',
  'm..dmllmlllmdds..d',
  'mm.dmllmmlmmdds.dd',
  '.mmdmmlmmmmmddsdd.',
  '...ddmmmmmmdds....',
  '....dmmmmmmds.....',
  '.....dmmmmds......',
  '.......mmd........',
  '......dddds.......',
  '.......mmd........',
  '......mmmdd.......',
  '....mmmmmdddd.....',
  '...bbbbbbbbbbb....',
  '...kkkkmmdkkkk....',
  '...kkkkkkkkkkk....',
];

const metals: Record<Tier | 'locked', Record<string, string>> = {
  bronze: { l: '#ffd9b0', m: '#e39a5c', d: '#b0673a', s: '#6d3a20' },
  silver: { l: '#ffffff', m: '#cfdbe0', d: '#94a6b0', s: '#566570' },
  gold: { l: '#fff3b0', m: '#ffd54a', d: '#e8a21d', s: '#a8650f' },
  platinum: { l: '#ffffff', m: '#c9b8ff', d: '#8f7be0', s: '#4f3f96' },
  locked: { l: '#4a5a50', m: '#3d4b43', d: '#334039', s: '#28332d' },
};
const base = { k: '#3b2a1c', b: '#6e583d' };

export function Cup({ tier, size = 2 }: { tier: Tier | 'locked'; size?: number }) {
  const colors: Record<string, string> = { ...base, ...metals[tier] };
  return (
    <svg
      viewBox="0 0 18 18"
      width={18 * size}
      height={18 * size}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="cup"
    >
      {rows.flatMap((row, y) =>
        [...row].map((tone, x) =>
          tone === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={colors[tone]} />,
        ),
      )}
    </svg>
  );
}
