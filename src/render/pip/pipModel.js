/**
 * @file Pip the fox, sitting, with his own wind-up key. The head follows the fox
 * cadet of Pip's Pocket Forts (MIT, same author).
 *
 * One skinned mesh: every piece is tied to one bone, so a pose only turns bones
 * and Pip stays one draw call (plus his ink line and shadow).
 */

import { BufferAttribute, Color } from 'three';
import { blob, cyl, merge, ramp, ring, surfaceZ, tube } from '../engine/geo.js';
import { key } from '../toys/parts.js';
import { INK } from '../toys/palette.js';

/** Pip is built small and scaled up, so the ink line is as thin as on the toys. */
export const SIZE = 2;

/** How far the key leans back out of him, in radians. */
export const KEY_LEAN = 1.05;

/** `at` is the joint in model units, before scaling. Parents come first. */
export const BONES = Object.freeze([
  { name: 'body', parent: null, at: [0, 0.02, 0] },
  { name: 'head', parent: 'body', at: [0, 0.46, 0.01] },
  { name: 'earL', parent: 'head', at: [0.096, 0.71, 0] },
  { name: 'earR', parent: 'head', at: [-0.096, 0.71, 0] },
  { name: 'eyes', parent: 'head', at: [0, 0.628, 0.15] },
  { name: 'lids', parent: 'head', at: [0, 0.628, 0.155] },
  { name: 'armL', parent: 'body', at: [0.075, 0.37, 0.08] },
  { name: 'armR', parent: 'body', at: [-0.075, 0.37, 0.08] },
  { name: 'tail', parent: 'body', at: [0, 0.1, -0.11] },
  { name: 'key', parent: 'body', at: [0, 0.34, -0.13] },
]);

const FUR = '#f07f2c';
const FUR_DARK = '#c25a18';
const CREAM = '#fff6de';
const SOCK = '#3b2417';
const SCARF = '#19b8d0';

const fur = { dark: FUR_DARK, light: FUR };

