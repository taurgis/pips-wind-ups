/**
 * @file What the rules know about each kind of toy. Its shape and colour are in
 * render/toys/, which a test holds to the same length.
 *
 * A kind has the facts of PLAIN unless FACTS says otherwise. A new fact gets its
 * usual value in PLAIN, and a kind that differs gets a line in FACTS.
 */

/**
 * `length`: how many cells the toy covers, from `at` the way it faces.
 * `jumps`: it drives to every second tile and skips the ones in between.
 * `wakesAll`: the moment it leaves, every sleeper on the mat wakes.
 * `lulls`: it wakes nobody, and puts the awake toys it passes to sleep.
 */
const PLAIN = Object.freeze({ length: 1, jumps: false, wakesAll: false, lulls: false });

const toy = (own) => Object.freeze({ ...PLAIN, ...own });

const FACTS = Object.freeze({
  train: toy({ length: 2 }),
  frog: toy({ jumps: true }),
  clock: toy({ wakesAll: true }),
  music: toy({ lulls: true }),
});

const factsOf = (kind) => FACTS[kind] ?? PLAIN;

/** @param {string} kind */
export const lengthOf = (kind) => factsOf(kind).length;
/** @param {string} kind */
export const jumps = (kind) => factsOf(kind).jumps;
/** @param {string} kind */
export const wakesAll = (kind) => factsOf(kind).wakesAll;
/** @param {string} kind */
export const lulls = (kind) => factsOf(kind).lulls;
