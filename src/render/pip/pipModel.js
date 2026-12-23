/**
 * @file Pip the fox, sitting: his shapes and the bones they hang on. The head
 * follows the fox cadet of Pip's Pocket Forts (MIT, same author).
 *
 * One skinned mesh, so Pip stays one draw call plus his ink line and shadow. The
 * small things of his face come last and get no ink line.
 * His body, arms and tail hang on two bones at a time where they bend, so they
 * curve instead of breaking.
 */

import { BufferAttribute, Color } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { blob, merge, ramp, ring, surfaceZ, tube } from '../engine/geo.js';
import { INK } from '../toys/palette.js';
import { extraBones, extraParts } from './extras.js';

/** Pip is built small and scaled up, so the ink line is as thin as on everything else. */
export const SIZE = 2;

/** Where each tail bone sits; the last point is the tip. */
const TAIL = [[0, 0.1, -0.11], [0.14, 0.07, -0.19], [0.27, 0.09, -0.1], [0.31, 0.16, 0.03], [0.28, 0.29, 0.07]];

/** `at` is the joint in model units, before scaling. Parents come first; no parent is the floor. */
export const BONES = Object.freeze([
  { name: 'hips', parent: null, at: [0, 0.1, -0.02] },
  { name: 'chest', parent: 'hips', at: [0, 0.26, -0.01] },
  { name: 'head', parent: 'chest', at: [0, 0.46, 0.01] },
  { name: 'earL', parent: 'head', at: [0.096, 0.69, 0] },
  { name: 'earR', parent: 'head', at: [-0.096, 0.69, 0] },
  { name: 'gaze', parent: 'head', at: [0, 0.628, 0.15] },
  { name: 'lids', parent: 'head', at: [0, 0.7, 0.155] },
  { name: 'mouth', parent: 'head', at: [0, 0.55, 0.19] },
  { name: 'scarf', parent: 'chest', at: [0.045, 0.445, 0.115] },
  { name: 'armL', parent: 'chest', at: [0.076, 0.36, 0.06] },
  { name: 'foreL', parent: 'armL', at: [0.074, 0.215, 0.062] },
  { name: 'pawL', parent: 'foreL', at: [0.072, 0.075, 0.108] },
  { name: 'armR', parent: 'chest', at: [-0.076, 0.36, 0.06] },
  { name: 'foreR', parent: 'armR', at: [-0.074, 0.215, 0.062] },
  { name: 'pawR', parent: 'foreR', at: [-0.072, 0.075, 0.108] },
  { name: 'footL', parent: null, at: [0.15, 0.03, 0.05] },
  { name: 'footR', parent: null, at: [-0.15, 0.03, 0.05] },
  { name: 'tail1', parent: 'hips', at: TAIL[0] },
  { name: 'tail2', parent: 'tail1', at: TAIL[1] },
  { name: 'tail3', parent: 'tail2', at: TAIL[2] },
  { name: 'tail4', parent: 'tail3', at: TAIL[3] },
  ...extraBones,
]);

const FUR = '#f07f2c';
const FUR_DARK = '#c25a18';
const CREAM = '#fff6de';
const SOCK = '#3b2417';
const SCARF = '#19b8d0';

const fur = { dark: FUR_DARK, light: FUR };
const at = (name) => BONES.find((bone) => bone.name === name).at;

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

function trunk(d) {
  const belly = (x, y, z, nx, ny, nz) => ramp(1.05, 0.7, Math.hypot(x / 0.085, (y - 0.27) / 0.15)) * ramp(0.05, 0.45, nz);
  return blob({
    c: [0, 0.275, -0.01], r: [0.145, 0.205, 0.135], seg: d.big,
    shape: (v, u) => {
      const wide = 1 + 0.16 * -u.y;
      v.x *= wide;
      v.z *= wide;
    },
  }, { ...fur, masks: [{ color: CREAM, w: belly }] });
}

/** From shoulder to wrist in one piece, so the elbow can bend. */
function arm(d, side) {
  const sock = new Color(SOCK);
  const dark = new Color(FUR_DARK);
  const light = new Color(FUR);
  const [shoulder, elbow, wrist] = [at(`arm${side}`), at(`fore${side}`), at(`paw${side}`)];
  return tube({
    path: [[shoulder[0], shoulder[1] + 0.02, shoulder[2] - 0.01], [elbow[0], elbow[1], elbow[2] + 0.006], [wrist[0], wrist[1] - 0.012, wrist[2]]],
    steps: d.arm[0],
    sides: d.arm[1],
    radius: (t) => (0.053 - 0.015 * t) * (t < 0.01 ? 0.55 : 1),
    color: (t, theta, out) => {
      out.copy(dark).lerp(light, 0.45 + 0.4 * (1 - t)).lerp(sock, ramp(0.76, 0.82, t));
    },
  });
}

const paw = (d, side) => blob({ c: [at(`paw${side}`)[0], 0.038, 0.132], r: [0.048, 0.04, 0.066], seg: d.small }, SOCK);

