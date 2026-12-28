import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, test } from 'vitest';
import { App } from './App';

afterEach(cleanup);

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

const heading = () => screen.getByRole('heading', { level: 1 }).textContent;

test('opens on Home', () => {
  renderAt('/');
  expect(heading()).toBe('Home');
});

test.each(['Diary', 'Trophies', 'Me', 'Home'])('the %s tab opens its screen', (name) => {
  renderAt(name === 'Home' ? '/me' : '/');
  const link = screen.getByRole('link', { name });
  fireEvent.click(link);
  expect(heading()).toBe(name);
  expect(link.getAttribute('aria-current')).toBe('page');
});

test('an unknown address falls back to Home', () => {
  renderAt('/nope');
  expect(heading()).toBe('Home');
});
