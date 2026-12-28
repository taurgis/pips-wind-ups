import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { unsupportedPlugin } from 'pips-engine/page/plugin.mjs';
import { MANIFEST, OFFLINE } from './tools/manifest.mjs';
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
    // The script for old browsers, `unsupported.js`, comes from the engine with this game's name.
    unsupportedPlugin('Wind-Ups', { words: { es: { reload: 'Recargar' } }, warns: 'Wind-Ups' }),
    VitePWA({
      // 'prompt': a new version waits; src/platform/pwa.js decides when to apply it,
      // so a child is never reloaded in the middle of a level.
      registerType: 'prompt',
      // Without this the virtual register module makes `vite dev` answer HTTP 500.
      devOptions: { enabled: true },
      includeManifestIcons: false,
      // The card of the installed game and what the worker keeps (tools/manifest.mjs).
      manifest: MANIFEST,
      workbox: OFFLINE,
    }),
  ],
});
