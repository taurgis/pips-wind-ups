/**
 * @file The browser test sets `window.__PIP_TEST__` before the game loads, to
 * learn where the toys are on the screen. Without it nothing happens.
 */

/** @param {Record<string, unknown>} api */
export function attachTestHook(api) {
  window.__PIP_TEST__?.attach(api);
}
