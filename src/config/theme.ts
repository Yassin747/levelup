/** Every color and font in the app lives here. Components use the CSS variables. */
export const colors = {
  background: '#14201a',
  bar: '#2b2418',
  night: '#101a30',
  panel: '#23342a',
  outline: '#120d0c',
  edge: '#6e583d',
  text: '#f3ead2',
  textMuted: '#c9bd9c',
  gold: '#ffc93c',
  onGold: '#2a1a06',
  field: '#18241d',
  error: '#ff9d8a',
  good: '#7ccf6a',
  flame: '#ff8f3a',
  near: '#8f8446',
} as const;

export const fonts = {
  heading: "'Jersey 10', ui-monospace, monospace",
  /** The same pixel font, so nothing jumps to another style. Arabic falls back to the phone's own. */
  body: "'Jersey 10', -apple-system, 'Segoe UI', Roboto, sans-serif",
} as const;

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export function cssVariables(): Record<string, string> {
  return Object.fromEntries([
    ...Object.entries(colors).map(([name, value]) => [`--color-${kebab(name)}`, value]),
    ...Object.entries(fonts).map(([name, value]) => [`--font-${kebab(name)}`, value]),
  ]);
}

export function applyTheme(root: HTMLElement): void {
  for (const [name, value] of Object.entries(cssVariables())) root.style.setProperty(name, value);
}
