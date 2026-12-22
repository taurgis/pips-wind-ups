/** @file The ladybird: a dark head with two feelers in front, a spotted dome behind. */

import { blob, merge, slab, soft, tube, CLAY } from '../engine/geo.js';
import { INK } from './palette.js';

const DARK = soft('#28324a');
const DOME = { c: [0, 0.2, -0.09], r: [0.33, 0.31, 0.34] };

/** A spot lying on the dome, at (x, z) from its middle. */
function spot(detail, x, z, size) {
  const [rx, ry, rz] = DOME.r;
  const y = ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2 - (z / rz) ** 2));
  const rot = [Math.atan2(z / (rz * rz), y / (ry * ry)), 0, -Math.atan2(x / (rx * rx), y / (ry * ry))];
  return blob({ c: [x, DOME.c[1] + y - 0.004, DOME.c[2] + z], r: [size, 0.022, size], seg: detail.tiny, rot }, INK);
}

/** The dome is flat underneath. */
const flatUnder = (v, u) => {
  if (u.y < 0) v.y *= 0.3;
};

function body(detail) {
  const colour = (t, theta, out) => out.set(INK);
  const parts = [
    blob({ ...DOME, seg: detail.big, shape: flatUnder }, CLAY, 1),
    blob({ c: [0, 0.33, 0.25], r: [0.23, 0.2, 0.19], seg: detail.big }, DARK),
    // The seam down the back.
    slab({ c: [0, DOME.c[1] + DOME.r[1] - 0.012, DOME.c[2] - 0.02], size: [0.03, 0.035, 0.3] }, INK),
    spot(detail, -0.19, -0.02, 0.078),
    spot(detail, 0.19, -0.02, 0.078),
    spot(detail, -0.13, -0.21, 0.062),
    spot(detail, 0.13, -0.21, 0.062),
  ];
  for (const s of [-1, 1]) {
    parts.push(tube({
      path: [[s * 0.11, 0.45, 0.3], [s * 0.15, 0.58, 0.36], [s * 0.21, 0.63, 0.43]],
      steps: detail.level ? 4 : 2, sides: detail.level ? 4 : 3, radius: () => 0.022, color: colour,
    }));
    parts.push(blob({ c: [s * 0.215, 0.635, 0.44], r: [0.052, 0.052, 0.052], seg: detail.small }, DARK));
    if (detail.level > 0) {
      parts.push(...[0.14, -0.08, -0.29].map((z) => blob({
        c: [s * 0.27, 0.07, z], r: [0.09, 0.055, 0.06], seg: detail.tiny,
      }, DARK)));
    } else {
      parts.push(slab({ c: [s * 0.25, 0.07, -0.08], size: [0.14, 0.09, 0.42] }, DARK));
    }
  }
  return merge(parts);
}

export default {
  colour: '#ff6f61',
  body,
  eyes: { at: [0, 0.505, 0.335], gap: 0.095, scale: 0.95, tilt: -0.9 },
  key: { at: [0, 0.47, -0.19], tilt: -0.55, scale: 1.15 },
  caps: [
    { at: [-0.1, 0.5, 0.17], tilt: -0.4, lean: 0.35, scale: 0.72 },
    { at: [0.17, 0.46, 0.15], tilt: -0.4, lean: -0.65, scale: 0.6 },
  ],
  zzz: [0.2, 0.85, -0.05],
};
