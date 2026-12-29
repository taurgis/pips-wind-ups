/** @file Register the service worker, which makes the game work offline. */

import { startUpdates } from 'pips-engine/platform/shell.js';

/**
 * @param {{ onUpdateReady?: () => void, canApply?: () => boolean }} [options]
 *   `canApply` is false while a level or a dialog is open: no reload may happen then.
 * @returns {Promise<{ applyUpdate(): void }>}
 */
export async function registerPwa(options = {}) {
  if (!('serviceWorker' in navigator)) return { applyUpdate() {} };
  const { registerSW } = await import('virtual:pwa-register');
  return startUpdates({ ...options, registerSW });
}
