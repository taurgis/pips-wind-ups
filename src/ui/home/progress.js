/**
 * @file What the start screen, the rooms and the toys from before show, worked out from the
 * levels, the solved level numbers and the shelf. No DOM.
 */

import { LEVELS_PER_SET, SETS_PER_PAGE, levelAt, setCount, setOf } from '../../shared/campaign.js';

/** @typedef {{ id: number, state: 'done'|'open'|'locked' }} Slot */

/**
 * The unsolved mats that can be played (docs/fun-plan.md, F4). A level is open
 * when at most one level before it is unsolved, and the first level of its set
 * is solved, or it is that first level: the first of a set cannot be passed over.
 * So there are never more than two, and with any level unsolved at least one.
 *
 * @param {{ id: number }[]} levels in playing order
 * @param {number[]} solved
 * @returns {number[]} in playing order
 *
 * @internal
 */
export function openLevels(levels, solved) {
  const done = new Set(solved);
  return levels.filter((level) => !done.has(level.id)).slice(0, 2).map((level) => level.id).filter((id) => {
    const first = levelAt(setOf(id), 0);
    return id === first || done.has(first);
  });
}

/**
 * The two mats to choose from. `next` is what Play and the large button open:
 * the first unsolved level after the highest solved one if that is open, else
 * the first unsolved level, so a mat that was passed over does not come back by
 * itself. `other` is the second open mat. Both are null when there is none.
 *
 * @param {{ id: number }[]} levels in playing order
 * @param {number[]} solved
 * @returns {{ next: number|null, other: number|null }}
 */
export function chooseMats(levels, solved) {
  const done = new Set(solved);
  const open = openLevels(levels, solved);
  let highest = -1;
  levels.forEach((level, i) => {
    if (done.has(level.id)) highest = i;
  });
  const beyond = levels[highest + 1]?.id;
  const next = open.includes(beyond) ? beyond : open[0] ?? null;
  return { next, other: open.find((id) => id !== next) ?? null };
}

/** What Play opens: the next mat, or the first level of all when every one is solved. */
export const nextLevel = (levels, solved) => chooseMats(levels, solved).next ?? levels[0].id;

/**
 * @param {{ id: number }[]} levels
 * @param {number} id
 * @returns {number} the set of a level, kept within the sets the screens show
 */
export const setOfLevel = (levels, id) => Math.min(setCount(levels.length), Math.max(1, setOf(id)));

/**
 * The levels of each set, of every page that has a level. A solved level can always be played again; which of
 * the others is open says `openLevels`. A level that does not exist yet stays
 * locked.
 *
 * @param {{ id: number }[]} levels in playing order
 * @param {number[]} solved
 * @returns {Slot[][]}
 */
export function setSlots(levels, solved) {
  const open = openLevels(levels, solved);
  /** @type {(id: number) => Slot} */
  const slot = (id) => {
    if (!levels.some((level) => level.id === id)) return { id, state: 'locked' };
    if (solved.includes(id)) return { id, state: 'done' };
    return { id, state: open.includes(id) ? 'open' : 'locked' };
  };
  return Array.from({ length: setCount(levels.length) }, (_, set) =>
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

/** Who keeps Pip company before there is anything of the child's own. */
const STARTERS = Object.freeze([
  { key: 'start:robot', kind: 'robot', color: 0 },
  { key: 'start:mouse', kind: 'mouse', color: 1 },
  { key: 'start:train', kind: 'train', color: 2 },
]);
const BESIDE_PIP = 3;

/**
 * The three toys beside Pip: the last ones on the shelf, the one earned last in
 * front, then toys from before, then a robot, a mouse and a train of which the
 * child has none yet. The save keeps no order between rooms and moments, so
 * after the newest come the moments and then the rooms, each last first.
 *
 * @param {import('../../contracts.js').ShelfPage} shelf
 * @returns {import('../../contracts.js').FrontToy[]}
 */
export function frontToys({ rooms, moments, before, newest }) {
  const earned = [...rooms, ...moments].reverse();
  const last = earned.find((toy) => toy.key === newest);
  const own = [...(last ? [last] : []), ...earned.filter((toy) => toy !== last), ...[...before].reverse()]
    .slice(0, BESIDE_PIP);
  const company = STARTERS.filter((starter) => !own.some((toy) => toy.kind === starter.kind));
  return [...own, ...company].slice(0, BESIDE_PIP)
    .map(({ key, kind, color, finish }) => ({ key, kind, color, ...(finish && { finish }) }));
}
