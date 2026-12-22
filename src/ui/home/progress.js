/**
 * @file What the start screen, the rooms and the toys from before show, worked out from the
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
 * The forty places of the toys from before, in five sets: a place without a toy
 * stays empty.
 *
 * @param {import('../../contracts.js').ShelfPage['before']} before
 * @returns {(import('../../contracts.js').ShelfPage['before'][number] | null)[][]}
 */
export function beforeSets(before) {
  return Array.from({ length: SETS_PER_PAGE }, (_, set) => Array.from(
    { length: LEVELS_PER_SET },
    (__, place) => before.find((toy) => toy.level === levelAt(set + 1, place)) ?? null,
  ));
}
