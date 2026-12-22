/**
 * @file Where things are on the mat, and the line a toy drives along. Pure
 * numbers, in the world units of contracts.js: one tile is 1 x 1.
 */

import { cellsOf, DIRS } from '../../core/rules.js';
import { lengthOf } from '../../core/toys.js';

/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {import('../../contracts.js').Level} Level */
/** @typedef {import('../../contracts.js').Cell} Cell */

/** The centre of a cell. @returns {Spot} */
export const spotOf = (level, [c, r]) => ({ x: c - (level.cols - 1) / 2, z: r - (level.rows - 1) / 2 });

/** Half the length of toy `i` along the track: a long toy stands between its two cells. */
export const halfOf = (level, i) => (lengthOf(level.toys[i].kind) - 1) / 2;

/** The middle of a parked toy. @returns {Spot} */
export function homeOf(level, i) {
  const toy = level.toys[i];
  const spot = spotOf(level, toy.at);
  const [dx, dz] = DIRS[toy.dir];
  const half = halfOf(level, i);
  return { x: spot.x + dx * half, z: spot.z + dz * half };
}

/**
 * A line through `points`, measured from the first one. Before the start and
 * past the end it runs straight on.
 * @param {Spot[]} points at least two
 */
function createTrack(points) {
  const marks = [0];
  for (let i = 1; i < points.length; i++) {
    marks.push(marks[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
  }
  return {
    length: marks[marks.length - 1],
    /** @param {number} s @returns {Spot} */
    at(s) {
      let i = 1;
      while (i < points.length - 1 && s > marks[i]) i += 1;
      const a = points[i - 1];
      const b = points[i];
      const k = (s - marks[i - 1]) / (marks[i] - marks[i - 1] || 1);
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
    },
  };
}

/**
 * The line of toy `i` over `path` (the free cells in front of it). It starts at
 * the middle of the rear cell, so a parked toy stands at `s = half`.
 * @param {Level} level
 * @param {Cell[]} path
 * @param {import('../../contracts.js').Dir} [exit] the way it leaves the last cell
 */
export function trackOf(level, i, path, exit) {
  const points = cellsOf(level.toys[i]).map((cell) => spotOf(level, cell));
  for (const cell of path) points.push(spotOf(level, cell));
  const last = points[points.length - 1];
  const [dx, dz] = DIRS[exit ?? level.toys[i].dir];
  points.push({ x: last.x + dx, z: last.z + dz });
  return createTrack(points);
}

/** Where a toy is and faces when its middle is `s` along its track. */
export function poseAt(track, s, half) {
  const reach = half || 0.22;
  const back = track.at(s - reach);
  const front = track.at(s + reach);
  // Two tiles long: the middle of its two ends. One tile: on the line itself.
  const middle = half ? { x: (back.x + front.x) / 2, z: (back.z + front.z) / 2 } : track.at(s);
  return { x: middle.x, z: middle.z, turn: Math.atan2(front.x - back.x, front.z - back.z) };
}
