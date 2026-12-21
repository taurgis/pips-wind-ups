// Pip the fox, built the way Pocket Forts builds its fox cadet, in rest pose.
import * as THREE from 'three';
import { blob, limb, tube, spike, ring, surfaceZ, ramp, detailFor } from './geo.js';
import { mesh, windKey, INK } from './toys.js';

const WHITE = '#ffffff';
const SCARF = '#19b8d0';

/** Pear-shaped torso: wider at the belly, softer shoulders. */
const pear = (v, u) => {
  const w = 1 + 0.1 * -u.y;
  v.x *= w; v.z *= w;
  if (u.y < 0) v.z += 0.018 * -u.y * Math.max(0, u.z);
};

/** Head with puffy cheeks and a slightly flat top. */
const roundHead = (v, u) => {
  const low = Math.max(0, -u.y);
  const cheek = 1 + 0.1 * Math.sin(Math.min(1, low * 1.6) * Math.PI * 0.8) * Math.abs(u.x);
  v.x *= cheek;
  if (u.y > 0.6) v.y -= (u.y - 0.6) * 0.02;
  if (u.y < -0.55) { const k = 1 - 0.1 * (-u.y - 0.55); v.x *= k; v.z *= k; }
};

const mirror = (fn) => [fn(1), fn(-1)];

/** Two big glossy eyes glued to the head surface (+ catch-lights). */
function eyes(D, head, { x = 0.066, y = 0.625, w = 0.03, h = 0.037, depth = 0.015, pupil = INK }) {
  const out = [];
  for (const s of [1, -1]) {
    const ex = x * s;
    const ez = surfaceZ(head, ex, y, depth);
    const yaw = s * Math.asin(Math.min(0.9, Math.abs(ex - head.c[0]) / head.r[0])) * 0.8;
    out.push(blob({ c: [ex, y, ez], r: [w, h, 0.018], seg: D.pick([4, 3], [6, 4], [9, 6]), rot: [0, yaw, 0] }, pupil));
    out.push(blob({ c: [ex + 0.008, y + 0.014, ez + 0.012], r: [0.0115, 0.0125, 0.006], seg: D.pick([4, 3], [4, 3], [5, 3]), rot: [0, yaw, 0] }, WHITE));
    if (D.level >= 2) {
      out.push(blob({ c: [ex - 0.009, y - 0.016, ez + 0.011], r: [0.005, 0.005, 0.004], seg: [4, 3], rot: [0, yaw, 0] }, WHITE));
    }
  }
  return out;
}

/** Soft cheek blush discs on the head surface. */
function blush(D, head, color, { x = 0.108, y = 0.565 } = {}) {
  return mirror((s) => {
    const bx = x * s;
    const bz = surfaceZ(head, bx, y, 0.004);
    return blob({ c: [bx, y, bz], r: [0.03, 0.02, 0.012], seg: D.tiny, rot: [0, s * 0.85, 0] }, color);
  });
}

function nose(D, c, r = [0.02, 0.016, 0.016], color = INK) {
  return blob({ c, r, seg: D.small, shape: (v, u) => { if (u.y > 0.3) v.x *= 0.85; } }, color);
}

