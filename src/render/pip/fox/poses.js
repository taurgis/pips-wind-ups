/**
 * @file What Pip does with his four legs, as numbers. A **sheet** is one moment
 * of him: where his spine, head, paws and tail are, in his model units from the
 * floor under his middle (x to his left, y up, z ahead). solve.js turns a sheet
 * into joints and figure.js draws them. Every value is a number, so that one
 * sheet can turn into another. No Three.js here.
 *
 * No leg is drawn more than a quarter longer than it is: where a paw has to get
 * further, his body goes along.
 */

import { ease } from './ease.js';
import { HIP, restJoints, SHOULDER, TAIL_R } from './rig.js';

/** @typedef {Record<string, number>} Sheet */

/** Sitting he is drawn this much larger: folded up he fills less of his place. */
const SIT = 1.13;
/** Up on his four paws his body stands this far forward of where the mesh is made, and his head
 *  not: so there is room behind him for his tail. */
const SHIFT = 0.045;
/** As far as he turns his whole body to point at something, for a camera that looks at him level:
 *  further and the child sees only his back. One that looks down sees which way he lies all round,
 *  so there he turns further, by so much for his chin. */
const TURN_MOST = 1.15;
const TURN_ABOVE = 3.6;

export const PAWS = Object.freeze(['fL', 'fR', 'hL', 'hR']);
const SPINE = Object.freeze(['p', 'm', 'c', 'n', 'h']);

const { asin, atan2, max, min } = Math;
const clamp = (/** @type {number} */ v, a = 0, b = 1) => min(b, max(a, v));
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;

/** @param {Sheet} a @param {Sheet} b @param {number} k @returns {Sheet} */
export function mix(a, b, k) {
  /** @type {Sheet} */
  const out = {};
  for (const key in a) out[key] = lerp(a[key], b[key], k);
  return out;
}

/** Set the spine: [y, z] for pelvis, middle, chest, neck and head, and `ahead` of that all but the head. */
function spine(/** @type {Sheet} */ s, /** @type {number[][]} */ list, ahead = 0) {
  list.forEach(([y, z], i) => Object.assign(s, { [`${SPINE[i]}y`]: y, [`${SPINE[i]}z`]: z + (i < 4 ? ahead : 0) }));
}

/** One paw: its place, how far the wrist or hock is folded back, and how the paw is tipped. */
function paw(/** @type {Sheet} */ s, /** @type {string} */ name, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, fold = 0, tip = 0) {
  Object.assign(s, { [`${name}x`]: x, [`${name}y`]: y, [`${name}z`]: z, [`${name}f`]: fold, [`${name}t`]: tip });
}

/** Both paws of a pair, mirrored. */
function pair(/** @type {Sheet} */ s, /** @type {'f'|'h'} */ end, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, fold = 0, tip = 0) {
  paw(s, `${end}L`, x, y, z, fold, tip);
  paw(s, `${end}R`, -x, y, z, fold, tip);
}

/** The tail: six points from its root, given from the pelvis joint. */
function tail(/** @type {Sheet} */ s, /** @type {readonly (readonly number[])[]} */ points) {
  points.forEach(([x, y, z], i) => Object.assign(s, { [`t${i}x`]: x, [`t${i}y`]: y, [`t${i}z`]: z }));
}

/** Carried low, as a fox stands with it. */
const TAIL_LOW = [[0, 0.015, -0.04], [0, 0.0, -0.088], [0, -0.05, -0.116], [0, -0.128, -0.119], [0, -0.205, -0.112], [0, -0.255, -0.068]];
/** In a leap it streams out behind him. */
const TAIL_OUT = [[0, 0.018, -0.04], [0, 0.02, -0.088], [0, -0.002, -0.122], [0, -0.055, -0.138], [0, -0.13, -0.142], [0, -0.208, -0.14]];
/** Stiff and level, as a fox that has seen something. */
const TAIL_LEVEL = [[0, 0.015, -0.045], [0, 0.028, -0.105], [0, 0.035, -0.17], [0, 0.04, -0.245], [0, 0.048, -0.32], [0, 0.062, -0.4]];
/** High and happy, while he holds something down with his front paws. */
const TAIL_UP = [[0, 0.02, -0.04], [0, 0.06, -0.085], [0, 0.118, -0.11], [0, 0.182, -0.11], [0, 0.245, -0.09], [0, 0.29, -0.048]];
/** Thrown up behind him for joy. */
const TAIL_JOY = [[0, -0.015, -0.052], [0.02, 0.0, -0.11], [0.06, 0.04, -0.15], [0.11, 0.1, -0.175], [0.15, 0.175, -0.18], [0.16, 0.25, -0.165]];
/** The same, round to his right, where it shows when he is turned a little to his left. */
const TAIL_JOY_ASIDE = [[0, -0.015, -0.052], [-0.05, 0.0, -0.105], [-0.125, 0.035, -0.125], [-0.2, 0.09, -0.12], [-0.255, 0.165, -0.1], [-0.27, 0.25, -0.075]];
/** Sitting with both front paws up it comes round in front of his hind feet, or his underside
 *  would show there as a bare band. */
