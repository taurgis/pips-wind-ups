/**
 * @file Room by number. Package C3 replaces the four stand-ins.
 */

import playroom from './playroom.js';

const ROOMS = { 1: playroom, 2: playroom, 3: playroom, 4: playroom, 5: playroom };

/** @param {number} number @returns {import('../../contracts.js').Room} */
export function roomFor(number) {
  return ROOMS[number] ?? playroom;
}