/** Puffy cheeks and a slightly flat top. */
const roundHead = (v, u) => {
  const low = Math.max(0, -u.y);
  v.x *= 1 + 0.16 * Math.sin(Math.min(1, low * 1.6) * Math.PI * 0.8) * Math.abs(u.x);
  if (u.y > 0.6) v.y -= (u.y - 0.6) * 0.02;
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

const HEAD = { c: [0, 0.6, 0.03], r: [0.175, 0.148, 0.155] };

function bodyParts(d) {
  const belly = (x, y, z, nx, ny, nz) => ramp(1.05, 0.7, Math.hypot(x / 0.085, (y - 0.27) / 0.15)) * ramp(0.05, 0.45, nz);
  const scarfTail = blob({ c: [0.06, 0.4, 0.14], r: [0.036, 0.075, 0.015], seg: d.small, rot: [-0.35, 0, 0.35] }, SCARF);
  return [
    blob({
      c: [0, 0.27, -0.01], r: [0.145, 0.2, 0.135], seg: d.big,
      shape: (v, u) => {
        const wide = 1 + 0.16 * -u.y;
        v.x *= wide;
        v.z *= wide;
      },
    }, { ...fur, masks: [{ color: CREAM, w: belly }] }),
    // Haunches and back feet: he sits.
    ...[-1, 1].flatMap((s) => [
      blob({ c: [s * 0.125, 0.12, -0.02], r: [0.085, 0.11, 0.12], seg: d.mid }, fur),
      blob({ c: [s * 0.15, 0.03, 0.1], r: [0.048, 0.032, 0.09], seg: d.small }, SOCK),
    ]),
    ring({ c: [0, 0.45, 0.01], radius: 0.112, tube: 0.03, rot: [Math.PI / 2 + 0.2, 0, 0], seg: d.ring }, SCARF),
    scarfTail,
  ];
}

function armParts(d, s) {
  return [
    cyl({ c: [s * 0.072, 0.22, 0.095], r: 0.038, top: 0.05, len: 0.29, sides: d.sides, rot: [-0.09, 0, 0] }, fur),
    cyl({ c: [s * 0.072, 0.075, 0.108], r: 0.034, top: 0.039, len: 0.09, sides: d.sides }, SOCK),
    blob({ c: [s * 0.072, 0.038, 0.132], r: [0.048, 0.04, 0.066], seg: d.small }, SOCK),
  ];
}

function headParts(d) {
  const face = (x, y, z, nx, ny, nz) => {
    // White cheeks and muzzle: the lower half of the face, widening to the sides.
    const low = ramp(0.6, 0.545, y);
    const side = ramp(0.04, 0.1, Math.abs(x)) * ramp(0.625, 0.55, y);
    return Math.max(low * ramp(0.1, 0.5, nz), side * ramp(-0.1, 0.4, nz));
  };
  const parts = [
    blob({ c: HEAD.c, r: HEAD.r, seg: d.big, shape: roundHead }, { ...fur, gradient: 0.55, masks: [{ color: CREAM, w: face }] }),
    blob({
      c: [0, 0.57, 0.19], r: [0.052, 0.044, 0.088], seg: d.mid,
      shape: (v, u) => {
        const k = Math.max(0, u.z);
        v.x *= 1 - 0.45 * k;
        v.y *= 1 - 0.4 * k;
      },
    }, { dark: CREAM, light: FUR, gradient: 0.35, masks: [{ color: CREAM, w: (x, y, z, nx, ny) => ramp(0.2, -0.3, ny) }] }),
    blob({ c: [0, 0.58, 0.272], r: [0.027, 0.022, 0.022], seg: d.small }, INK),
  ];
  for (const s of [-1, 1]) {
    const x = 0.112 * s;
    parts.push(blob({ c: [x, 0.568, surfaceZ(HEAD, x, 0.568, 0.002)], r: [0.032, 0.022, 0.013], seg: d.tiny, rot: [0, s * 0.85, 0] }, '#ffab9a'));
    // Cheek tufts.
    parts.push(cyl({ c: [s * 0.185, 0.552, 0.035], r: 0.03, top: 0.001, len: 0.075, sides: d.tiny[0], rot: [0, 0, -s * 1.85] }, CREAM));
  }
  return parts;
}

function earParts(d, s) {
  const c = [0.1 * s, 0.77, 0];
  const rot = [-0.12, 0, -0.26 * s];
  const tip = (x, y) => ramp(c[1] + 0.04, c[1] + 0.095, y);
  return [
    blob({ c, r: [0.064, 0.11, 0.03], seg: d.mid, shape: pointed, rot }, { ...fur, masks: [{ color: INK, w: tip }] }),
    blob({ c: [c[0] + 0.001 * s, c[1] - 0.014, 0.019], r: [0.035, 0.072, 0.015], seg: d.small, shape: pointed, rot }, CREAM),
  ];
}

function eyeParts(d) {
  return [-1, 1].flatMap((s) => {
    const x = 0.07 * s;
    const z = surfaceZ(HEAD, x, 0.628, 0.012);
    const rot = [0, s * 0.34, 0];
    return [
      blob({ c: [x, 0.63, z - 0.003], r: [0.045, 0.053, 0.016], seg: d.mid, rot }, '#ffffff'),
      blob({ c: [x, 0.627, z + 0.008], r: [0.032, 0.042, 0.018], seg: d.mid, rot }, INK),
      blob({ c: [x + 0.01, 0.644, z + 0.027], r: [0.013, 0.014, 0.006], seg: d.tiny, rot }, '#ffffff'),
    ];
  });
}

/** Closed eyes: a fur lid with a dark curve. Shown by scaling this bone. */
function lidParts(d) {
  return [-1, 1].flatMap((s) => {
    const x = 0.07 * s;
    const z = surfaceZ(HEAD, x, 0.628, 0.0);
    const rot = [0, s * 0.34, 0];
    return [
      blob({ c: [x, 0.63, z - 0.006], r: [0.048, 0.056, 0.026], seg: d.mid, rot }, FUR),
      ring({ c: [x, 0.636, z + 0.022], radius: 0.031, tube: 0.008, rot: [0, s * 0.34, Math.PI], seg: d.ring, arc: Math.PI }, INK),
    ];
  });
}

/** Curls round his left side and ends in a cream tip beside him. */
function tailPart(d) {
  const [steps, sides] = d.tube;
  const dark = new Color(FUR_DARK);
  const light = new Color(FUR);
  const cream = new Color(CREAM);
  return tube({
    path: [[0, 0.1, -0.11], [0.14, 0.07, -0.19], [0.27, 0.09, -0.1], [0.31, 0.16, 0.03], [0.28, 0.29, 0.07]],
    steps: steps + 2,
    sides,
    radius: (t) => 0.034 + 0.062 * Math.sin(Math.PI * Math.min(1, t * 0.96) ** 0.85),
    color: (t, theta, out) => {
      out.copy(dark).lerp(light, ramp(0, 0.4, t)).lerp(cream, ramp(0.66, 0.78, t));
      out.multiplyScalar(0.92 + 0.08 * Math.cos(theta));
    },
  });
}

/** His wind-up key, leaning out of his back. */
function keyPart(d) {
  const geometry = key(d);
  geometry.scale(0.95, 0.95, 0.95);
  geometry.rotateX(-KEY_LEAN);
  geometry.translate(0, 0.34, -0.13);
  return geometry;
}

/** Tie every vertex of a piece to one bone. */
function tie(geometry, name) {
  const count = geometry.attributes.position.count;
  const index = BONES.findIndex((bone) => bone.name === name);
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    skinIndex[i * 4] = index;
    skinWeight[i * 4] = 1;
  }
  geometry.setAttribute('skinIndex', new BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(skinWeight, 4));
  return geometry;
}

/** @param {typeof import('../engine/geo.js').DETAIL['high']} d */
export function pipGeometry(d) {
  const pieces = [
    ['body', bodyParts(d)],
    ['head', headParts(d)],
    ['earL', earParts(d, 1)],
    ['earR', earParts(d, -1)],
    ['eyes', eyeParts(d)],
    ['lids', lidParts(d)],
    ['armL', armParts(d, 1)],
    ['armR', armParts(d, -1)],
    ['tail', [tailPart(d)]],
    ['key', [keyPart(d)]],
  ];
  const geometry = merge(pieces.flatMap(([bone, list]) => list.map((g) => tie(g, bone))));
  geometry.scale(SIZE, SIZE, SIZE);
  return geometry;
}
