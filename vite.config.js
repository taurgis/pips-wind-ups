import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { privacy } from './tools/privacy/plugin.mjs';

export default defineConfig({
  base: './',
  build: {
    target: ['es2021', 'safari15'],
    sourcemap: true,
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'three', test: (id) => /node_modules[\\/]three[\\/]/.test(id) }],
        },
      },
    },
  },
  plugins: [
    // privacy.html, with only what this build does (a Sentry address or not).
    privacy(),
    VitePWA({
      // 'prompt': a new version waits; src/platform/pwa.js decides when to apply it,
      // so a child is never reloaded in the middle of a level.
      registerType: 'prompt',
      // Without this the virtual register module makes `vite dev` answer HTTP 500.
      devOptions: { enabled: true },
      includeManifestIcons: false,
      manifest: {
        // Resolved against the origin, which Pip's Pocket Forts shares: keep the folder in it.
        id: '/pips-wind-ups/',
        name: "Pip's Wind-Ups",
        short_name: 'Wind-Ups',
        lang: 'en',
        dir: 'ltr',
        description: 'A 3D toy puzzle for children. No ads, no tracking, plays offline.',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#f6e2bd',
        theme_color: '#f6e2bd',
        prefer_related_applications: false,
        // A second start shows the game that is open already.
        launch_handler: { client_mode: 'focus-existing' },
        categories: ['games', 'education', 'kids'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // What the browser shows before it installs the game (tools/brand/screenshots.mjs).
        screenshots: [
          { src: 'screenshots/level-upright.jpg', sizes: '1080x1920', type: 'image/jpeg', form_factor: 'narrow', label: 'A play mat full of wind-up toys' },
          { src: 'screenshots/start-upright.jpg', sizes: '1080x1920', type: 'image/jpeg', form_factor: 'narrow', label: 'Pip with some of the toys' },
          { src: 'screenshots/level-wide.jpg', sizes: '1920x1080', type: 'image/jpeg', form_factor: 'wide', label: 'A level at the fairground' },
          { src: 'screenshots/shelf-wide.jpg', sizes: '1920x1080', type: 'image/jpeg', form_factor: 'wide', label: 'The shelf that fills with toys' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webp,woff2,txt}'],
        // Icons, launch images and screenshots are only fetched when the game is put on the device.
        globIgnores: ['**/node_modules/**/*', '**/icons/**', '**/splash/**', '**/screenshots/**'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // The first worker takes the page that brought it. Without this that page asks the network for whatever
        // it has not loaded yet, until it is opened again, and that fails for a child who is in the car by then.
        clientsClaim: true,
        // No skipWaiting: a new version waits, the update is applied on purpose.
      },
    }),
  ],
});
