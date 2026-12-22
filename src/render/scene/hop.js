/**
 * @file The jumps of the frog: its road holds only the tiles it lands on, so it
 * goes from landing to landing in arcs, high enough to clear the toy that may
 * stand in between. Pure numbers; `acts.js` moves the toy with them.
 */

import { DIRS } from '../../core/rules.js';
import { RIM } from './rim.js';
import { arc } from './timeline.js';

/** Tiles from one landing to the next. */
export const STRIDE = 2;
/** A jump over a toy goes this high, a short one off the mat this high. */
const HIGH = 1.05;
const LOW = 0.6;
/** Seconds of one jump, and of a whole road at most: with its wind-up it stays under 0.9 s. */
const LEG = 0.2;
const LONGEST = 0.7;
/** A crouch this deep before each jump and after each landing, and this tall on the way up. */
const SQUAT = 0.18;
const STRETCH = 0.12;
/** A frog that hops into something in its way meets it this far along its last jump. */
const HIT = 0.7;

/**
 * Where along its track a frog touches down: where it stands, each landing, and
 * where its last jump ends: on the edge of the mat, or in a hole inside it.
 *
 * @param {import('../../contracts.js').Level} level
 * @param {import('../../contracts.js').ToyDef} toy
 * @param {import('../../contracts.js').RoadCell[]} path
 * @param {import('../../contracts.js').Dir} exit
 * @returns {number[]}
 */
export function hopMarks(level, toy, path, exit) {
  const [c, r] = path.at(-1)?.cell ?? toy.at;
  const [dx, dz] = DIRS[exit];
  // Tiles from the last landing to the edge, the way it jumps.
  let left = dx > 0 ? level.cols - 1 - c : c;
  if (!dx) left = dz > 0 ? level.rows - 1 - r : r;
  const marks = Array.from({ length: path.length + 1 }, (_, n) => n * STRIDE);
  marks.push(path.length * STRIDE + (left >= STRIDE ? STRIDE : left + 0.5 + RIM));
  return marks;
}

export const hopSeconds = (legs) => Math.min(LONGEST, LEG * legs);

/** How flat (above 0) or tall (below) a frog is, part `u` of the way through a jump. */
export function hopSquash(u) {
  if (u < 0.15) return SQUAT * (1 - u / 0.15) - STRETCH * (u / 0.15);
  if (u > 0.82) return SQUAT * ((u - 0.82) / 0.18);
  return -STRETCH * (1 - (u - 0.15) / 0.67);
}

/**
 * Part `k` (0 to 1) of a road of jumps.
 * @param {number[]} marks
 * @param {number} from where the first jump starts: a little behind its tile after the wind-up
 * @returns {{ s: number, y: number, leg: number, u: number }} `u` is the part of jump `leg`
 */
export function hopAt(marks, k, from = 0) {
  const legs = marks.length - 1;
  const x = k * legs;
  const leg = Math.min(Math.floor(x), legs - 1);
  const u = x - leg;
  const start = leg ? marks[leg] : from;
  const length = marks[leg + 1] - marks[leg];
  return { s: start + (marks[leg + 1] - start) * u, y: arc(u) * (length > 1.2 ? HIGH : LOW), leg, u };
}

/** A frog that cannot leave: the landings it makes, then into what stands on the next one. */
export function hopBump(landings) {
  const jumps = landings + HIT;
  return {
    seconds: hopSeconds(jumps),
    /** Where its middle is when it hits. */
    reach: landings * STRIDE + HIT * STRIDE,
    /** @param {number} k 0 to 1 @param {number} from */
    at(k, from) {
      const x = k * jumps;
      const leg = Math.min(Math.floor(x), landings);
      const u = x - leg;
      const start = leg ? leg * STRIDE : from;
      return { s: start + ((leg + 1) * STRIDE - start) * u, y: arc(u) * HIGH, leg, u };
    },
  };
}