export function makePip() {
  const D = detailFor('high');
  const v = { fur: '#ec7c32', furDark: '#b34f16', cream: '#fff6de', blush: '#ffbfb0' };
  const head = { c: [0, 0.6, 0.03], r: [0.17, 0.142, 0.15] };
  const bodyB = { c: [0, 0.3, -0.005], r: [0.15, 0.178, 0.148] };
  const sock = '#3b2417';
  const bellyW = (x, y, z, nx, ny, nz) => ramp(1.05, 0.7, Math.hypot(x / 0.085, (y - 0.29) / 0.14)) * ramp(0.05, 0.45, nz);
  const faceW = (x, y, z, nx, ny, nz) => {
    // white cheeks + muzzle sweep: lower half of the face, widening to the sides
    const low = ramp(0.6, 0.545, y);
    const side = ramp(0.04, 0.1, Math.abs(x)) * ramp(0.62, 0.55, y);
    return Math.max(low * ramp(0.1, 0.5, nz), side * ramp(-0.1, 0.4, nz));
  };
  const earShape = (vv, u) => {
    const k = Math.max(0, u.y);
    vv.x *= 1 - 0.82 * Math.pow(k, 0.85);
    vv.z *= 1 - 0.55 * k;
  };
  const ear = (s) => {
    const ec = [0.096 * s, 0.775, 0.0];
    const rot = [-0.12, 0, -0.24 * s];
    const tipY = ec[1] + 0.07;
    return [
      blob({ c: ec, r: [0.058, 0.1, 0.027], seg: D.mid, shape: earShape, rot }, {
        dark: v.furDark, light: v.fur, gradient: 0.5,
        masks: [{ color: INK, w: (x, y) => ramp(tipY - 0.03, tipY + 0.025, y) }],
      }),
      blob({ c: [ec[0] + 0.001 * s, ec[1] - 0.012, 0.016], r: [0.032, 0.066, 0.014], seg: D.tiny, shape: earShape, rot }, v.cream),
    ];
  };
  const brushPath = [[0, 0.38, -0.14], [0, 0.37, -0.24], [0, 0.43, -0.33], [0, 0.52, -0.39], [0, 0.59, -0.45]];
  const brush = tube({
    path: brushPath, steps: D.tubeSteps, ring: D.tubeRing,
    radius: (t) => 0.032 + 0.058 * Math.sin(Math.PI * Math.pow(Math.min(1, t * 0.98), 0.8)),
    wobble: D.level >= 2 ? (t, th) => 0.04 * Math.sin(t * 20 + th * 3) : null,
    color: (t, th, out) => {
      out.set(v.furDark).lerp(new THREE.Color(v.fur), ramp(0.0, 0.4, t));
      out.lerp(new THREE.Color(v.cream), ramp(0.68, 0.8, t));
      out.multiplyScalar(0.9 + 0.1 * Math.cos(th));
    },
  });
  const paws = [];
  for (const [x, z] of [[0.075, 0.085], [-0.075, 0.085], [0.085, -0.06], [-0.085, -0.06]]) {
    paws.push(limb({ x, z, yTop: 0.2, yBot: 0.03, rTop: 0.034, rBot: 0.025, radial: D.radial, round: 1 }, '#3b2417'));
    paws.push(blob({ c: [x, 0.022, z + 0.02], r: [0.036, 0.024, 0.055], seg: D.small }, '#3b2417'));
  }
  const scarf = [
    ring({ c: [0, 0.455, 0.02], radius: 0.13, tube: 0.026, rot: [Math.PI / 2 + 0.22, 0, 0], seg: [8, 22], color: SCARF, squash: [1, 1, 0.92] }),
    blob({ c: [0.055, 0.41, -0.11], r: [0.036, 0.075, 0.013], seg: D.mid, rot: [0.55, 0, 0.3] }, SCARF),
  ];
  const group = new THREE.Group();
  group.add(mesh([
        blob({ ...bodyB, seg: D.big, shape: pear }, { dark: v.furDark, light: v.fur, masks: [{ color: v.cream, w: bellyW }] }),
        blob({ c: head.c, r: head.r, seg: D.big, shape: (vv, u) => { roundHead(vv, u); if (u.y < -0.1) { const k = 1 + 0.06 * Math.abs(u.x); vv.x *= k; } } }, {
          dark: v.furDark, light: v.fur, gradient: 0.55, masks: [{ color: v.cream, w: faceW }],
        }),
        // snout: long and tapered, cream underside
        blob({ c: [0, 0.572, 0.19], r: [0.05, 0.043, 0.088], seg: D.mid, shape: (vv, u) => { const k = Math.max(0, u.z); vv.x *= 1 - 0.45 * k; vv.y *= 1 - 0.4 * k; } }, {
          dark: v.cream, light: v.fur, gradient: 0.35,
          masks: [{ color: v.cream, w: (x, y, z, nx, ny) => ramp(0.2, -0.3, ny) }],
        }),
        nose(D, [0, 0.58, 0.272], [0.024, 0.02, 0.02]),
        ...eyes(D, head, { x: 0.066, y: 0.628, w: 0.028, h: 0.036 }),
        ...blush(D, head, v.blush, { x: 0.112, y: 0.57 }),
        ...ear(1), ...ear(-1),
        ...(D.level >= 1 ? mirror((s) => spike({
          at: [0.15 * s, 0.57, 0.035], dir: [1.1 * s, -0.25, 0.35], length: 0.065, radius: 0.026, radial: D.pick(3, 4, 4), base: v.cream, tip: v.cream,
        })) : []),
        ...mirror((s) => blob({ c: [0.06 * s, 0.37, 0.124], r: [0.028, 0.022, 0.024], seg: D.small }, v.fur)),
        ...paws,
        ...scarf,
  ]));
  group.add(mesh([brush], { outline: false })); // the swept tail has no clean ink hull
  const key = windKey(0.7);
  key.group.position.set(0, 0.38, -0.17);
  key.group.rotation.x = -0.9;
  group.add(key.group);
  return { group, key };
}
