/**
 * @file What the rules know about each kind of toy. Its shape and colour are in
 * render/toys/, which a test holds to the same length.
 *
 * A kind has the facts of PLAIN unless FACTS says otherwise. A new fact gets its
 * usual value in PLAIN, and a kind that differs gets a line in FACTS.
 */

/** `length`: how many cells the toy covers, from `at` the way it faces. */
const PLAIN = Object.freeze({ length: 1 });

const toy = (own) => Object.freeze({ ...PLAIN, ...own });

const FACTS = Object.freeze({
  train: toy({ length: 2 }),
});

const factsOf = (kind) => FACTS[kind] ?? PLAIN;

/** @param {string} kind */
export const lengthOf = (kind) => factsOf(kind).length;
