/** @file The mouse: big ears, a pointed cream snout in front, a curly tail behind. */

import { blob, merge, soft, tube, CLAY } from '../engine/geo.js';
import { CREAM, PINK } from './palette.js';

const narrow = (amount) => (v, u) => {
  const k = Math.max(0, u.z);
  v.x *= 1 - amount * k;
  v.y *= 1 - amount * k;
};

const tailColour = soft(PINK);

function body(detail) {
  const ear = (s) => {
    const rot = [-0.7, s * 0.3, 0];
    const outer = blob({ c: [s * 0.25, 0.54, 0.02], r: [0.16, 0.16, 0.055], seg: detail.mid, rot }, CLAY, 1);
    if (!detail.level) return [outer];
    return [outer, blob({ c: [s * 0.25, 0.565, 0.06], r: [0.1, 0.1, 0.032], seg: detail.small, rot }, soft('#ffb4bd'))];
  };
  const paws = detail.level ? [-1, 1].flatMap((s) => [
    blob({ c: [s * 0.2, 0.06, 0.16], r: [0.08, 0.055, 0.12], seg: detail.tiny }, soft('#ffb4bd')),
    blob({ c: [s * 0.23, 0.06, -0.2], r: [0.09, 0.06, 0.13], seg: detail.tiny }, soft('#ffb4bd')),
  ]) : [];
  return merge([
    blob({ c: [0, 0.27, -0.08], r: [0.28, 0.25, 0.3], seg: detail.big }, CLAY, 1),
    blob({ c: [0, 0.31, 0.15], r: [0.23, 0.21, 0.2], seg: detail.big, shape: narrow(0.25) }, CLAY, 0.8),
    blob({ c: [0, 0.29, 0.3], r: [0.15, 0.125, 0.17], seg: detail.mid, shape: narrow(0.5) }, soft(CREAM)),
    blob({ c: [0, 0.31, 0.47], r: [0.07, 0.062, 0.055], seg: detail.small }, soft(PINK)),
    ...ear(1),
    ...ear(-1),
    ...paws,
    tube({
      path: [[0, 0.17, -0.34], [0.04, 0.1, -0.45], [0.16, 0.13, -0.47], [0.23, 0.24, -0.42], [0.19, 0.32, -0.38]],
      steps: detail.tube[0],
      sides: detail.tube[1],
      radius: (t) => 0.045 - 0.022 * t,
      color: (t, theta, out) => out.copy(tailColour.light),
    }),
  ]);
}

export default {
  colour: '#b9b3c9',
  body,
  eyes: { at: [0, 0.495, 0.24], gap: 0.095, scale: 0.9, tilt: -0.85 },
  key: { at: [0, 0.4, -0.22], tilt: -0.55, scale: 1.15 },
  caps: [
    { at: [-0.07, 0.5, 0], tilt: -0.55, lean: 0.35, scale: 0.72 },
    { at: [0.17, 0.48, -0.06], tilt: -0.55, lean: -0.6, scale: 0.6 },
  ],
  zzz: [0.2, 0.75, -0.05],
};
