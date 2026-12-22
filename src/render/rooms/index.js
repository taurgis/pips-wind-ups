/** @file Room by number: one for each idea of the game. */

import attic from './attic.js';
import bathroom from './bathroom.js';
import bedroom from './bedroom.js';
import clockmaker from './clockmaker.js';
import fairground from './fairground.js';
import garden from './garden.js';
import kitchen from './kitchen.js';
import playroom from './playroom.js';
import pond from './pond.js';
import toyshop from './toyshop.js';

const ROOMS = {
  1: playroom, 2: bathroom, 3: kitchen, 4: garden, 5: attic,
  6: pond, 7: clockmaker, 8: toyshop, 9: bedroom, 10: fairground,
};

/**
 * @param {number} number
 * @param {number} [visit] 1 by day, 2 in the evening, 3 in the morning (`shared/campaign.js`)
 * @returns {import('../../contracts.js').Room}
 */
export function roomFor(number, visit = 1) {
  const room = ROOMS[number] ?? playroom;
  return room.visits[visit - 1] ?? room;
}
