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
import { along, clamp, mix, pair, paw, spine, tail } from './sheet.js';

/** @typedef {import('./sheet.js').Sheet} Sheet */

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

const { asin, atan2, max, min } = Math;

/** Carried low, as a fox stands with it. */
const TAIL_LOW = [[0, 0.015, -0.04], [0, 0.0, -0.088], [0, -0.05, -0.116], [0, -0.128, -0.119], [0, -0.205, -0.112], [0, -0.255, -0.068]];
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
/** Low and trailing, as he drives himself off the ground. */
const TAIL_PUSH = [[0, 0.015, -0.045], [0, -0.01, -0.095], [0, -0.055, -0.138], [0, -0.11, -0.175], [0, -0.165, -0.21], [0, -0.205, -0.27]];
/** Straight out behind him at the top of a leap. */
const TAIL_FLY = [[0, 0.018, -0.045], [0, 0.03, -0.105], [0, 0.035, -0.165], [0, 0.04, -0.23], [0, 0.05, -0.29], [0, 0.075, -0.345]];
/** Asleep: round his side, its tip before his nose. */
const TAIL_SLEEP = [[0, -0.023, -0.052], [0.085, -0.046, -0.075], [0.165, -0.036, 0.0], [0.195, -0.03, 0.1], [0.185, -0.035, 0.2], [0.13, -0.045, 0.275]];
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
  spine(s, [[0.096, -0.122], [0.176, -0.08], [0.27, -0.028], [0.34, -0.003], [0.505, 0.033]]);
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
  // His ears stay forward, on what he is after.
  Object.assign(s, { knee: 0.35, elbow: 0.35, ear: -0.12, hp: -0.02, awake: 1 });
  // His paws stay about where he stood on them.
  pair(s, 'f', 0.064, 0.024, 0.067);
  pair(s, 'h', 0.068, 0.024, -0.182, -0.35);
  return s;
}

/** Down on his elbows with his rump and tail up: how a fox asks another to play. @returns {Sheet} */
export function bowing() {
  const s = standing();
  spine(s, [[0.29, -0.175], [0.225, -0.08], [0.137, 0.02], [0.177, 0.085], [0.315, 0.165]]);
  Object.assign(s, { elbow: 0.5, knee: 0.2, tr: 1, size: 1.05, hp: -0.1, shy: 0, shz: 0.03, neck: 0.8 });
  // Forearms flat on the floor.
  pair(s, 'f', 0.085, 0.024, 0.235, -1.1);
  pair(s, 'h', 0.075, 0.024, -0.205);
  tail(s, TAIL_UP);
  return s;
}

/** Down on his belly, his chin just over his front paws and his tail round to his nose.
 *  @param {number} [doze] 0: head up, 1: on his paws @returns {Sheet} */
export function lying(doze = 1) {
  const s = sitting();
  const up = 0.085 * (1 - doze);
  spine(s, [[0.085, -0.18], [0.115, -0.09], [0.115, 0.005], [0.135 + up * 0.3, 0.06], [0.213 + up, 0.13 - up * 0.2]]);
  Object.assign(s, { elbow: 0.6, knee: 0.3, free: 0, shy: 0, shz: 0.03, hp: 0.06 * doze, ear: 0.25 * doze, neck: 0.8 });
  pair(s, 'f', 0.075, 0.024, 0.17, -1.3);
  pair(s, 'h', 0.1, 0.024, -0.075, -1.35);
  tail(s, TAIL_SLEEP);
  return s;
}

/** At the end of the push: his hind legs drawn out straight, up on his toes, his front paws hanging
 *  from folded wrists. @param {number} low how far his hind paws are asked under the floor, for a leap
 *  that lifts him while he still stands on them */
function pushing(low = 0) {
  const s = standing();
  spine(s, [[0.315, -0.12], [0.378, -0.045], [0.43, 0.03], [0.482, 0.07], [0.61, 0.118]]);
  Object.assign(s, { ear: 0.15, hp: -0.12, elbow: 0.2, knee: 0.05, mouth: 0.4 });
  paw(s, 'fL', 0.062, 0.315, 0.15, 1.4, 0.9);
  paw(s, 'fR', -0.062, 0.295, 0.13, 1.4, 0.9);
  pair(s, 'h', 0.075, 0.024 - low, -0.2, 0.3, 0.5);
  tail(s, TAIL_PUSH);
  return s;
}

/** The top of a leap: his back round, all four legs drawn up, his nose already going down. */
function topping() {
  const s = standing();
  spine(s, [[0.3, -0.145], [0.348, -0.065], [0.338, 0.03], [0.37, 0.085], [0.465, 0.16]]);
  Object.assign(s, { ear: 0.1, hp: 0.12, elbow: 0.2, knee: 0.15, mouth: 0.7 });
  paw(s, 'fL', 0.062, 0.225, 0.145, 1.45, 0.9);
  paw(s, 'fR', -0.062, 0.21, 0.13, 1.45, 0.9);
  paw(s, 'hL', 0.08, 0.125, -0.165, -0.65, 0.7);
  paw(s, 'hR', -0.08, 0.135, -0.18, -0.65, 0.7);
  tail(s, TAIL_FLY);
  return s;
}

