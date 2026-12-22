/**
 * @file A short buzz in the hand, where the browser can give one: Android phones
 * can, an iPhone or iPad never does.
 */

/**
 * @param {number} ms
 * @param {{ vibrate?(ms: number): unknown }} [nav]
 */
export function buzz(ms, nav = globalThis.navigator) {
  try {
    nav?.vibrate?.(ms);
  } catch {
    // Some embedded views refuse. A buzz that does not come is no loss.
  }
}
