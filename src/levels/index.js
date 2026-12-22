/**
 * Every level of the game in playing order. Numbers have no gap, so pages go live
 * in order: the package that makes a page live imports its five set files here
 * (`set-06.js` to `set-25.js`) and adds them after the sets before them. Page 2
 * (levels 41 to 80) is in; `set-11.js` on are not yet.
 */

import room1 from './room-1.js';
import room2 from './room-2.js';
import room3 from './room-3.js';
import room4 from './room-4.js';
import room5 from './room-5.js';
import set06 from './set-06.js';
import set07 from './set-07.js';
import set08 from './set-08.js';
import set09 from './set-09.js';
import set10 from './set-10.js';

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  ...room1, ...room2, ...room3, ...room4, ...room5,
  ...set06, ...set07, ...set08, ...set09, ...set10,
];

/** @param {number} id */
export function levelById(id) {
  return LEVELS.find((level) => level.id === id) ?? null;
}
