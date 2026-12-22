/**
 * @file The frog: two eyes on top, a wide smile, and long back legs folded with
 * the knees out to both sides. The knees say that it jumps, from every side.
 */

import { blob, merge, soft, tube, CLAY } from '../engine/geo.js';
import { CREAM, INK } from './palette.js';

/** The legs are a shade darker than the lit side of the body, or they look like glass. */
const LEG = CLAY.dark.clone().lerp(CLAY.light, 0.3);

/** A limb or a line along a path, round, thinner towards its end. */
function limb(detail, path, from, to, colour, tint) {
  return tube({
    path, steps: detail.level ? detail.level + 2 : 2, sides: detail.level > 1 ? 5 : 4,
    radius: (t) => from + (to - from) * t,
    color: (t, theta, out) => out.copy(colour),
  }, tint);
}

function backLeg(detail, s) {
  const toes = detail.level > 1
    ? [-1, 0, 1].map((n) => blob({ c: [s * 0.35 + n * 0.05, 0.035, 0.15 - Math.abs(n) * 0.03], r: [0.033, 0.032, 0.045], seg: detail.tiny }, LEG, 0.9))
    : detail.level ? [blob({ c: [s * 0.35, 0.035, 0.14], r: [0.08, 0.032, 0.055], seg: detail.tiny }, LEG, 0.9)] : [];
  return [
    // Thigh up to the knee, shin down to the heel.
    limb(detail, [[s * 0.16, 0.17, -0.16], [s * 0.27, 0.34, -0.14], [s * 0.35, 0.45, -0.19]], 0.12, 0.075, LEG, 1),
    limb(detail, [[s * 0.35, 0.46, -0.19], [s * 0.4, 0.27, -0.27], [s * 0.35, 0.07, -0.29]], 0.08, 0.05, LEG, 0.9),
    // The long foot on the mat.
    blob({ c: [s * 0.35, 0.045, -0.08], r: [0.072, 0.045, 0.23], seg: detail.small }, LEG, 0.9),
    ...toes,
  ];
}

function body(detail) {
  // Battery saver has no triangles to spare for the roundest parts.
  const [large, middle] = detail.level ? [detail.big, detail.mid] : [detail.mid, detail.small];
  const parts = [
    blob({ c: [0, 0.25, -0.07], r: [0.25, 0.19, 0.29], seg: detail.level > 1 ? large : middle, rot: [-0.3, 0, 0] }, CLAY, 1),
    blob({ c: [0, 0.33, 0.13], r: [0.27, 0.17, 0.21], seg: large }, CLAY, 1),
    blob({ c: [0, 0.27, 0.2], r: [0.21, 0.11, 0.16], seg: middle }, soft(CREAM)),
    // The bumps the eyes sit on.
    ...[-1, 1].map((s) => blob({ c: [s * 0.135, 0.47, 0.13], r: [0.115, 0.115, 0.11], seg: middle }, CLAY, 1)),
    // A wide smile.
    limb(detail, [[-0.19, 0.335, 0.3], [-0.09, 0.3, 0.355], [0, 0.29, 0.365], [0.09, 0.3, 0.355], [0.19, 0.335, 0.3]], 0.017, 0.017, soft(INK).dark, 0),
    ...backLeg(detail, -1),
    ...backLeg(detail, 1),
  ];
  for (const s of [-1, 1]) {
    // Battery saver leaves the hands to stand for the short front legs.
    if (detail.level) parts.push(limb(detail, [[s * 0.15, 0.22, 0.15], [s * 0.2, 0.1, 0.2], [s * 0.2, 0.04, 0.28]], 0.055, 0.04, LEG, 0.9));
    parts.push(blob({ c: [s * 0.2, 0.035, 0.31], r: [0.075, 0.035, 0.06], seg: detail.tiny }, LEG, 0.9));
  }
  return merge(parts);
}

export default {
  colour: '#57b868',
  body,
  eyes: { at: [0, 0.525, 0.21], gap: 0.135, scale: 1.1, tilt: -0.72 },
  key: { at: [0, 0.39, -0.17], tilt: -0.6, scale: 1.15 },
  caps: [
    { at: [-0.1, 0.55, 0.06], tilt: -0.5, lean: 0.4, scale: 0.7 },
    { at: [0.16, 0.54, 0.05], tilt: -0.5, lean: -0.65, scale: 0.6 },
  ],
  zzz: [0.24, 0.82, -0.02],
  // It is low and wide: the card looks down to its feet.
  card: { middle: 0.3, tall: 1.2 },
};
