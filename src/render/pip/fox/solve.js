/**
 * @file The joints of a sheet (poses.js): spine and head as given, paws where
 * they are asked, and the two bones of each leg between shoulder or hip and
 * wrist or hock. No Three.js here.
 */

import { FRONT, HIND, HOCK, SIDES, TOE, WRIST } from './rig.js';

/** @typedef {import('./poses.js').Sheet} Sheet */
/** @typedef {[number, number, number]} V */

const { cos, max, min, sin, sqrt } = Math;

/** An offset tipped by `a`: its top goes forward. @param {readonly number[]} o @param {number} a @returns {V} */
const tipped = ([x, y, z], a) => [x, y * cos(a) - z * sin(a), z * cos(a) + y * sin(a)];
const add = (/** @type {readonly number[]} */ a, /** @type {readonly number[]} */ b) => /** @type {V} */ (
  [a[0] + b[0], a[1] + b[1], a[2] + b[2]]);

/**
 * The middle joint of a leg of two bones `a` and `b` long, from `root` towards `end`, bent the way
 * `pole` points. A leg that is asked too far is drawn out straight.
 * @param {V} root @param {V} end @param {number} a @param {number} b @param {V} pole @returns {V}
 */
function bend(root, end, a, b, pole) {
  let [dx, dy, dz] = [end[0] - root[0], end[1] - root[1], end[2] - root[2]];
  const long = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  const d = min(a + b - 1e-4, max(Math.abs(a - b) + 1e-4, long));
  [dx, dy, dz] = [dx / long, dy / long, dz / long];
  const along = (a * a - b * b + d * d) / (2 * d);
  const off = sqrt(max(0, a * a - along * along));
  const dot = pole[0] * dx + pole[1] * dy + pole[2] * dz;
  let [px, py, pz] = [pole[0] - dx * dot, pole[1] - dy * dot, pole[2] - dz * dot];
  const size = sqrt(px * px + py * py + pz * pz) || 1;
  [px, py, pz] = [px / size, py / size, pz / size];
  return [root[0] + dx * along + px * off, root[1] + dy * along + py * off, root[2] + dz * along + pz * off];
}

/** How much longer than it is a leg may be drawn: more looks strange. */
const STRETCH = 1.1;

/**
 * The paw and its joints, brought nearer to the shoulder or hip where the leg would be drawn out too
 * far for it. @param {Record<string, any>} J @param {V} root @param {string} end the wrist or hock
 * @param {string[]} more what goes with it @param {number} most
 */
function within(J, root, end, more, most) {
  const to = J[end];
  const long = sqrt((to[0] - root[0]) ** 2 + (to[1] - root[1]) ** 2 + (to[2] - root[2]) ** 2);
  if (long <= most) return;
  const back = /** @type {V} */ (to.map((v, i) => (root[i] - v) * (1 - most / long)));
  for (const name of [end, ...more]) J[name] = add(J[name], back);
}

/**
 * Every joint of rig.js for a sheet.
 * @param {Sheet} s @returns {Record<string, any>}
 */
export function solve(s) {
  /** @type {Record<string, any>} */
  const J = {};
  for (const [key, name] of /** @type {const} */ ([['p', 'pelvis'], ['m', 'mid'], ['c', 'chest'], ['n', 'neck'], ['h', 'head']])) {
    J[name] = [s[`${key}x`], s[`${key}y`], s[`${key}z`]];
  }
  // Which way his back runs: elbows point back along it, knees forward.
  const [, ay, az] = [0, J.chest[1] - J.pelvis[1], J.chest[2] - J.pelvis[2]];
  const length = sqrt(ay * ay + az * az) || 1;
  const [uy, uz] = [ay / length, az / length];
  for (const [side, x] of SIDES) {
    const sh = J[`sh${side}`] = add(J.chest, [0.062 * x, s.shy, s.shz]);
    const hip = J[`hip${side}`] = add(J.pelvis, [0.06 * x, s.hpy, s.hpz]);
    const fp = J[`fp${side}`] = [s[`f${side}x`], s[`f${side}y`], s[`f${side}z`]];
    const hp = J[`hp${side}`] = [s[`h${side}x`], s[`h${side}y`], s[`h${side}z`]];
    J[`ca${side}`] = add(fp, tipped(WRIST, s[`f${side}f`]));
    J[`hk${side}`] = add(hp, tipped(HOCK, s[`h${side}f`]));
    J[`ft${side}`] = add(fp, tipped(TOE, s[`f${side}t`]));
    J[`ht${side}`] = add(hp, tipped(TOE, s[`h${side}t`]));
    within(J, sh, `ca${side}`, [`fp${side}`, `ft${side}`], (FRONT[0] + FRONT[1]) * STRETCH);
    within(J, hip, `hk${side}`, [`hp${side}`, `ht${side}`], (HIND[0] + HIND[1]) * STRETCH);
    J[`el${side}`] = bend(sh, J[`ca${side}`], FRONT[0], FRONT[1], [s.elbow * x, -uy, -uz]);
    J[`kn${side}`] = bend(hip, J[`hk${side}`], HIND[0], HIND[1], [s.knee * x, uy, uz]);
  }
  J.tail = [0, 1, 2, 3, 4, 5].map((i) => add(J.pelvis, [s[`t${i}x`], s[`t${i}y`], s[`t${i}z`]]));
  return J;
}
