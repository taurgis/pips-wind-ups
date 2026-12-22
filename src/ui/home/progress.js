/**
 * @file What the start screen, the rooms and the shelf show, worked out from the
 * levels and the solved level numbers. No DOM.
 */

import { LEVELS_PER_SET, SETS_PER_PAGE, SET_COUNT, levelAt, setOf } from '../../shared/campaign.js';

/** @typedef {{ id: number, state: 'done'|'open'|'locked' }} Slot */

/** The first level that is not solved, or the first of all when every one is. */
export function nextLevel(levels, solved) {
  return (levels.find((level) => !solved.includes(level.id)) ?? levels[0]).id;
}

/** @param {number} id @returns {number} the set of a level, kept within the game */
export const setOfLevel = (id) => Math.min(SET_COUNT, Math.max(1, setOf(id)));

/**
 * The levels of each set. A solved level can always be played again; the
 * next one opens when the one before it is solved. A level that does not exist
 * yet stays locked.
 *
 * @param {{ id: number }[]} levels in playing order
 * @param {number[]} solved
 * @returns {Slot[][]}
 */
export function setSlots(levels, solved) {
  const slot = (id) => {
    const index = levels.findIndex((level) => level.id === id);
    if (index < 0) return { id, state: 'locked' };
    if (solved.includes(id)) return { id, state: 'done' };
    const reached = index === 0 || solved.includes(levels[index - 1].id);
    return { id, state: reached ? 'open' : 'locked' };
  };
  return Array.from({ length: SET_COUNT }, (_, set) =>
    Array.from({ length: LEVELS_PER_SET }, (__, place) => slot(levelAt(set + 1, place))));
}

/**
 * The places of one page of the shelf, also for levels that do not exist yet.
 *
 * @param {import('../../contracts.js').ShelfEntry[]} shelf
 * @returns {import('../../contracts.js').ShelfEntry[]}
 */
export function shelfPlaces(shelf) {
  return Array.from({ length: SETS_PER_PAGE * LEVELS_PER_SET }, (_, i) => shelf.find((entry) => entry.level === i + 1)
    ?? { level: i + 1, kind: 'robot', color: 0, unlocked: false });
}
