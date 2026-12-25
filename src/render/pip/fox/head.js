/**
 * @file Pip's head: the ball, ears, eyes and blush of the figure of all Pip
 * games, cheek tufts swept back, a nose at the end of the longer muzzle that is
 * made with the skin (tools/pip-fox), and his mouth under it. All in the numbers
 * of that shared head (pipModel.js); figure.js puts it on his neck.
 */

import { INK } from '../../toys/palette.js';
import { blob, ramp, surfaceZ } from '../../engine/geo.js';

const FUR = '#f07f2c';
const FUR_DARK = '#c25a18';
const CREAM = '#fff6de';
const fur = { dark: FUR_DARK, light: FUR };

/** The ball of his head. */
const BALL = { c: [0, 0.6, 0.03], r: [0.175, 0.148, 0.155] };

/** Puffy cheeks, a slightly flat top and a forehead that runs on into the muzzle. */
const rounded = (v, u) => {
  const low = Math.max(0, -u.y);
  v.x *= 1 + 0.16 * Math.sin(Math.min(1, low * 1.6) * Math.PI * 0.8) * Math.abs(u.x);
  if (u.y > 0.6) v.y -= (u.y - 0.6) * 0.02;
  if (u.z > 0 && u.y > 0) v.z *= 1 - 0.1 * u.z * u.y;
  if (u.y < -0.55) {
    const k = 1 - 0.1 * (-u.y - 0.55);
    v.x *= k;
    v.z *= k;
  }
};

const pointed = (v, u) => {
  const k = Math.max(0, u.y);
  v.x *= 1 - 0.82 * k ** 0.85;
  v.z *= 1 - 0.55 * k;
};

/** White cheeks and chin: the lower half of the face, widening to the sides. */
const face = (x, y, z, nx, ny, nz) => {
  const low = ramp(0.6, 0.545, y);
  const side = ramp(0.04, 0.1, Math.abs(x)) * ramp(0.625, 0.55, y);
  return Math.max(low * ramp(0.1, 0.5, nz), side * ramp(-0.1, 0.4, nz));
};

/** Where each bone of the head turns, in its numbers. */
export const JOINTS = Object.freeze({
  earL: [0.096, 0.69, 0], earR: [-0.096, 0.69, 0], gaze: [0, 0.628, 0.15], lids: [0, 0.7, 0.155], mouth: [0, 0.535, 0.19],
});

function ear(d, s) {
  const c = [0.1 * s, 0.77, 0];
  const rot = [-0.12, 0.28 * s, -0.26 * s];
  const tip = (x, y) => ramp(c[1] + 0.04, c[1] + 0.095, y);
  return [
    blob({ c, r: [0.064, 0.11, 0.03], seg: d.mid, shape: pointed, rot }, { ...fur, masks: [{ color: INK, w: tip }] }),
    blob({ c: [c[0] + 0.001 * s, c[1] - 0.014, 0.019], r: [0.035, 0.072, 0.015], seg: d.small, shape: pointed, rot }, CREAM),
  ];
}

/** A cheek tuft: a soft point, swept back. */
const tuft = (d, s) => blob({
  c: [s * 0.162, 0.545, 0.012], r: [0.05, 0.038, 0.048], seg: d.small,
  shape: (v, u) => {
    const k = Math.max(0, u.x * s);
    v.y *= 1 - 0.7 * k;
    v.z *= 1 - 0.7 * k;
    v.y -= 0.008 * k;
    v.z -= 0.014 * k;
  },
  rot: [0, s * 0.3, -s * 0.3],
}, CREAM);

const sides = [-1, 1];

/** A lid over each eye: the bone sits on top of them and pulls it down. */
const lids = (d) => sides.flatMap((s) => {
  const x = 0.07 * s;
  const z = surfaceZ(BALL, x, 0.628, 0);
  const rot = [0, s * 0.34, 0];
  return [
    blob({ c: [x, 0.63, z - 0.004], r: [0.058, 0.066, 0.034], seg: d.mid, rot }, FUR),
    blob({ c: [x, 0.605, z + 0.024], r: [0.035, 0.008, 0.01], seg: d.tiny, rot }, INK),
  ];
});

/**
 * The parts of his head by the bone that carries them: `inked` get an ink line, `plain` do not.
 * @param {typeof import('../../engine/geo.js').DETAIL['high']} d
 * @returns {Record<'inked'|'plain', [string, import('three').BufferGeometry[]][]>}
 */
export function headParts(d) {
  /** @type {[string, import('three').BufferGeometry[]][]} */
  const inked = [['head', [
    blob({ c: BALL.c, r: BALL.r, seg: d.big, shape: rounded }, { ...fur, gradient: 0.55, masks: [{ color: CREAM, w: face }] }),
    ...sides.map((s) => tuft(d, s)),
  ]], ['earL', ear(d, 1)], ['earR', ear(d, -1)]];
  const eyes = sides.map((s) => {
    const x = 0.07 * s;
    return blob({ c: [x, 0.63, surfaceZ(BALL, x, 0.628, 0.015)], r: [0.043, 0.05, 0.016], seg: d.mid, rot: [0, s * 0.34, 0] }, '#ffffff');
  });
  const blush = sides.map((s) => {
    const x = 0.118 * s;
    return blob({ c: [x, 0.566, surfaceZ(BALL, x, 0.568, 0.002)], r: [0.03, 0.021, 0.013], seg: d.small, rot: [0, s * 0.85, 0] }, '#ffab9a');
  });
  const pupils = sides.flatMap((s) => {
    const x = 0.07 * s;
    const z = surfaceZ(BALL, x, 0.628, 0.012);
    const rot = [0, s * 0.34, 0];
    return [
      blob({ c: [x, 0.627, z + 0.008], r: [0.031, 0.04, 0.018], seg: d.mid, rot }, INK),
      blob({ c: [x + 0.01, 0.644, z + 0.027], r: [0.012, 0.013, 0.006], seg: d.tiny, rot }, '#ffffff'),
    ];
  });
  const nose = blob({ c: [0, 0.574, 0.305], r: [0.028, 0.022, 0.022], seg: d.small }, INK);
  const mouth = [
    blob({ c: [0, 0.516, 0.232], r: [0.03, 0.024, 0.048], seg: d.small }, '#6d2a2b'),
    blob({ c: [0, 0.502, 0.245], r: [0.02, 0.01, 0.034], seg: d.tiny }, '#ff8f86'),
  ];
  /** @type {[string, import('three').BufferGeometry[]][]} */
  const plain = [['head', [...eyes, ...blush, nose]], ['gaze', pupils], ['lids', lids(d)], ['mouth', mouth]];
  return { inked, plain };
}
