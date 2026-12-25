/**
 * @file The soft shapes of Pip's skin round the joints of rig.js, the colour of
 * every place on it and how far each bone carries it. Measured by eye against
 * photographs of red foxes: deep chest, narrow waist, thighs that grow out of
 * the body, black stockings, a full tail with a white tip.
 */

import { BONES, joint, ORIGIN, restJoints, SIDES, TAIL_R } from '../../src/render/pip/fox/rig.js';
import { cone, egg, join, smin } from './field.mjs';

const J = restJoints();
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** A place given as if he were not moved back to his middle. */
const at = (x, y, z) => [x, y, z - ORIGIN];

/** A smooth curve through points (Catmull-Rom). */
function spline(list, u) {
  const i = Math.min(list.length - 2, Math.floor(u));
  const k = u - i;
  const [p0, p1, p2, p3] = [list[Math.max(0, i - 1)], list[i], list[i + 1], list[Math.min(list.length - 1, i + 2)]];
  return p1.map((_, a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * k + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * k * k + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * k * k * k));
}

/** Each shape with the bone that carries it and the part it belongs to. */
function shapes() {
  const groups = {};
  const put = (group, bone, f, k) => (groups[group] ??= []).push({ bone, f, k });
  // Rump, narrow waist, deep chest, neck.
  put('torso', 'pelvis', egg(at(0, 0.296, -0.128), [0.086, 0.09, 0.1]), 0.025);
  put('torso', 'mid', cone(at(0, 0.306, -0.11), at(0, 0.31, 0.03), 0.079, 0.084), 0.028);
  put('torso', 'chest', egg(at(0, 0.283, 0.062), [0.095, 0.112, 0.112], -0.12), 0.028);
  put('torso', 'neck', cone(at(0, 0.315, 0.1), at(0, 0.45, 0.18), 0.082, 0.07), 0.04);
  for (const [s, x] of SIDES) {
    const [front, hind] = [`front${s}`, `hind${s}`];
    const [sh, el, ca, fp] = [J[`sh${s}`], J[`el${s}`], J[`ca${s}`], J[`fp${s}`]];
    put(front, `upper${s}`, cone(add(sh, [-0.006 * x, 0.015, 0]), el, 0.048, 0.029), 0.02);
    put(front, `fore${s}`, cone(el, ca, 0.029, 0.019), 0.018);
    put(front, `hand${s}`, cone(ca, add(fp, [0, 0.004, -0.004]), 0.019, 0.02), 0.012);
    put(front, `paw${s}`, egg(add(fp, [0, -0.002, 0.012]), [0.028, 0.022, 0.038]), 0.012);
    const [hip, kn, hk, hp] = [J[`hip${s}`], J[`kn${s}`], J[`hk${s}`], J[`hp${s}`]];
    // The haunch goes half with the hips, half with the thigh, so a swinging leg does not fold into the belly.
    put(hind, `thigh${s}`, egg(lerp(hip, kn, 0.24), [0.045, 0.074, 0.05], 0.5), 0.02);
    put(hind, 'pelvis', egg(lerp(hip, kn, 0.24), [0.045, 0.074, 0.05], 0.5), 0.001);
    put(hind, `thigh${s}`, cone(hip, kn, 0.055, 0.035), 0.03);
    put(hind, `shank${s}`, cone(kn, hk, 0.034, 0.019), 0.02);
    put(hind, `foot${s}`, cone(hk, add(hp, [0, 0.004, -0.004]), 0.019, 0.02), 0.012);
    put(hind, `toes${s}`, egg(add(hp, [0, -0.002, 0.014]), [0.028, 0.022, 0.04]), 0.012);
  }
  const radii = TAIL_R.map((r) => [r]);
  for (let n = 0; n < 20; n++) {
    const [u, w] = [n / 4, (n + 1) / 4];
    put('tail', `tail${Math.floor(u) + 1}`, cone(spline(J.tail, u), spline(J.tail, w), spline(radii, u)[0], spline(radii, w)[0]), 0.006);
  }
  return groups;
}

const groups = shapes();
const torso = join(groups.torso);
const limbs = ['frontL', 'frontR', 'hindL', 'hindR'].map((n) => join(groups[n]));
const tail = join(groups.tail);

/** The distance to his skin. */
export function skin(x, y, z) {
  let d = torso(x, y, z);
  for (let i = 0; i < 4; i++) d = smin(d, limbs[i](x, y, z), i < 2 ? 0.038 : 0.068);
  return smin(d, tail(x, y, z), 0.028);
}

/** Where the cream of throat, chest and belly lies. */
const bib = join([
  { f: cone(at(0, 0.47, 0.25), at(0, 0.31, 0.18), 0.055, 0.075), k: 0.02 },
  { f: egg(at(0, 0.272, 0.15), [0.1, 0.098, 0.105]), k: 0.03 },
  { f: egg(at(0, 0.19, 0.03), [0.055, 0.05, 0.13]), k: 0.04 },
]);

