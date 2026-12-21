/**
 * @file Which toy a solved level puts on the shelf. It follows from the level
 * number, so the shelf needs nothing of its own in the save.
 */

const KINDS = ['robot', 'mouse', 'train'];
const COLOURS = 6;

/** @param {number} levelId */
export function shelfToy(levelId) {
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
