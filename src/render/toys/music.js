/**
 * @file The music box: a low round drum with a face, a small dancer on its lid
 * and two large notes beside her. The notes and the dancer read from every side.
 */

import { blob, cyl, merge, ring, slab, soft, tube, CLAY } from '../engine/geo.js';
import { CREAM, GOLD, INK, PINK, STEEL } from './palette.js';

/** The drum: radius at the mat and at the lid, and its height. */
const [BOTTOM, TOP, HIGH] = [0.4, 0.25, 0.31];
const LID = HIGH + 0.02;
/** The front of the drum leans back by this much. */
const LEAN = Math.atan((BOTTOM - TOP) / HIGH);

/** An eighth note on a wire, turned half to the side so that it shows from every way. */
function note(detail, x, z, size) {
  const way = x < 0 ? -0.75 : 0.75;
  const head = [x, LID + 0.23 * size, z];
  /** A point of the note: `u` to its right, `up` above its head. */
  const at = (u, up) => [head[0] + u * size * Math.cos(way), head[1] + up * size, head[2] - u * size * Math.sin(way)];
  return [
    blob({ c: head, r: [0.095 * size, 0.07 * size, 0.07 * size], seg: detail.small, rot: [0, way, 0.45] }, INK),
    // Without the wire the stem reaches down to the lid.
    slab({ c: at(0.075, detail.level ? 0.16 : 0.07), size: [0.036 * size, (detail.level ? 0.33 : 0.5) * size, 0.04], rot: [0, way, 0] }, INK),
    slab({ c: at(0.13, 0.275), size: [0.15 * size, 0.07 * size, 0.038], rot: [0, way, -0.65] }, INK),
    ...(detail.level ? [cyl({ c: [x, LID + 0.11 * size, z], r: 0.014, len: 0.22 * size, sides: 4 }, soft(STEEL))] : []),
  ];
}

/** On one toe, both arms held out and up. */
function dancer(detail) {
  const z = -0.04;
  const skin = soft('#ffd9b8');
  const arm = (s) => tube({
    path: [[s * 0.05, LID + 0.33, z], [s * 0.15, LID + 0.36, z], [s * 0.19, LID + 0.47, z]],
    steps: detail.level ? 4 : 2, sides: detail.level ? 4 : 3, radius: () => 0.028,
    color: (t, theta, out) => out.copy(skin.light),
  });
  return [
    cyl({ c: [0, LID + 0.11, z], r: 0.034, len: 0.22, sides: 5 }, skin),
    // The flat, wide skirt.
    cyl({ c: [0, LID + 0.215, z], r: 0.17, top: 0.06, len: 0.06, sides: detail.sides + 2 }, soft(PINK)),
    cyl({ c: [0, LID + 0.29, z], r: 0.048, top: 0.064, len: 0.13, sides: detail.sides }, soft(PINK)),
    blob({ c: [0, LID + 0.445, z], r: [0.082, 0.082, 0.082], seg: detail.small }, skin),
    ...(detail.level ? [blob({ c: [0, LID + 0.525, z - 0.035], r: [0.058, 0.052, 0.058], seg: detail.tiny }, soft('#8a5a3c'))] : []),
    arm(-1),
    arm(1),
  ];
}

/** The front of the drum at height `y`. */
const front = (y) => BOTTOM - (y / HIGH) * (BOTTOM - TOP);

function body(detail) {
  const round = Math.max(10, detail.sides + 4);
  const band = (y, radius) => ring({ c: [0, y, 0], radius, tube: 0.028, rot: [Math.PI / 2, 0, 0], seg: detail.level ? [4, round] : [3, 8] }, soft(GOLD));
  const parts = [
    cyl({ c: [0, HIGH / 2 + 0.01, 0], r: BOTTOM, top: TOP, len: HIGH, sides: round }, CLAY, 1),
    ...(detail.level ? [cyl({ c: [0, LID, 0], r: TOP, len: 0.02, sides: round }, soft(CREAM))] : []),
    ...(detail.level ? [band(0.035, BOTTOM - 0.008)] : []),
    band(LID - 0.004, TOP),
    // A smile under the eyes.
    ring({ c: [0, 0.12, front(0.12) + 0.006], radius: 0.055, tube: 0.016, rot: [-LEAN, 0, Math.PI], seg: [3, detail.ring[1] - 3], arc: Math.PI }, INK),
    ...dancer(detail),
    ...note(detail, -0.3, 0, 1.1),
    ...note(detail, 0.28, -0.12, 0.95),
  ];
  return merge(parts);
}

export default {
  colour: '#a98ae8',
  body,
  eyes: { at: [0, 0.205, front(0.205) + 0.004], gap: 0.1, scale: 0.95, tilt: -LEAN },
  key: { at: [0, 0.18, -0.31], tilt: -1.1, scale: 1.15 },
  caps: [
    { at: [-0.1, LID, 0.13], tilt: 0.25, lean: 0.4, scale: 0.68 },
    { at: [0.13, LID, 0.11], tilt: 0.25, lean: -0.6, scale: 0.58 },
  ],
  // A party hat goes to the dancer.
  hat: { at: [0, LID + 0.51, -0.04], tilt: 0, lean: 0.25, size: 0.75 },
  zzz: [0.24, 0.98, -0.05],
  // The card of this toy looks a little lower and takes in more.
  card: { middle: 0.46, tall: 1.32 },
};
