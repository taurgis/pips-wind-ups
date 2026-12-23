/**
 * @file What one tap on a tile does to a mat that a child is making
 * (docs/fun-plan.md, F6b). The limits and the way a toy turns are in
 * `core/mats.js`; this adds putting down, taking away, the nightcap and the
 * colours. No DOM and no chance.
 */

import { cleanMat, MAT_COLOURS, MAT_KINDS, MAT_SIZES, MOST_MAT_SLEEPERS, MOST_MAT_TOYS, turned, withToy } from '../core/mats.js';
import { cellsOf } from '../core/rules.js';

/** @typedef {import('../contracts-mats.js').Mat} Mat */
/** What a tap did: the mat after it and the toy it was about, or why nothing happened. */
/** @typedef {{ mat: Mat, toy: number, did: 'place'|'turn'|'sleep'|'wake'|'remove' } | { refused: 'full'|'caps'|'room' } | null} Change */

const COLOURS = Array.from({ length: MAT_COLOURS }, (_, color) => color);

/** @param {number} [size] an index in `MAT_SIZES` @returns {Mat} */
export const emptyMat = (size = 0) => ({ cols: MAT_SIZES[size][0], rows: MAT_SIZES[size][1], toys: [] });

/** The toy that covers `[col, row]`, or -1. */
export const toyAt = (mat, [col, row]) => mat.toys.findIndex((toy) => cellsOf(toy).some(([c, r]) => c === col && r === row));

const beside = (a, b) => cellsOf(a).some(([c, r]) => cellsOf(b).some(([x, y]) => Math.abs(c - x) + Math.abs(r - y) === 1));

/** Toy `i` in a colour that no toy beside it has, the least used one first. */
function coloured(mat, i) {
  const toy = mat.toys[i];
  const others = mat.toys.filter((_, j) => j !== i);
  const taken = new Set(others.filter((other) => beside(toy, other)).map((other) => other.color));
  // A toy that still looks different from its neighbours keeps its colour.
  if (toy.color !== undefined && !taken.has(toy.color)) return mat;
  const used = (color) => others.filter((other) => other.color === color).length;
  const free = COLOURS.filter((color) => !taken.has(color));
  const color = (free.length ? free : COLOURS).reduce((best, next) => (used(next) < used(best) ? next : best));
  return withToy(mat, i, { ...toy, color });
}

/**
 * A new toy on the tile. A long one lies to the right of it, or else wherever it fits over it.
 * @returns {Change}
 */
function put(mat, kind, [col, row]) {
  if (mat.toys.length >= MOST_MAT_TOYS) return { refused: 'full' };
  const poses = [['R', col, row], ['R', col - 1, row], ['D', col, row], ['D', col, row - 1]];
  for (const [dir, c, r] of poses) {
    const next = { ...mat, toys: [...mat.toys, { kind, at: [c, r], dir }] };
    const toy = next.toys.length - 1;
    if (cellsOf(next.toys[toy]).some(([x, y]) => x === col && y === row) && cleanMat(next)) {
      return { mat: coloured(next, toy), toy, did: 'place' };
    }
  }
  return { refused: 'room' };
}

/** @returns {Change} */
function nightcap(mat, i) {
  const { sleep, ...awake } = mat.toys[i];
  if (sleep) return { mat: withToy(mat, i, awake), toy: i, did: 'wake' };
  if (mat.toys.filter((toy) => toy.sleep).length >= MOST_MAT_SLEEPERS) return { refused: 'caps' };
  return { mat: withToy(mat, i, { ...awake, sleep: 1 }), toy: i, did: 'sleep' };
}

/**
 * @param {Mat} mat one that `cleanMat` takes, or one without a toy
 * @param {string} tool a kind of `MAT_KINDS`, 'cap' or 'bin'
 * @param {[number, number]} cell
 * @returns {Change} null when the tap means nothing there
 */
export function tapMat(mat, tool, cell) {
  const i = toyAt(mat, cell);
  if (MAT_KINDS.includes(tool)) {
    if (i < 0) return put(mat, tool, cell);
    const toy = turned(mat, i);
    if (toy === mat.toys[i]) return null;
    return { mat: coloured(withToy(mat, i, toy), i), toy: i, did: 'turn' };
  }
  if (i < 0) return null;
  if (tool === 'cap') return nightcap(mat, i);
  return { mat: { ...mat, toys: mat.toys.filter((_, j) => j !== i) }, toy: -1, did: 'remove' };
}

/** The same toys on a mat of the other size, or null when they do not fit on it. */
export function resized(mat) {
  const size = MAT_SIZES.findIndex(([cols, rows]) => cols === mat.cols && rows === mat.rows);
  const [cols, rows] = MAT_SIZES[(size + 1) % MAT_SIZES.length];
  const next = { ...mat, cols, rows };
  return !next.toys.length || cleanMat(next) ? next : null;
}