/** The part of a hind leg that only shows when he leaves the floor. */
function shin(d, side) {
  const s = side === 'L' ? 1 : -1;
  const sock = new Color(SOCK);
  return tube({
    path: [[s * 0.128, 0.12, -0.01], [s * 0.14, 0.07, 0.03], [s * 0.15, 0.035, 0.05]],
    steps: 3,
    sides: d.tiny[0],
    radius: () => 0.036,
    color: (t, theta, out) => out.copy(sock),
  });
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
    parts.push(tuft(d, s));
    const eye = 0.07 * s;
    parts.push(blob({ c: [eye, 0.63, surfaceZ(HEAD, eye, 0.628, 0.015)], r: [0.045, 0.053, 0.016], seg: d.mid, rot: [0, s * 0.34, 0] }, '#ffffff'));
  }
  return parts;
}

const blush = (d) => [-1, 1].map((s) => {
  const x = 0.112 * s;
  return blob({ c: [x, 0.568, surfaceZ(HEAD, x, 0.568, 0.002)], r: [0.034, 0.024, 0.013], seg: d.small, rot: [0, s * 0.85, 0] }, '#ffab9a');
});

/** A cheek tuft: a soft point that sticks out sideways. */
const tuft = (d, s) => blob({
  c: [s * 0.178, 0.552, 0.035], r: [0.05, 0.027, 0.027], seg: d.tiny,
  shape: (v, u) => {
    const k = Math.max(0, u.x * s);
    v.y *= 1 - 0.85 * k;
    v.z *= 1 - 0.85 * k;
  },
  rot: [0, 0, -s * 0.28],
}, CREAM);

function ear(d, s) {
  const c = [0.1 * s, 0.77, 0];
  const rot = [-0.12, 0, -0.26 * s];
  const tip = (x, y) => ramp(c[1] + 0.04, c[1] + 0.095, y);
  return [
    blob({ c, r: [0.064, 0.11, 0.03], seg: d.mid, shape: pointed, rot }, { ...fur, masks: [{ color: INK, w: tip }] }),
    blob({ c: [c[0] + 0.001 * s, c[1] - 0.014, 0.019], r: [0.035, 0.072, 0.015], seg: d.small, shape: pointed, rot }, CREAM),
  ];
}

/** The dark of his eyes with its shine: this is what looks at something. */
const pupils = (d) => [-1, 1].flatMap((s) => {
  const x = 0.07 * s;
  const z = surfaceZ(HEAD, x, 0.628, 0.012);
  const rot = [0, s * 0.34, 0];
  return [
    blob({ c: [x, 0.627, z + 0.008], r: [0.032, 0.042, 0.018], seg: d.mid, rot }, INK),
    blob({ c: [x + 0.01, 0.644, z + 0.027], r: [0.013, 0.014, 0.006], seg: d.tiny, rot }, '#ffffff'),
  ];
});

/** Closed eyes: a fur lid with a dark curve. The bone sits on top and pulls it down over the whole eye. */
const lids = (d) => [-1, 1].flatMap((s) => {
  const x = 0.07 * s;
  const z = surfaceZ(HEAD, x, 0.628, 0);
  const rot = [0, s * 0.34, 0];
  return [
    blob({ c: [x, 0.63, z - 0.004], r: [0.06, 0.068, 0.034], seg: d.mid, rot }, FUR),
    ring({ c: [x, 0.624, z + 0.025], radius: 0.036, tube: 0.0095, rot: [0, s * 0.34, Math.PI], seg: d.ring, arc: Math.PI }, INK),
  ];
});

/** Folded away inside his muzzle until he laughs, talks or yawns. */
const mouth = (d) => [
  blob({ c: [0, 0.529, 0.2], r: [0.042, 0.03, 0.046], seg: d.small }, '#6d2a2b'),
  blob({ c: [0, 0.512, 0.218], r: [0.028, 0.013, 0.034], seg: d.tiny }, '#ff8f86'),
];

/** Curls round his left side and ends in a cream tip beside him. */
function tail(d) {
  const [steps, sides] = d.tube;
  const dark = new Color(FUR_DARK);
  const light = new Color(FUR);
  const cream = new Color(CREAM);
  return tube({
    path: TAIL,
    steps: steps + 2,
    sides,
    radius: (t) => 0.034 + 0.062 * Math.sin(Math.PI * Math.min(1, t * 0.96) ** 0.85),
    color: (t, theta, out) => {
      out.copy(dark).lerp(light, ramp(0, 0.4, t)).lerp(cream, ramp(0.66, 0.78, t));
      out.multiplyScalar(0.92 + 0.08 * Math.cos(theta));
    },
  });
}

/**
 * Hang a shape on its bones. `chain` is a bone, or a list of bones from one end
 * to the other with `along(x, y, z)` telling how far a point is, in bones: 1.3
 * hangs for 0.7 on the second and 0.3 on the third.
 */
