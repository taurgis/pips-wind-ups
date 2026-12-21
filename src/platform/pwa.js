/**
 * @file STUB for package A3: register the service worker.
 * A3 applies updates only while the app is hidden and no level is open.
 */

/**
 * @param {{ onUpdateReady?: () => void, canApply?: () => boolean }} [options]
 *   `canApply` is false while a level is open: no reload may happen then.
 * @returns {Promise<{ applyUpdate(): void }>}
 */
export async function registerPwa({ onUpdateReady } = {}) {
  if (!('serviceWorker' in navigator)) return { applyUpdate() {} };
  const { registerSW } = await import('virtual:pwa-register');
  const update = registerSW({ onNeedRefresh: () => onUpdateReady?.() });
  return { applyUpdate: () => update(true) };
}
