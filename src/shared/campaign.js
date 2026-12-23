/**
 * @file The shape of the game: sets of eight levels, the room each set is played
 * in, and how many sets a screen shows. Pure facts.
 *
 * A set is a row of level numbers, with one shelf board. A room is the scenery,
 * and a later set may use a room again, so a set number is not a room number.
 */

export const LEVELS_PER_SET = 8;
/** Sets that the rooms screen and the shelf show at once. */
export const SETS_PER_PAGE = 5;
/**
 * Every set of the game in playing order, five to a page (docs/level-plan.md).
 * `room` is the scenery, `rhythm` the order of the mats inside the set (the level
 * tool reads it from set 6 on) and `light` which visit of the room it is: 1 is
 * by day, later visits get other light and other things on the floor.
 */
export const SETS = Object.freeze(/** @type {[room: number, rhythm: 'A'|'B', light: number][]} */ ([
  [1, 'A', 1], [2, 'B', 1], [3, 'A', 1], [4, 'B', 1], [5, 'A', 1],
  [6, 'B', 1], [1, 'A', 2], [7, 'B', 1], [2, 'A', 2], [8, 'B', 1],
  [3, 'A', 2], [9, 'B', 1], [4, 'A', 2], [6, 'B', 2], [10, 'A', 1],
  [5, 'B', 2], [7, 'A', 2], [1, 'B', 3], [9, 'A', 2], [2, 'B', 3],
  [8, 'A', 2], [3, 'B', 3], [10, 'A', 2], [4, 'B', 3], [5, 'A', 3],
]).map(([room, rhythm, light]) => Object.freeze({ room, rhythm, light })));
/**
 * The sets the screens show in a game of `levelCount` levels: whole pages, and
 * only those that have a level.
 *
 * @param {number} levelCount
 */
export const setCount = (levelCount) => Math.min(
  SETS.length, Math.ceil(levelCount / (LEVELS_PER_SET * SETS_PER_PAGE)) * SETS_PER_PAGE,
);

/** The flat colour of each room on the screens, room 1 first. `ui/home/home.css` has the same. */
export const ROOM_TONES = Object.freeze([
  '#f9d0bb', '#c3e0fb', '#fbe29c', '#cbe8b6', '#dccff5',
  '#b5e6dc', '#e9d3b2', '#f8c9dd', '#c9d0f7', '#ffd59e',
]);

/** @param {number} levelId @returns {number} from 1; past the last set for a level the game does not have */
export const setOf = (levelId) => Math.ceil(levelId / LEVELS_PER_SET);
/** @returns {number} the place of a level in its set, from 0 */
export const placeInSet = (levelId) => (levelId - 1) % LEVELS_PER_SET;
/** @returns {number} the level at a place (from 0) of a set */
export const levelAt = (set, place) => (set - 1) * LEVELS_PER_SET + place + 1;
/** @returns {number|undefined} the room of a set, or nothing for a set the game does not have */
export const roomOfSet = (set) => SETS[set - 1]?.room;
/** @returns {number|undefined} */
export const roomOf = (levelId) => roomOfSet(setOf(levelId));
/** @returns {number} which time the child comes into the room of this level, from 1 */
export const visitOf = (levelId) => SETS[setOf(levelId) - 1]?.light ?? 1;
