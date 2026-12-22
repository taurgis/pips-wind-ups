/** @file The rocking horse: its head held high in front, a tail behind, on two curved runners. */

import { blob, cyl, merge, slab, soft, tube, CLAY } from '../engine/geo.js';
import { CREAM, GOLD } from './palette.js';

const WOOD = soft('#c4533f');
const MANE = soft('#5a3b2e');

/** One curved runner, along the length of the horse. */
function runner(detail, x) {
  const colour = (t, theta, out) => out.copy(Math.cos(theta) > 0 ? WOOD.light : WOOD.dark);
  return tube({
    path: [[x, 0.17, -0.45], [x, 0.065, -0.25], [x, 0.045, 0], [x, 0.065, 0.25], [x, 0.17, 0.45]],
    steps: detail.level ? 6 : 3, sides: detail.level ? 5 : 3, radius: () => 0.045, color: colour,
  });
}

function body(detail) {
  const { mid, small } = detail;
  const coarse = detail.level === 0;
  const leg = (x, z, lean) => {
    const at = { c: [x, 0.17, z], rot: [lean, 0, 0] };
    return coarse
      ? slab({ ...at, size: [0.085, 0.24, 0.095] }, CLAY, 0.82)
      : cyl({ ...at, r: 0.052, top: 0.062, len: 0.24, sides: detail.sides }, CLAY, 0.82);
  };
  const parts = [
    runner(detail, -0.245),
    runner(detail, 0.245),
    leg(-0.18, 0.19, -0.3), leg(0.18, 0.19, -0.3), leg(-0.18, -0.2, 0.3), leg(0.18, -0.2, 0.3),
    blob({ c: [0, 0.34, -0.05], r: [0.26, 0.18, 0.32], seg: detail.big }, CLAY, 1),
    // Neck, head and a pale muzzle.
    blob({ c: [0, 0.48, 0.17], r: [0.15, 0.21, 0.13], seg: mid, rot: [0.5, 0, 0] }, CLAY, 0.95),
    blob({ c: [0, 0.62, 0.3], r: [0.2, 0.16, 0.19], seg: mid }, CLAY, 0.95),
    blob({ c: [0, 0.56, 0.45], r: [0.135, 0.1, 0.11], seg: coarse ? small : mid }, soft(CREAM)),
    // Mane down the neck and a full tail.
    blob({ c: [0, 0.62, 0.08], r: [0.055, 0.2, 0.09], seg: small, rot: [0.6, 0, 0] }, MANE),
    blob({ c: [0, 0.3, -0.42], r: [0.075, 0.17, 0.09], seg: coarse ? small : mid, rot: [0.65, 0, 0] }, MANE),
    ...[-1, 1].map((s) => blob({
      c: [s * 0.13, 0.78, 0.22], r: [0.045, 0.1, 0.04], seg: coarse ? detail.tiny : small, rot: [-0.15, 0, -s * 0.35],
    }, CLAY, 0.8)),
  ];
  if (!coarse) {
    // A saddle.
    parts.push(blob({ c: [0, 0.495, -0.09], r: [0.2, 0.045, 0.14], seg: mid }, soft(GOLD)));
  }
  if (detail.level > 1) {
    parts.push(...[-1, 1].map((s) => blob({ c: [s * 0.045, 0.585, 0.545], r: [0.018, 0.022, 0.012], seg: detail.tiny }, MANE.dark)));
  }
  return merge(parts);
}

export default {
  colour: '#d99a5b',
  body,
  eyes: { at: [0, 0.745, 0.39], gap: 0.1, scale: 1, tilt: -0.8 },
  key: { at: [0, 0.47, -0.24], tilt: -0.55, scale: 1.02 },
  caps: [
    { at: [-0.06, 0.74, 0.24], tilt: -0.45, lean: 0.35, scale: 0.68 },
    { at: [0.15, 0.73, 0.2], tilt: -0.45, lean: -0.7, scale: 0.56 },
  ],
  zzz: [0.2, 1.05, 0.1],
};
