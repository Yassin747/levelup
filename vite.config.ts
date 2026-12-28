import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import { colors } from './src/config/theme.ts';

export default defineConfig({
  // GitHub Pages serves the app from /levelup/, not from the root.
  base: '/levelup/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,png,woff2}'] },
      manifest: {
        name: 'LevelUp',
        short_name: 'LevelUp',
        description: 'A calorie and habit tracker that plays like a game.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: colors.background,
        theme_color: colors.bar,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'jsdom' },
});
