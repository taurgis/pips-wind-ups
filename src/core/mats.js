/**
 * @file A mat that a child made (docs/fun-plan.md, F6): what it may hold, how a
 * toy on it turns, and what of a stored one can be used. No DOM and no chance.
 */

import { cellsOf, compile, DIRS } from './rules.js';
import { lengthOf } from './toys.js';

/** @typedef {import('../contracts-mats.js').Mat} Mat */
/** @typedef {import('../contracts.js').ToyDef} ToyDef */

/** How many mats are kept. */
export const MAT_PLACES = 6;
/** Columns and rows. */
export const MAT_SIZES = Object.freeze([Object.freeze([4, 5]), Object.freeze([5, 6])]);
export const MAT_KINDS = Object.freeze(['robot', 'mouse', 'train']);
export const MOST_MAT_TOYS = 10;
export const MOST_MAT_SLEEPERS = 3;
/** How many colours `ToyDef.color` can name (`TOY_COLOURS` in render/toys/palette.js). */
export const MAT_COLOURS = 6;
/** @internal The ways a toy faces, in the order it turns: a quarter to the right each time. */
export const MAT_TURNS = Object.freeze(/** @type {const} */ (['U', 'R', 'D', 'L']));

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Only what is known, in a fixed order; null when the toy is none that a child can put down.
 * @returns {ToyDef | null}
 */
function cleanToy(input) {
  if (!isObject(input)) return null;
  const { kind, at, dir, color, sleep } = input;
  if (!MAT_KINDS.includes(kind) || !MAT_TURNS.includes(dir)) return null;
  if (!Array.isArray(at) || at.length !== 2 || !Number.isInteger(at[0]) || !Number.isInteger(at[1])) return null;
  // A second nightcap, or anything else, would change the puzzle.
  if (sleep !== undefined && sleep !== 1) return null;
  const toy = /** @type {ToyDef} */ ({ kind, at: [at[0], at[1]], dir });
  if (Number.isInteger(color) && color >= 0 && color < MAT_COLOURS) toy.color = color;
  if (sleep) toy.sleep = sleep;
  return toy;
}

/**
 * Any value in, a mat that can be played out, or null: also for a mat without a
 * toy. A mat that cannot be solved is a mat.
 * @returns {Mat | null}
 */
export function cleanMat(input) {
  if (!isObject(input)) return null;
  const { cols, rows, toys } = input;
  if (!MAT_SIZES.some(([c, r]) => c === cols && r === rows)) return null;
  // The length first: a backup file can hold anything, however large.
  if (!Array.isArray(toys) || toys.length < 1 || toys.length > MOST_MAT_TOYS) return null;
  const clean = Array.from(toys, cleanToy);
  if (clean.includes(null) || clean.filter((toy) => toy.sleep).length > MOST_MAT_SLEEPERS) return null;
  const mat = { cols, rows, toys: clean };
  return compile(mat).problems.length ? null : mat;
}

/** The mat with `toy` in the place of toy `i`. */
export const withToy = (mat, i, toy) => ({ ...mat, toys: mat.toys.map((other, j) => (j === i ? toy : other)) });

/**
 * Toy `i` after it has turned once. A train keeps to the top left tile it covers,
 * and moves a tile back where it would not fit; a way it cannot face at all is
 * passed over. It can always face the other way on its own two tiles.
 * The mat must be one that `cleanMat` takes.
 * @param {Mat} mat
 * @returns {ToyDef}
 */
export function turned(mat, i) {
  const toy = mat.toys[i];
  const own = cellsOf(toy);
  const left = Math.min(...own.map(([c]) => c));
  const top = Math.min(...own.map(([, r]) => r));
  const long = lengthOf(toy.kind) - 1;
  for (let k = 1; k < MAT_TURNS.length; k++) {
    const dir = MAT_TURNS[(MAT_TURNS.indexOf(toy.dir) + k) % MAT_TURNS.length];
    const [dx, dy] = DIRS[dir];
    for (const back of long ? [0, long] : [0]) {
      const col = left - (dx ? back : 0);
      const row = top - (dy ? back : 0);
      // `at` is the rear tile, so a toy that faces left or up has it at the far end.
      const next = { ...toy, at: /** @type {[number, number]} */ ([col + (dx < 0 ? long : 0), row + (dy < 0 ? long : 0)]), dir };
      if (!compile(withToy(mat, i, next)).problems.length) return next;
    }
  }
  return toy;
}

/** Every other way toy `i` can stand by turning it again and again: the nearest first. */
export function turnsOf(mat, i) {
  const keyOf = ({ at, dir }) => `${at[0]},${at[1]},${dir}`;
  const seen = new Set([keyOf(mat.toys[i])]);
  const found = [];
  let next = turned(mat, i);
  while (!seen.has(keyOf(next))) {
    seen.add(keyOf(next));
    found.push(next);
    next = turned(withToy(mat, i, next), i);
  }
  return found;
}
