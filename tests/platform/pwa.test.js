/** This game's registration of the service worker. When a new version may apply is pips-engine's test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerPwa } from '../../src/platform/pwa.js';

test('a browser without service workers still gets an Update button that does nothing', async () => {
  const pwa = await registerPwa();
  assert.doesNotThrow(() => pwa.applyUpdate());
});
