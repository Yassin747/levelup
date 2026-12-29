import { useLayoutEffect } from 'react';
import { colors } from '../config/theme';

/**
 * Colors the strip around the phone's clock and camera like the top of the page that is open.
 * Older iPhones take that color from the meta tag, newer ones from the page's own background.
 */
export function useTopColor(color: 'bar' | 'background') {
  useLayoutEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors[color]);
    document.documentElement.style.setProperty('--color-around', colors[color]);
  }, [color]);
}