export const TAIL_WRAP = Object.freeze([[0, -0.023, -0.052], [0.08, -0.046, -0.078], [0.16, -0.04, -0.01], [0.165, -0.044, 0.095], [0.05, -0.048, 0.182], [-0.095, -0.056, 0.175]]);
/** Round his side to his front paws, as a fox sits. */
const TAIL_SIT = [[0, -0.023, -0.052], [0.075, -0.046, -0.085], [0.155, -0.036, -0.035], [0.182, -0.028, 0.055], [0.155, -0.046, 0.14], [0.085, -0.06, 0.195]];

/** On his four paws, at rest: how the mesh is made, but for the tail. @returns {Sheet} */
export function standing() {
  const J = restJoints();
  /** @type {Sheet} */
  const s = {};
  for (const [key, name] of /** @type {const} */ ([['p', 'pelvis'], ['m', 'mid'], ['c', 'chest'], ['n', 'neck'], ['h', 'head']])) {
    Object.assign(s, { [`${key}x`]: 0, [`${key}y`]: J[name][1], [`${key}z`]: J[name][2] + (key === 'h' ? 0 : SHIFT) });
  }
  Object.assign(s, {
    // the head's turn: nose down, to his left, rolled to his right, and as far as his mood may turn it
    hp: 0, hw: 0, hr: 0, neck: 0.5,
    // where shoulders and hips sit from chest and pelvis
    shy: SHOULDER[1], shz: SHOULDER[2], hpy: HIP[1], hpz: HIP[2],
    // how far knees and elbows stick out
    knee: 0.15, elbow: 0.1,
    ear: 0, lids: 0, mouth: 0,
    // 1: his front paws are his mood's to move
    free: 0,
    // how large he is drawn, how thick his tail, and 1 where he may not blink
    size: 1, tr: 1, awake: 0,
    // how far his whole body is turned from where he is placed, to his left
    turn: 0,
    // 1 while his body does the pointing
    point: 0,
  });
  pair(s, 'f', J.fpL[0], J.fpL[1], J.fpL[2] + SHIFT);
  pair(s, 'h', J.hpL[0], J.hpL[1], J.hpL[2] + SHIFT);
  tail(s, TAIL_LOW);
  s.tr = 0.75;
  return s;
}

/** On his haunches, front legs straight, tail round to one side. @returns {Sheet} */
export function sitting() {
  const s = standing();
  spine(s, [[0.085, -0.122], [0.17, -0.08], [0.27, -0.028], [0.34, -0.003], [0.505, 0.033]]);
  Object.assign(s, { shy: 0, shz: 0.038, hpy: 0, hpz: 0, knee: 0.2, free: 1, neck: 0.95, size: SIT, tr: 1 });
  pair(s, 'f', 0.06, 0.024, 0.045);
  pair(s, 'h', 0.09, 0.024, -0.02, -1.35);
  tail(s, TAIL_SIT);
  return s;
}

/** Up off the floor for joy, at the top of a hop: his back arched and his head thrown back, eyes shut
 *  and mouth open with laughing, both front paws up and his tail up behind him. With
 *  something round about his head (`tucked` 1) he cannot get them up beside it: then he turns a little
 *  and reaches forward and up with them, under it.
 *  @param {number} [tucked] 0 to 1 @returns {Sheet} */
