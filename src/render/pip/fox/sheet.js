/**
 * @file The tools every pose is made with: setting the parts of a **sheet** (poses.js),
 * turning one into another, and going through several without stopping. No Three.js.
 */

/** @typedef {Record<string, number>} Sheet */

export const PAWS = Object.freeze(['fL', 'fR', 'hL', 'hR']);
const SPINE = Object.freeze(['p', 'm', 'c', 'n', 'h']);

const { hypot, max, min } = Math;
export const clamp = (/** @type {number} */ v, a = 0, b = 1) => min(b, max(a, v));
export const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;

/** The points of his tail that swing: all but its root. */
const SWINGS = [1, 2, 3, 4, 5];

/**
 * `k` of the way from one sheet to another. His tail goes down behind him before it comes round his
 * side, and back behind him before it goes up: straight across, it would lie over his flank.
 * @param {Sheet} a @param {Sheet} b @param {number} k @returns {Sheet}
 */
export function mix(a, b, k) {
  /** @type {Sheet} */
  const out = {};
  for (const key in a) out[key] = lerp(a[key], b[key], k);
  const higher = clamp((b.t5y - a.t5y) * 8, -1, 1);
  const bend = 0.5 * k * (1 - k) * higher;
  for (const i of SWINGS) {
    out[`t${i}x`] = lerp(a[`t${i}x`], b[`t${i}x`], k + bend);
    out[`t${i}y`] = lerp(a[`t${i}y`], b[`t${i}y`], k - bend);
    out[`t${i}z`] = lerp(a[`t${i}z`], b[`t${i}z`], k + bend);
  }
  return out;
}

/** Set the spine: [y, z] for pelvis, middle, chest, neck and head, and `ahead` of that all but the head. */
export function spine(/** @type {Sheet} */ s, /** @type {number[][]} */ list, ahead = 0) {
  list.forEach(([y, z], i) => Object.assign(s, { [`${SPINE[i]}y`]: y, [`${SPINE[i]}z`]: z + (i < 4 ? ahead : 0) }));
}

/** One paw: its place, how far the wrist or hock is folded back, and how the paw is tipped. */
export function paw(/** @type {Sheet} */ s, /** @type {string} */ name, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, fold = 0, tip = 0) {
  Object.assign(s, { [`${name}x`]: x, [`${name}y`]: y, [`${name}z`]: z, [`${name}f`]: fold, [`${name}t`]: tip });
}

/** Both paws of a pair, mirrored. */
export function pair(/** @type {Sheet} */ s, /** @type {'f'|'h'} */ end, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, fold = 0, tip = 0) {
  paw(s, `${end}L`, x, y, z, fold, tip);
  paw(s, `${end}R`, -x, y, z, fold, tip);
}

/** The tail: six points from its root, given from the pelvis joint, and how long each piece is: on its
 *  way from one place to another it swings round and never shrinks (solve.js). */
export function tail(/** @type {Sheet} */ s, /** @type {readonly (readonly number[])[]} */ points) {
  points.forEach(([x, y, z], i) => {
    const [a, b, c] = points[i - 1] ?? [x, y, z];
    Object.assign(s, { [`t${i}x`]: x, [`t${i}y`]: y, [`t${i}z`]: z, [`t${i}l`]: hypot(x - a, y - b, z - c) });
  });
}

/** A sheet at `k` on a smooth way through sheets that each have their moment: he passes through
 *  them without ever standing still in one. @param {[number, Sheet][]} frames */
export function along(frames, /** @type {number} */ k) {
  const i = min(frames.length - 2, max(0, frames.findIndex(([at]) => at > k) - 1));
  const last = k >= frames[frames.length - 1][0] ? frames.length - 2 : i;
  const [[t0, a], [t1, b]] = [frames[last], frames[last + 1]];
  const [[tp, p], [tn, n]] = [frames[last - 1] ?? frames[last], frames[last + 2] ?? frames[last + 1]];
  const u = clamp((k - t0) / (t1 - t0));
  const [u2, u3] = [u * u, u * u * u];
  /** @type {Sheet} */
  const out = {};
  for (const key in a) {
    const [v0, v1] = [a[key], b[key]];
    const slope = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ long) => (long > 0 ? ((to - from) / long) * (t1 - t0) : 0);
    out[key] = v0 + (3 * u2 - 2 * u3) * (v1 - v0) + (u3 - 2 * u2 + u) * slope(p[key], v1, t1 - tp) + (u3 - u2) * slope(v0, n[key], tn - t0);
  }
  return out;
}
