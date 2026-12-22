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
/** The room of each set, in playing order. */
export const SET_ROOMS = Object.freeze([1, 2, 3, 4, 5]);
export const SET_COUNT = SET_ROOMS.length;

/** The flat colour of each room on the screens, room 1 first. `ui/home/home.css` has the same. */
export const ROOM_TONES = Object.freeze(['#f9d0bb', '#c3e0fb', '#fbe29c', '#cbe8b6', '#dccff5']);

/** @param {number} levelId @returns {number} from 1; past SET_COUNT for a level the game does not have */
export const setOf = (levelId) => Math.ceil(levelId / LEVELS_PER_SET);
/** @returns {number} the place of a level in its set, from 0 */
export const placeInSet = (levelId) => (levelId - 1) % LEVELS_PER_SET;
/** @returns {number} the level at a place (from 0) of a set */
export const levelAt = (set, place) => (set - 1) * LEVELS_PER_SET + place + 1;
/** @returns {number|undefined} the room of a set, or nothing for a set the game does not have */
export const roomOfSet = (set) => SET_ROOMS[set - 1];
/** @returns {number|undefined} */
export const roomOf = (levelId) => roomOfSet(setOf(levelId));
