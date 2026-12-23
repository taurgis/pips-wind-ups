/**
 * @file What Pip can ask about (docs/fun-plan.md, F2b): the first sleeper that
 * drives off on the solver's way out of a position, and what stands in its road
 * now. Facts only; `ui/play/coach.js` decides when he asks.
 */

import { look, lookRoad } from './look.js';
import { play } from './rules.js';

/** @typedef {import('../contracts.js').Position} Position */

/** The first toy of `asleep` (a mask) that leaves on the solver's way from `position`, or -1. */
function firstWoken(compiled, position, solver, asleep) {
  let at = position;
  while (at.gone !== compiled.all) {
    const toy = solver.hint(at);
    if (toy === null) break;
    // The solver only names a toy that drives.
    const outcome = /** @type {import('../contracts.js').DriveOutcome} */ (play(compiled, at, toy));
    for (const step of outcome.steps) {
      const driver = step.kind === 'drive' ? step.drivers.find((one) => (asleep >> one.toy) & 1) : undefined;
      if (driver) return driver.toy;
    }
    at = outcome.after;
  }
  return -1;
}

/**
 * @param {ReturnType<typeof import('./rules.js').compile>} compiled
 * @param {Position} position
 * @param {ReturnType<typeof import('./solver.js').createSolver>} solver
 * @returns {import('../contracts.js').Help | null} null when nobody sleeps any more,
 *   or when the position cannot be solved
 */
export function help(compiled, position, solver) {
  const { gone, lulled = 0, beat = 0 } = position;
  const asleep = (compiled.sleepers | lulled) & ~gone;
  if (!asleep) return null;
  const sleeper = firstWoken(compiled, position, solver, asleep);
  if (sleeper < 0) return null;
  const road = lookRoad(compiled, gone, beat, sleeper, true);
  // Under a finger the sleeper shows the tiles around it and a frame: step one.
  const wake = look(compiled, position, sleeper);
  return {
    sleeper,
    by: road.by,
    ...(road.jack !== undefined ? { jack: road.jack } : {}),
    wake,
    way: { roads: [road], marks: wake.marks, tiles: [] },
  };
}
