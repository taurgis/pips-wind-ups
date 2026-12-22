/**
 * Every level of the game in playing order, numbered without a gap: levels 1 to 40
 * in a file for each room, levels 41 to 200 in a file for each set of eight.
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
import set16 from './set-16.js';
import set17 from './set-17.js';
import set18 from './set-18.js';
import set19 from './set-19.js';
import set20 from './set-20.js';
import set21 from './set-21.js';
import set22 from './set-22.js';
import set23 from './set-23.js';
import set24 from './set-24.js';
import set25 from './set-25.js';

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  ...room1, ...room2, ...room3, ...room4, ...room5,
  ...set06, ...set07, ...set08, ...set09, ...set10,
  ...set11, ...set12, ...set13, ...set14, ...set15,
  ...set16, ...set17, ...set18, ...set19, ...set20,
  ...set21, ...set22, ...set23, ...set24, ...set25,
];

/** @param {number} id */
export function levelById(id) {
  return LEVELS.find((level) => level.id === id) ?? null;
}
