/** @file The teapot: the spout points forward, the handle loops out behind, a lid on top. */

import { blob, box, cyl, merge, ring, soft, tube, CLAY } from '../engine/geo.js';
import { CREAM, GOLD } from './palette.js';

const pale = { dark: '#b4b4b4', light: '#ffffff' };

function body(detail) {
  const shade = (t, theta, out) => out.setScalar(0.72 + 0.28 * Math.max(0, Math.cos(theta)));
  const parts = [
    blob({ c: [0, 0.31, -0.02], r: [0.31, 0.25, 0.31], seg: detail.big }, CLAY, 1),
    // Lid and knob.
    cyl({ c: [0, 0.555, -0.02], r: 0.18, top: 0.15, len: 0.06, sides: detail.sides + 2 }, soft(CREAM)),
    blob({ c: [0, 0.625, -0.02], r: [0.062, 0.058, 0.062], seg: detail.small }, soft(GOLD)),
    // Spout, forward and up, with a cream lip.
    tube({
      path: [[0, 0.24, 0.22], [0, 0.27, 0.36], [0, 0.37, 0.43], [0, 0.48, 0.49]],
      steps: detail.level ? detail.tube[0] : 3,
      sides: detail.level ? detail.tube[1] + 1 : 4,
      radius: (t) => 0.105 - 0.052 * t,
      color: shade,
    }, 0.85),
    ring({ c: [0, 0.485, 0.493], radius: 0.052, tube: 0.022, rot: [Math.PI / 2 - 0.55, 0, 0], seg: detail.level ? [3, 8] : [3, 5] }, CREAM),
    // Handle.
    ring({
      c: [0, 0.32, -0.32], radius: 0.1, tube: 0.043, rot: [0, Math.PI / 2, 0],
      seg: detail.level ? detail.ring : [3, 6],
    }, pale, 0.7),
  ];
  const foot = (x, z) => detail.level
    ? box({ c: [x, 0.055, z], size: [0.15, 0.11, 0.2], radius: 0.05, detail }, soft('#3f5c70'))
    : cyl({ c: [x, 0.055, z], r: 0.08, len: 0.11, sides: 5 }, soft('#3f5c70'));
  parts.push(foot(-0.16, 0.06), foot(0.16, 0.06));
  if (detail.level > 0) {
    // White dots, as on a real pot.
    const dot = (x, y, z) => blob({ c: [x, y, z], r: [0.052, 0.052, 0.052], seg: detail.tiny }, CREAM);
    parts.push(dot(-0.27, 0.36, 0.09), dot(0.27, 0.36, 0.09), dot(-0.23, 0.3, -0.21), dot(0.23, 0.3, -0.21), dot(0, 0.29, -0.3));
  }
  return merge(parts);
}

export default {
  colour: '#2ec4b6',
  body,
  eyes: { at: [0, 0.52, 0.19], gap: 0.098, scale: 0.95, tilt: -0.95 },
  key: { at: [0, 0.48, -0.2], tilt: -0.65, scale: 1.15 },
  caps: [
    { at: [-0.1, 0.6, -0.05], tilt: -0.45, lean: 0.35, scale: 0.72 },
    { at: [0.17, 0.53, -0.05], tilt: -0.45, lean: -0.75, scale: 0.6 },
  ],
  zzz: [0.2, 0.85, -0.05],
};