/** Coming down: his front legs reach for the ground, one a little before the other, his haunches
 *  high behind them and his tail up to keep his balance. */
function diving() {
  const s = standing();
  spine(s, [[0.385, -0.135], [0.365, -0.05], [0.285, 0.025], [0.292, 0.085], [0.375, 0.17]]);
  Object.assign(s, { ear: 0, hp: 0.2, elbow: 0.1, knee: 0.2, mouth: 0.5 });
  paw(s, 'fL', 0.068, 0.034, 0.135, -0.05, 0.05);
  paw(s, 'fR', -0.068, 0.056, 0.115, 0.15, 0.1);
  paw(s, 'hL', 0.085, 0.19, -0.215, -0.5, 0.8);
  paw(s, 'hR', -0.085, 0.175, -0.2, -0.5, 0.8);
  tail(s, TAIL_UP);
  return s;
}

/** The leap for joy, on the spot, as a fox that pounces: from the push at 0 to his front paws on the
 *  floor at 1. Its caller lifts him. @type {[number, Sheet][]|undefined} */
let joy;
export const springing = (/** @type {number} */ k) => along(joy ??= [[0, pushing(0.09)], [0.5, topping()], [1, diving()]], k);

/** Gathered: he sinks onto his haunches, and drives himself up from them again. @param {number} k */
export function gathering(k) {
  const s = mix(standing(), crouched(), ease(k / 0.6));
  return k > 0.72 ? mix(s, pushing(), 0.55 * ease((k - 0.72) / 0.28)) : s;
}

/** The moments of a leap that carries him somewhere: longer than the one for joy, stretched out on
 *  the way up and gathered again before he lands. @type {[number, Sheet][]|undefined} */
let leapFrames;
function makeLeap() {
  const push = pushing();
  spine(push, [[0.275, -0.15], [0.335, -0.065], [0.385, 0.025], [0.437, 0.07], [0.565, 0.13]]);
  pair(push, 'h', 0.075, 0.03, -0.265, 0.1, 0.8);
  // Drawn out: his hind legs trail as they left the ground, his front paws come up under his chin.
  const flight = standing();
  spine(flight, [[0.29, -0.175], [0.322, -0.078], [0.34, 0.022], [0.385, 0.072], [0.505, 0.14]]);
  Object.assign(flight, { ear: 0.35, hp: -0.02, knee: 0.1, elbow: 0.1, mouth: 0.4 });
  paw(flight, 'fL', 0.066, 0.25, 0.21, 0.8, 0.7);
  paw(flight, 'fR', -0.066, 0.235, 0.18, 0.95, 0.8);
  paw(flight, 'hL', 0.08, 0.125, -0.29, -0.35, 1.1);
  paw(flight, 'hR', -0.08, 0.14, -0.275, -0.45, 1.1);
  tail(flight, TAIL_FLY);
  const top = topping();
  Object.assign(top, { mouth: 0.4, ear: 0.2 });
  paw(top, 'fL', 0.066, 0.2, 0.235, 0.35, 0.3);
  paw(top, 'fR', -0.066, 0.195, 0.2, 0.55, 0.4);
  const reach = diving();
  Object.assign(reach, { mouth: 0.25, hp: 0.12 });
  paw(reach, 'fL', 0.068, 0.05, 0.215, -0.15, 0);
  paw(reach, 'fR', -0.068, 0.075, 0.175, 0, 0);
  const land = mix(diving(), crouched(), 0.45);
  Object.assign(land, { mouth: 0.1 });
  pair(land, 'f', 0.068, 0.024, 0.11);
  pair(land, 'h', 0.08, 0.05, -0.12, -0.5, 0.2);
  const frames = /** @type {[number, Sheet][]} */ ([[0, mix(crouched(), pushing(), 0.55)], [0.14, push], [0.36, flight], [0.6, top], [0.86, reach], [1, land]]);
  for (const [, s] of frames) s.awake = 1;
  return frames;
}

/** A leap, from the push at 0 to landed at 1. @param {number} k @returns {Sheet} */
export const leaping = (k) => along(leapFrames ??= makeLeap(), k);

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
  // Lifted before him, a little aside, where a camera above him still sees it past his chin. His
  // weight goes to the other paw.
  for (const key of ['cx', 'nx', 'hx']) s[key] -= 0.018 * side;
  paw(s, side > 0 ? 'fL' : 'fR', 0.165 * side, 0.22, 0.21, 1.2, 0.8);
  return s;
}

/** His tail lies on the floor where he is low, and never goes into it. @param {Sheet} s */
export function grounded(s) {
  for (let i = 1; i < 6; i++) s[`t${i}y`] = max(s[`t${i}y`], TAIL_R[min(i, 4)] * s.tr + 0.008 - s.py);
  return s;
}
