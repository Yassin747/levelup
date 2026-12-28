import '@fontsource/jersey-10';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import { applyTheme } from './config/theme';
import { App } from './ui/App';
import './ui/app.css';

applyTheme(document.documentElement);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* GitHub Pages can't redirect unknown paths to the app, so routes live after the #. */}
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
