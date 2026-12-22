/**
 * @file Which toy a solved level puts on the shelf. It follows from the level
 * number, so the shelf needs nothing of its own in the save.
 */

import { placeInSet, roomOf } from '../shared/campaign.js';

const KINDS = ['robot', 'mouse', 'train'];
/** The shape each later room brings; the playroom has none of its own. */
const ROOM_KINDS = { 2: 'duck', 3: 'teapot', 4: 'ladybird', 5: 'horse' };
const COLOURS = 6;
/** Places on a room's board (0 to 7) that hold its own toy, so it leads and ends the row. */
const OWN_PLACES = [0, 2, 4, 6, 7];

/** @param {number} levelId */
export function shelfToy(levelId) {
  const room = roomOf(levelId);
  const own = OWN_PLACES.indexOf(placeInSet(levelId));
  // Every copy of a room's toy gets its own colour.
  if (ROOM_KINDS[room] && own >= 0) return { kind: ROOM_KINDS[room], color: (own + room) % COLOURS };
  return { kind: KINDS[(levelId - 1) % KINDS.length], color: (levelId - 1) % COLOURS };
}

/**
 * @param {{ id: number }[]} levels
 * @param {number[]} solved
 * @returns {import('../contracts.js').ShelfEntry[]}
 */
export function shelfEntries(levels, solved) {
  return levels.map(({ id }) => ({ level: id, ...shelfToy(id), unlocked: solved.includes(id) }));
}
