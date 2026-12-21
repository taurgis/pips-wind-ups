/** @file The robot: a square head with a cream face plate in front, the key behind. */

import { blob, box, cyl, merge, slab, soft, CLAY } from '../engine/geo.js';
import { CREAM, GOLD, PINK, STEEL } from './palette.js';

const HEAD_TILT = 0.26; // the top of the head slopes to the front, towards the face

/** A point on the head, given relative to its centre before the tilt. */
const onHead = (x, y, z) => [
  x, 0.55 + y * Math.cos(HEAD_TILT) - z * Math.sin(HEAD_TILT),
  0.04 + y * Math.sin(HEAD_TILT) + z * Math.cos(HEAD_TILT),
];

function body(detail) {
  const rot = [HEAD_TILT, 0, 0];
  const parts = [
    ...[-1, 1].map((s) => {
      const foot = { c: [s * 0.15, 0.075, 0.08], size: [0.21, 0.15, 0.36] };
      return detail.level ? box({ ...foot, radius: 0.06, detail }, soft(STEEL)) : slab(foot, soft(STEEL));
    }),
    box({ c: [0, 0.27, -0.02], size: [0.52, 0.32, 0.42], radius: 0.11, detail }, CLAY, 1),
    box({ c: [0, 0.55, 0.04], size: [0.66, 0.34, 0.5], radius: 0.13, rot, detail }, CLAY, 0.85),
    box({ c: onHead(0, 0.17, 0.07), size: [0.5, 0.07, 0.34], radius: 0.033, rot, detail }, soft(CREAM)),
    ...[-1, 1].map((s) => blob({ c: [s * 0.32, 0.27, 0.07], r: [0.08, 0.08, 0.14], seg: detail.small }, CLAY, 0.7)),
    cyl({ c: [0, 0.76, -0.13], r: 0.02, len: 0.14, sides: detail.sides }, soft(STEEL)),
    blob({ c: [0, 0.85, -0.13], r: [0.058, 0.058, 0.058], seg: detail.small }, soft(PINK)),
  ];
  if (detail.level > 0) {
    // Gold bolts for ears, a smile and two rosy cheeks on the face plate.
    parts.push(...[-1, 1].map((s) => cyl({ c: [s * 0.34, 0.54, 0.03], r: 0.075, len: 0.08, axis: 'x', sides: detail.sides }, soft(GOLD))));
    parts.push(slab({ c: onHead(0, 0.212, 0.2), size: [0.14, 0.02, 0.028], rot }, STEEL));
    parts.push(...[-1, 1].map((s) => blob({ c: onHead(s * 0.19, 0.205, 0.16), r: [0.04, 0.012, 0.03], seg: detail.tiny, rot }, PINK)));
  }
  return merge(parts);
}

export default {
  colour: '#3a86ff',
  body,
  eyes: { at: onHead(0, 0.215, 0.055), gap: 0.11, scale: 1.05, tilt: HEAD_TILT - Math.PI / 2 },
  key: { at: [0, 0.34, -0.25], tilt: -0.75, scale: 1.3 },
  caps: [
    { at: [-0.1, 0.71, -0.07], tilt: -0.45, lean: 0.3, scale: 0.8 },
    { at: [0.16, 0.7, -0.06], tilt: -0.5, lean: -0.55, scale: 0.64 },
  ],
  zzz: [0.2, 0.95, -0.05],
};
