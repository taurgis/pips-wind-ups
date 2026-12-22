/**
 * The browser test is cut into parts that CI runs side by side: the matrix of
 * `.github/workflows/deploy.yml`. Without PIP_PART and PIP_PARTS there is one
 * part, which is the whole test. With PIP_ALL=true it plays every level upright.
 */

import { placeInSet, setOf } from '../../src/shared/campaign.js';
import { RHYTHMS, roleOf } from '../../tools/levels/ranges.mjs';

/** The places of a set that the browser plays on every push, beside the first room. */
const EVERY_PUSH = ['show', 'peak', 'treat'];

/**
 * The levels the browser plays upright on every push: the first room in one go,
 * then the Show, the Peak and the Treat of each later set (sets 2 to 5 have the
 * same places). Every level is solved on every push in Node; all of them are
 * played in the browser by hand (`PIP_ALL`, docs/level-plan.md section 4).
 */
export const chosen = (levels) => levels.filter((level) => setOf(level.id) === 1
  || EVERY_PUSH.includes(roleOf(level.id) ?? RHYTHMS.A[placeInSet(level.id)]));

/** `levels` as runs of numbers that follow each other: each run is one child playing on. */
export function inOneGo(levels) {
  const runs = [];
  for (const level of levels) {
    if (runs.at(-1)?.at(-1).id === level.id - 1) runs.at(-1).push(level);
    else runs.push([level]);
  }
  return runs;
}

export function readPart(env = process.env) {
  const index = Number(env.PIP_PART || 1);
  const total = Number(env.PIP_PARTS || 1);
  if (!Number.isInteger(index) || !Number.isInteger(total) || index < 1 || index > total) {
    // Running nothing would look green.
    throw new Error(`no part ${env.PIP_PART} of ${env.PIP_PARTS}`);
  }
  return { index, total };
}

/**
 * `levels` cut into `total` runs of levels that follow each other and take about
 * as long: a level takes about as long as it has toys. With more parts than
 * levels, some runs are empty.
 */
export function cut(levels, total) {
  const runs = Array.from({ length: total }, () => []);
  const toys = levels.reduce((sum, level) => sum + level.toys.length, 0);
  let before = 0;
  for (const level of levels) {
    runs[Math.floor(((before + level.toys.length / 2) * total) / toys)].push(level);
    before += level.toys.length;
  }
  return runs;
}
