/** @file The train, two tiles long: a round face in front, the cab and key behind. */

import { blob, box, cyl, merge, slab, soft, CLAY } from '../engine/geo.js';
import { CREAM, GOLD, STEEL } from './palette.js';

function wheels(detail) {
  const rows = detail.level ? [-0.6, -0.2, 0.22, 0.6] : [-0.5, 0.5];
  const sides = Math.max(7, detail.sides - 2);
  return rows.flatMap((z) => [-1, 1].flatMap((s) => {
    const tyre = cyl({ c: [s * 0.3, 0.14, z], r: 0.14, len: 0.11, axis: 'x', sides }, soft(STEEL));
    if (detail.level < 2) return [tyre];
    return [tyre, cyl({ c: [s * 0.31, 0.14, z], r: 0.055, len: 0.12, axis: 'x', sides: 8 }, soft('#ffe9b0'))];
  }));
}

function body(detail) {
  const dark = soft(STEEL);
  const parts = [
    ...wheels(detail),
    slab({ c: [0, 0.23, 0], size: [0.56, 0.13, 1.64] }, dark),
    cyl({ c: [0, 0.48, 0.2], r: 0.25, len: 0.9, axis: 'z', sides: detail.sides + 4 }, CLAY, 1),
    blob({ c: [0, 0.56, 0.6], r: [0.3, 0.25, 0.23], seg: detail.level ? detail.big : detail.mid }, soft(CREAM)),
    box({ c: [0, 0.46, -0.52], size: [0.62, 0.36, 0.5], radius: 0.11, detail }, CLAY, 0.9),
    slab({ c: [0, 0.67, -0.52], size: [0.54, 0.09, 0.44] }, { dark: '#9a9a9a', light: '#b8b8b8' }, 1),
    cyl({ c: [0, 0.77, 0.23], r: 0.08, len: 0.2, sides: detail.sides }, dark),
    cyl({ c: [0, 0.89, 0.23], r: 0.12, len: 0.07, sides: detail.sides }, soft(GOLD)),
    slab({ c: [0, 0.2, 0.84], size: [0.56, 0.11, 0.12] }, soft(GOLD)),
  ];
  if (detail.level > 0) {
    parts.push(blob({ c: [0, 0.72, -0.06], r: [0.11, 0.085, 0.11], seg: detail.small }, soft(GOLD)));
    parts.push(...[-1, 1].map((s) => slab({ c: [s * 0.312, 0.49, -0.52], size: [0.02, 0.16, 0.26] }, '#d6f1ff')));
  }
  return merge(parts);
}

export default {
  colour: '#ff6f61',
  length: 2,
  body,
  eyes: { at: [0, 0.775, 0.67], gap: 0.115, scale: 1, tilt: -1.12 },
  key: { at: [0, 0.69, -0.56], tilt: -0.15, scale: 1.3 },
  caps: [
    { at: [-0.1, 0.75, 0.46], tilt: -0.35, lean: 0.4, scale: 0.74 },
    { at: [0.15, 0.74, 0.44], tilt: -0.35, lean: -0.6, scale: 0.6 },
  ],
  zzz: [0.2, 1, 0.4],
};
