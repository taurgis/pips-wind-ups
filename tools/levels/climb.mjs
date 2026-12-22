/**
 * For the places that need two taps ahead. Few random layouts do: about one in
 * ten thousand on the fullest mats. So the search walks instead: it changes one
 * thing on a mat and keeps the change when the mat is no further from what the
 * place asks, and starts again elsewhere when it gets nowhere.
 */
import { START, compile } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { lookAhead } from './ahead.mjs';
import { graphOf } from './graph.mjs';
import { layout, mutate } from './layout.mjs';
import { lookFor, rangeFor } from './ranges.mjs';
import { frogJumpsOver, qualityProblems } from './quality.mjs';

/** Changes without a step forward before the walk starts again. */
const PATIENCE = 400;

const outside = (value, { min, max }) => Math.max(0, min - value, value - max);

/** How far a level is from its place: 0 when the numbers fit. */
export function distance(level) {
  const compiled = compile(level);
  if (compiled.problems.length) return Infinity;
  const idle = level.toys.some((toy) => toy.kind === 'frog') && !frogJumpsOver(level, compiled) ? 1 : 0;
  const faults = qualityProblems(level, compiled).length + idle;
  if (faults) return 100 + faults;
  if (!createSolver(compiled).isSolvable(START)) return 50;
  const range = rangeFor(level.id, level.holes?.length);
  const look = lookFor(level.id);
  const ahead = lookAhead(level);
  const chain = range.chain && !graphOf(level).nodes.some((node) => node.moves.some(({ sent }) => sent >= range.chain)) ? 1 : 0;
  return outside(graphOf(level).root.win, range.win) + chain
    + (look.one ? outside(ahead[1], look.one) : 0) + (look.two ? outside(ahead[2], look.two) : 0);
}

/**
 * @returns {() => Object|null} one step of the walk, giving a level whose numbers fit or null
 */
export function createClimb(random, id, recipe, looks) {
  let here = null;
  let far = Infinity;
  let stale = 0;
  return () => {
    const next = here ? mutate(random, here, recipe) : layout(random, id, recipe, looks);
    if (!next) return null;
    const off = distance(next);
    if (off === 0) {
      here = null;
      return next;
    }
    if (here) {
      if (off >= far && ++stale > PATIENCE) {
        here = null;
        return null;
      }
      if (off > far) return null;
    }
    if (!here || off < far) stale = 0;
    here = next;
    far = off;
    return null;
  };
}
