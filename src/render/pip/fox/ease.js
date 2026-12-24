/** @file Smooth from 0 to 1, flat at both ends. */

export function ease(/** @type {number} */ k) {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
}
