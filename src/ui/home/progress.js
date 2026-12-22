/**
 * @file What the start screen, the rooms and the shelf show, worked out from the
 * levels and the solved level numbers. No DOM.
 */

const ROOM_COUNT = 5;
const PER_ROOM = 8;
const PLACES = ROOM_COUNT * PER_ROOM;

/** @typedef {{ id: number, state: 'done'|'open'|'locked' }} Slot */

/** Play goes on at the first level that is not solved, or starts over after the last. */
export function nextLevel(levels, solved) {
  return (levels.find((level) => !solved.includes(level.id)) ?? levels[0]).id;
}

/** @param {number} id @returns {number} 1 to 5 */
export const roomOfLevel = (id) => Math.min(ROOM_COUNT, Math.max(1, Math.ceil(id / PER_ROOM)));

/**
 * Five rooms of eight levels. A solved level can always be played again; the
 * next one opens when the one before it is solved. A level that does not exist
 * yet stays locked.
 *
 * @param {{ id: number }[]} levels in playing order
 * @param {number[]} solved
 * @returns {Slot[][]}
 */
export function roomSlots(levels, solved) {
  const slot = (id) => {
    const index = levels.findIndex((level) => level.id === id);
    if (index < 0) return { id, state: 'locked' };
    if (solved.includes(id)) return { id, state: 'done' };
    const reached = index === 0 || solved.includes(levels[index - 1].id);
    return { id, state: reached ? 'open' : 'locked' };
  };
  return Array.from({ length: ROOM_COUNT }, (_, room) =>
    Array.from({ length: PER_ROOM }, (__, n) => slot(room * PER_ROOM + n + 1)));
}

/**
 * The forty places of the shelf, also for levels that do not exist yet.
 *
 * @param {import('../../contracts.js').ShelfEntry[]} shelf
 * @returns {import('../../contracts.js').ShelfEntry[]}
 */
export function shelfPlaces(shelf) {
  return Array.from({ length: PLACES }, (_, i) => shelf.find((entry) => entry.level === i + 1)
    ?? { level: i + 1, kind: 'robot', color: 0, unlocked: false });
}
