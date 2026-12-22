/**
 * @file What Pip says of a mat that a child made (docs/fun-plan.md, F6): it can
 * be solved, or one change that brings it nearer. Turning comes first, because
 * it repairs most mats (docs/research/kids-fun.md section 5). No DOM and no chance.
 */

import { turnsOf, withToy } from './mats.js';
import { compile, START } from './rules.js';
import { createSolver } from './solver.js';

/** @typedef {import('../contracts-mats.js').Mat} Mat */

function solvable(mat) {
  const compiled = compile(mat);
  return !compiled.problems.length && createSolver(compiled).isSolvable(START);
}

const without = (mat, i) => ({ ...mat, toys: mat.toys.filter((_, j) => j !== i) });

/**
 * Which toy to take away. Never the last one that is awake, so that following the
 * advice ends in a mat with a toy that can leave, not in an empty one.
 */
function removal(mat, order) {
  const awake = mat.toys.filter((toy) => !toy.sleep).length;
  const may = order.filter((i) => mat.toys[i].sleep || awake > 1);
  return may.find((i) => solvable(without(mat, i))) ?? may.find((i) => mat.toys[i].sleep) ?? may[0];
}

/**
 * The fewest turns of one toy that make the mat work, else a toy to take away.
 * The toy put down last is tried first. A mat on which everyone sleeps is taken
 * apart toy by toy.
 * @param {Mat} mat one that `cleanMat` takes, or one without a toy
 * @returns {import('../contracts-mats.js').Advice | null} null for an empty mat
 */
export function advise(mat) {
  if (!mat.toys.length) return null;
  if (solvable(mat)) return { ok: true };
  const order = mat.toys.map((_, i) => mat.toys.length - 1 - i);
  const turns = order.map((i) => ({ i, ways: turnsOf(mat, i) }));
  for (let taps = 0; turns.some(({ ways }) => taps < ways.length); taps++) {
    for (const { i, ways } of turns) {
      const toy = ways[taps];
      if (toy && solvable(withToy(mat, i, toy))) return { turn: i, at: toy.at, dir: toy.dir };
    }
  }
  return { remove: removal(mat, order) };
}