export function hopping(tucked = 0) {
  const s = sitting();
  spine(s, [[0.17, -0.14], [0.235, -0.075], [0.3, -0.03], [0.362, -0.026], [0.52, -0.02]]);
  Object.assign(s, { free: 0, hp: -0.2, ear: -0.15, mouth: 1, lids: 1, knee: 0.05 });
  // Up beside his chest, and his hind legs down under him. Further apart or further back, the skin of
  // his chest and thighs is drawn out between them, and with his hind legs drawn up his rump hangs
  // down between them: a child sees both from the front.
  pair(s, 'f', 0.15, 0.38, 0.2, 0.4, -0.5);
  pair(s, 'h', 0.09, -0.02, -0.1, -0.3, 0.6);
  tail(s, TAIL_JOY);
  if (tucked > 0) {
    const near = { ...s, turn: 0.2, hw: -0.15 };
    pair(near, 'f', 0.15, 0.4, 0.26, 0.2, -0.9);
    tail(near, TAIL_JOY_ASIDE);
    return mix(s, near, clamp(tucked));
  }
  return s;
}

/** Coming down from it: his front paws reach for the floor first, his haunches still up and his
 *  knees drawn in, or they stick out beside him.
 *  @param {Sheet} s the top of the hop @returns {Sheet} */
export function landing(s) {
  const down = { ...s, hp: 0.05, mouth: 0.8, lids: 0, knee: -0.25 };
  pair(down, 'f', 0.1, 0.01, 0.17, -0.15);
  pair(down, 'h', 0.085, 0.07, -0.14, -0.45, 0.6);
  return down;
}

/** Gathered for a leap: haunches down, chest low, all four paws under him. @returns {Sheet} */
export function crouched() {
  const s = standing();
  spine(s, [[0.19, -0.23], [0.205, -0.13], [0.215, -0.027], [0.262, 0.02], [0.4, 0.108]], SHIFT);
  Object.assign(s, { knee: 0.35, elbow: 0.35, ear: 0.45, hp: -0.04, awake: 1 });
  // His paws stay about where he stood on them.
  pair(s, 'f', 0.064, 0.024, 0.067);
  pair(s, 'h', 0.068, 0.024, -0.182, -0.35);
  return s;
}

/** The moments of a leap: the push off the hind legs, the flight, the reach for the ground. */
function leapFrames() {
  const push = standing();
  spine(push, [[0.225, -0.165], [0.285, -0.072], [0.34, 0.022], [0.395, 0.07], [0.53, 0.118]]);
  Object.assign(push, { ear: 0.6, hp: -0.16, elbow: 0.3, knee: 0.1, mouth: 0.3 });
  pair(push, 'f', 0.068, 0.27, 0.17, 1.3, 0.8);
  pair(push, 'h', 0.075, 0.03, -0.235, -0.35, 0.8);
  // Stretched out: his front paws reach ahead under his chin, his hind legs trail.
  const flight = standing();
  spine(flight, [[0.3, -0.17], [0.32, -0.072], [0.325, 0.022], [0.37, 0.068], [0.5, 0.118]]);
  Object.assign(flight, { ear: 0.75, hp: -0.1, knee: 0.1, elbow: 0.05, mouth: 0.45 });
  pair(flight, 'f', 0.075, 0.245, 0.235, 0.15, 0.15);
  pair(flight, 'h', 0.085, 0.135, -0.27, -0.45, 0.9);
  // His front paws go down first.
  const reach = standing();
  spine(reach, [[0.345, -0.165], [0.325, -0.07], [0.27, 0.022], [0.295, 0.07], [0.41, 0.118]]);
  Object.assign(reach, { ear: 0.55, hp: 0.1, knee: 0.45, mouth: 0.25 });
  pair(reach, 'f', 0.07, 0.05, 0.2, -0.15);
  pair(reach, 'h', 0.1, 0.17, -0.2, -0.5, 0.3);
  for (const s of [push, flight, reach]) {
    tail(s, TAIL_OUT);
    s.awake = 1;
  }
  const land = mix(crouched(), standing(), 0.4);
  return /** @type {[number, Sheet][]} */ ([[0, crouched()], [0.22, push], [0.5, flight], [0.8, reach], [1, land]]);
}

