/** @file Room by number: one for each idea of the game. */

import attic from './attic.js';
import bathroom from './bathroom.js';
import garden from './garden.js';
import kitchen from './kitchen.js';
import playroom from './playroom.js';

const ROOMS = { 1: playroom, 2: bathroom, 3: kitchen, 4: garden, 5: attic };

/** @param {number} number @returns {import('../../contracts.js').Room} */
export function roomFor(number) {
  return ROOMS[number] ?? playroom;
}
