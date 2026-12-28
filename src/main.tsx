import '@fontsource/jersey-10';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import { applyTheme } from './config/theme';
import { createDexieStorage } from './data/dexieStorage';
import { App } from './ui/App';
import './ui/app.css';

applyTheme(document.documentElement);

// Ask the phone not to clear saved data when it runs low on space.
void navigator.storage?.persist?.();

const storage = createDexieStorage();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* GitHub Pages can't redirect unknown paths to the app, so routes live after the #. */}
    <HashRouter>
      <App storage={storage} />
    </HashRouter>
  </StrictMode>,
);