/** A leap, from gathered at 0 to landed at 1. @param {number} k @returns {Sheet} */
export function leaping(k) {
  const frames = leapFrames();
  const next = max(1, frames.findIndex(([at]) => at >= k));
  const [[from, a], [to, b]] = [frames[next - 1], frames[next]];
  return mix(a, b, ease((k - from) / (to - from)));
}

/**
 * He holds something down: his front paws planted far ahead on its edge, his chest low over them
 * and his haunches up, as a fox that has pounced. `push` 0 to 1 puts all his weight on it.
 * @param {number} [push] @returns {Sheet}
 */
export function holding(push = 0) {
  const s = standing();
  spine(s, [[0.245, -0.115], [0.205, -0.01], [0.15, 0.105], [0.2, 0.17], [0.355, 0.23]]);
  Object.assign(s, { neck: 1.2, knee: 0.4, elbow: 0.45, tr: 1 });
  pair(s, 'f', 0.082, 0.024, 0.372);
  pair(s, 'h', 0.085, 0.024, -0.15);
  tail(s, TAIL_UP);
  if (push > 0) {
    const down = standing();
    spine(down, [[0.27, -0.075], [0.2, 0.025], [0.12, 0.13], [0.165, 0.2], [0.3, 0.262]]);
    Object.assign(down, { neck: 1.2, knee: 0.2, elbow: 0.8, ear: 0.55, tr: 1, awake: 1 });
    pair(down, 'f', 0.095, 0.024, 0.372);
    pair(down, 'h', 0.09, 0.024, -0.15);
    tail(down, TAIL_UP);
    return mix(s, down, ease(push));
  }
  return s;
}

/**
 * As a dog that points: his whole body turned to it, nose, back and tail in one line, and the
 * front paw on the child's side up. `aim` is the way there from his eyes, of length 1.
 * @param {readonly number[]} aim @param {number} [chin] how far the camera has him hold it up
 * @returns {Sheet}
 */
export function pointing([x, y, z], chin = 0) {
  const most = TURN_MOST + TURN_ABOVE * chin;
  const turn = clamp(atan2(x, z), -most, most);
  const rise = clamp(asin(clamp(y, -1, 1)), -0.35, 0.6);
  const s = standing();
  const lift = rise * 0.09;
  spine(s, [[0.27, -0.14], [0.31, -0.055], [0.345, 0.03], [0.43 + lift * 0.5, 0.095], [0.57 + lift, 0.2]], SHIFT);
  Object.assign(s, { turn, point: 1, hp: -rise * 0.7, ear: -0.1, neck: 0.95, knee: 0.3, tr: 1 });
  pair(s, 'f', 0.064, 0.024, 0.07);
  paw(s, 'hL', 0.07, 0.024, -0.2);
  paw(s, 'hR', -0.07, 0.024, -0.1);
  const side = turn >= 0 ? -1 : 1;
  paw(s, side > 0 ? 'fL' : 'fR', 0.1 * side, 0.24, 0.27, 0.9, 1.0);
  tail(s, TAIL_LEVEL);
  return s;
}

/**
 * He has spotted something and stays where he sits, for a game that sees him from above and would
 * only get his back if he turned to it: head and ears up and to that side, and the front paw on
 * that side lifted before him. `aim` is the way there from his eyes, of length 1.
 * @param {readonly number[]} aim @returns {Sheet}
 */
export function spotting([x, , z]) {
  const yaw = clamp(atan2(x, max(z, 0.15)), -0.8, 0.8);
  const side = yaw >= 0 ? 1 : -1;
  const s = sitting();
  Object.assign(s, { free: 0, hw: yaw * 0.25, hp: -0.15, ear: -0.2, awake: 1 });
  // Lifted out beside his chin, where a camera above him still sees it.
  paw(s, side > 0 ? 'fL' : 'fR', 0.19 * side, 0.22, 0.2, 1.1, 0.7);
  return s;
}

/** His tail lies on the floor where he is low, and never goes into it. @param {Sheet} s */
export function grounded(s) {
  for (let i = 1; i < 6; i++) s[`t${i}y`] = max(s[`t${i}y`], TAIL_R[min(i, 4)] * s.tr + 0.008 - s.py);
  return s;
}