const flat = Object.entries(groups).flatMap(([group, list]) => list.map((s) => ({ ...s, group })));
const boneIndex = new Map(BONES.map(([name], i) => [name, i]));

/** How far each bone carries a point of the skin, and which part of him it is. */
export function carriers([x, y, z]) {
  const d = flat.map((s) => s.f(x, y, z));
  const least = Math.min(...d);
  const bones = new Map();
  const parts = {};
  flat.forEach((s, n) => {
    const w = Math.exp(-(d[n] - least) / 0.011);
    if (w < 0.01) return;
    const bone = boneIndex.get(s.bone);
    bones.set(bone, (bones.get(bone) ?? 0) + w);
    parts[s.group] = (parts[s.group] ?? 0) + w;
  });
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  const sum = [...bones.values()].reduce((a, b) => a + b, 0);
  for (const [bone, w] of bones) bones.set(bone, w / sum);
  return { bones, share: (g) => (parts[g] ?? 0) / total };
}

export const ramp = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const COLOURS = { fur: hex('#f07f2c'), dark: hex('#c25a18'), cream: hex('#fff6de'), sock: hex('#3b2417') };
export const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** How far along the tail a point is, 0 to 1. */
function alongTail(p) {
  let best = 1e9;
  let far = 0;
  for (let i = 0; i < 5; i++) {
    const [a, b] = [J.tail[i], J.tail[i + 1]];
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
    const k = Math.min(1, Math.max(0, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
    const d = Math.hypot(ap[0] - ab[0] * k, ap[1] - ab[1] * k, ap[2] - ab[2] * k);
    if (d < best) {
      best = d;
      far = (i + k) / 5;
    }
  }
  return far;
}

/** Which way his skin faces at a point. */
function facing(x, y, z) {
  const e = 0.002;
  const n = [skin(x + e, y, z) - skin(x - e, y, z), skin(x, y + e, z) - skin(x, y - e, z), skin(x, y, z + e) - skin(x, y, z - e)];
  const long = Math.hypot(...n) || 1;
  return n.map((v) => v / long);
}

/**
 * How much of a point is his underside: belly, the insides of his thighs, under
 * his rump and on under his tail. It shows between his legs when he sits up or
 * leaps, and orange there, in its own shade, looks like bare skin.
 */
function under([x, y, z], tailShare) {
  const [nx, ny] = facing(x, y, z);
  const down = ramp(0.1, -0.35, ny);
  if (tailShare > 0.5) return down * ramp(0.42, 0.2, alongTail([x, y, z]));
  const inwards = ramp(0.15, 0.55, -nx * Math.sign(x)) * ramp(0.075, 0.05, Math.abs(x));
  return Math.max(down, inwards) * ramp(0.09, 0.06, Math.abs(x)) * ramp(-0.42, -0.34, z) * ramp(0.04, -0.04, z) * ramp(0.34, 0.3, y);
}

/** The colour of a point of the skin, in sRGB. */
export function colour(p) {
  const { share } = carriers(p);
  const [x, y, z] = p;
  const { fur, dark, cream, sock } = COLOURS;
  let c = blend(fur, dark, 0.5 * ramp(0.355, 0.4, y) * ramp(0.06, 0.01, Math.abs(x)) * share('torso'));
  c = blend(c, cream, ramp(0.008, -0.006, bib(x, y, z)) * (1 - share('tail')));
  const below = under(p, share('tail'));
  c = blend(c, cream, below);
  const zig = 0.008 * Math.sin(x * 260) * Math.sin((z + ORIGIN) * 210);
  c = blend(c, sock, ramp(0.165, 0.11, y + zig) * ramp(0.2, 0.6, share('frontL') + share('frontR')));
  c = blend(c, sock, ramp(0.135, 0.085, y + zig) * ramp(0.2, 0.6, share('hindL') + share('hindR')));
  if (share('tail') > 0.3) {
    const far = alongTail(p);
    const jag = 0.025 * Math.sin(Math.atan2(x, y - 0.15) * 7) + 0.012 * Math.sin((z + ORIGIN) * 170);
    c = blend(c, dark, 0.55 * ramp(0.45, 0.7, far));
    c = blend(c, cream, ramp(0.735, 0.775, far + jag) * ramp(0.3, 0.55, share('tail')));
  }
  return c;
}

/** In an armpit or a groin the ink line would poke through a fold: none there. */
export function inked(p, bones) {
  let leg = 0;
  for (const [bone, w] of bones) if (/^(upper|thigh)/.test(BONES[bone][0])) leg += w;
  return !(6 * leg * (1 - leg) > 0.5 && p[1] < 0.29);
}

/** Where the mesh of the skin is looked for. */
export const BOX = [[-0.17, -0.012, -0.72], [0.17, 0.55, 0.2]];
export const bonePoint = (key) => joint(J, key);
