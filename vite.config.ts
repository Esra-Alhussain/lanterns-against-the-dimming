/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const base = '/lanterns-against-the-dimming/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2,mp3,ogg,wav}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        // Art is loaded by base name (no hash in the file name), so it is not precached.
        // It is fetched network-first and cached for offline use, so updated art always shows.
        globIgnores: ['art/**'],
        runtimeCaching: [
          {
            // A RegExp is written into sw.js as a literal. A function using `base` would not work there,
            // because the service worker file does not contain this config's variables.
            urlPattern: /\/lanterns-against-the-dimming\/art\//,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'game-art',
              networkTimeoutSeconds: 3,
              expiration: { maxEntries: 80 },
            },
          },
        ],
      },
      manifest: {
        name: 'Haunted Code: The Dimming',
        short_name: 'Haunted Code',
        description: 'A cozy lantern game that teaches your first programming ideas.',
        theme_color: '#0E1220',
        background_color: '#0E1220',
        display: 'standalone',
        orientation: 'any',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