function tie(geometry, chain, along = null) {
  const names = [chain].flat();
  const index = names.map((name) => BONES.findIndex((bone) => bone.name === name));
  const place = geometry.attributes.position;
  const skinIndex = new Uint16Array(place.count * 4);
  const skinWeight = new Float32Array(place.count * 4);
  for (let i = 0; i < place.count; i++) {
    const far = along ? Math.max(0, Math.min(names.length - 1, along(place.getX(i), place.getY(i), place.getZ(i)))) : 0;
    const first = Math.min(names.length - 1, Math.floor(far));
    skinIndex.set([index[first], index[Math.min(names.length - 1, first + 1)]], i * 4);
    skinWeight.set([1 - (far - first), far - first], i * 4);
  }
  geometry.setAttribute('skinIndex', new BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(skinWeight, 4));
  return geometry;
}

/** How far along the tail a point is: the nearest place on the line through its bones. */
function alongTail(x, y, z) {
  let best = Infinity;
  let far = 0;
  for (let i = 0; i < TAIL.length - 1; i++) {
    const [a, b] = [TAIL[i], TAIL[i + 1]];
    const way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const from = [x - a[0], y - a[1], z - a[2]];
    const long = way[0] ** 2 + way[1] ** 2 + way[2] ** 2;
    const k = Math.max(0, Math.min(1, (from[0] * way[0] + from[1] * way[1] + from[2] * way[2]) / long));
    const off = Math.hypot(from[0] - way[0] * k, from[1] - way[1] * k, from[2] - way[2] * k);
    if (off < best) {
      best = off;
      far = i + k;
    }
  }
  return far - 0.5; // each joint bends the tail around itself, not only behind it
}

/**
 * The making of him in parts, for a screen that may not stand still for all of it
 * at once: run every one of `steps`, then `join` gives the geometry.
 * @param {typeof import('../engine/geo.js').DETAIL['high']} detail
 *
 * @internal
 */
export function pipShapes(detail) {
  const d = { arm: [Math.max(5, detail.tube[0] - 2), Math.max(6, detail.sides - 4)], ...detail };
  const rigid = (bone, list) => list.map((g) => tie(g, bone));
  const side = (name) => {
    const s = name === 'L' ? 1 : -1;
    const [elbow, wrist] = [at(`fore${name}`)[1], at(`paw${name}`)[1]];
    return [
      tie(arm(d, name), ['chest', `arm${name}`, `fore${name}`, `paw${name}`], (x, y) => ramp(0.4, 0.33, y) + ramp(elbow + 0.05, elbow - 0.05, y) + ramp(wrist + 0.03, wrist - 0.02, y)),
      tie(paw(d, name), `paw${name}`),
      tie(blob({ c: [s * 0.125, 0.12, -0.02], r: [0.085, 0.11, 0.12], seg: d.mid }, fur), 'hips'),
      tie(shin(d, name), ['hips', `foot${name}`], (x, y) => ramp(0.11, 0.045, y)),
      tie(blob({ c: [s * 0.15, 0.03, 0.1], r: [0.048, 0.032, 0.09], seg: d.small }, SOCK), `foot${name}`),
      ...rigid(`ear${name}`, ear(d, s)),
    ];
  };
  const inked = [
    () => [
      tie(trunk(d), ['hips', 'chest'], (x, y) => ramp(0.15, 0.37, y)),
    ],
    () => [
      tie(ring({ c: [0, 0.45, 0.01], radius: 0.112, tube: 0.031, rot: [Math.PI / 2 + 0.2, 0, 0], seg: d.ring }, SCARF), ['chest', 'head'], () => 0.4),
      tie(blob({ c: [0.06, 0.4, 0.14], r: [0.036, 0.075, 0.015], seg: d.small, rot: [-0.35, 0, 0.35] }, SCARF), 'scarf'),
    ],
    () => side('L'),
    () => side('R'),
    () => rigid('head', headParts(d)),
    () => [
      ...rigid('gaze', pupils(d)),
      tie(tail(d), ['tail1', 'tail2', 'tail3', 'tail4'], alongTail),
      ...extraParts(d).flatMap(([bone, list]) => rigid(bone, list)),
    ],
  ];
  const plain = () => [...rigid('head', blush(d)), ...rigid('lids', lids(d)), ...rigid('mouth', mouth(d))];
  const made = [];
  return {
    // The scarf is made first: it is small, and whatever runs first is slow.
    steps: [1, 0, ...[...inked.keys()].slice(2), inked.length].flatMap((i) => {
      let parts;
      return [() => { parts = (inked[i] ?? plain)(); }, () => { made[i] = merge(parts); }];
    }),
    join() {
      const line = made.slice(0, inked.length).reduce((sum, { index }) => sum + index.count, 0);
      // Already welded and given their ink directions, part by part.
      const geometry = mergeGeometries(made, false);
      for (const part of made) part.dispose();
      geometry.scale(SIZE, SIZE, SIZE);
      geometry.userData.line = line;
      return geometry;
    },
  };
}

/**
 * All of him in one geometry; `userData.line` tells how much of its index gets
 * an ink line.
 * @param {typeof import('../engine/geo.js').DETAIL['high']} detail
 */
export function pipGeometry(detail) {
  const { steps, join } = pipShapes(detail);
  for (const step of steps) step();
  return join();
}
