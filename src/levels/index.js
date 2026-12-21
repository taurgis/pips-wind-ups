/** Every level in playing order. */

import room1 from './room-1.js';
import room2 from './room-2.js';
import room3 from './room-3.js';
import room4 from './room-4.js';
import room5 from './room-5.js';

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [...room1, ...room2, ...room3, ...room4, ...room5];

/** @param {number} id */
export function levelById(id) {
  return LEVELS.find((level) => level.id === id) ?? null;
}
