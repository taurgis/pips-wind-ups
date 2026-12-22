/** @file The bath duck: a flat orange bill pointing forward, a tail that turns up behind. */

import { blob, merge, soft, CLAY } from '../engine/geo.js';
import { GOLD } from './palette.js';

const BILL = soft('#ff9438');

/** A bill is flat: wide at the tip, thin from top to bottom. */
const flatten = (v, u) => {
  if (u.y < 0) v.y *= 0.6;
  v.x *= 1 - 0.18 * Math.max(0, -u.z);
};

/** Pull the back of the body up into a pointed tail. */
const tailUp = (v, u) => {
  const k = Math.max(0, -u.z - 0.35) / 0.65;
  v.y += 0.2 * k * k;
  v.x *= 1 - 0.55 * k;
  v.z -= 0.08 * k * k;
};

function body(detail) {
  const parts = [
    blob({ c: [0, 0.26, -0.08], r: [0.31, 0.22, 0.33], seg: detail.big, shape: tailUp }, CLAY, 1),
    blob({ c: [0, 0.54, 0.13], r: [0.22, 0.2, 0.21], seg: detail.big }, CLAY, 0.92),
    blob({ c: [0, 0.48, 0.4], r: [0.17, 0.062, 0.15], seg: detail.mid, shape: flatten }, BILL),
  ];
  if (detail.level > 0) {
    parts.push(...[-1, 1].map((s) => blob({
      c: [s * 0.29, 0.3, -0.08], r: [0.07, 0.11, 0.19], seg: detail.small, rot: [0.3, 0, 0],
    }, CLAY, 0.72)));
    // Three little feathers on the crown.
    parts.push(...[-1, 0, 1].map((s) => blob({
      c: [s * 0.045, 0.745 - Math.abs(s) * 0.015, 0.08], r: [0.028, 0.07, 0.028], seg: detail.tiny, rot: [-0.5, 0, -s * 0.55],
    }, CLAY, 0.8)));
  }
  if (detail.level > 1) {
    parts.push(blob({ c: [0, 0.445, 0.41], r: [0.125, 0.028, 0.12], seg: detail.small }, soft('#e5702a')));
  }
  return merge(parts);
}

export default {
  colour: GOLD,
  body,
  eyes: { at: [0, 0.66, 0.28], gap: 0.092, scale: 0.95, tilt: -0.85 },
  key: { at: [0, 0.42, -0.18], tilt: -0.5, scale: 1.2 },
  caps: [
    { at: [-0.08, 0.7, 0.07], tilt: -0.45, lean: 0.35, scale: 0.72 },
    { at: [0.17, 0.66, 0.05], tilt: -0.45, lean: -0.65, scale: 0.6 },
  ],
  zzz: [0.2, 0.95, -0.05],
};
