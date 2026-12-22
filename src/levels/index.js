/**
 * Every level of the game in playing order. Numbers have no gap, so pages go live
 * in order: the package that makes a page live imports its five set files here
 * (`set-06.js` to `set-25.js`) and adds them after the sets before them. Pages 2 and 3 (levels 41 to 120) are in; `set-16.js` on are not yet.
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
import set11 from './set-11.js';
import set12 from './set-12.js';
import set13 from './set-13.js';
import set14 from './set-14.js';
import set15 from './set-15.js';

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  ...room1, ...room2, ...room3, ...room4, ...room5,
  ...set06, ...set07, ...set08, ...set09, ...set10,
  ...set11, ...set12, ...set13, ...set14, ...set15,
];

/** @param {number} id */
export function levelById(id) {
  return LEVELS.find((level) => level.id === id) ?? null;
}
