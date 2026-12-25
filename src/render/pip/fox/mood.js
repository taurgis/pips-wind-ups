/**
 * @file What his mood does with his body (motion.js, gestures.js). `resting` is his whole body as the
 * mood has it: he sits, stands, gathers, bows or lies down. `mood` is laid over any sheet and moves
 * what that leaves free: head, ears, eyes and mouth always, his front paws when he sits. No Three.js.
 */

import { bowing, crouched, hopping, landing, lying, sitting, springing, standing, TAIL_WRAP } from './poses.js';
import { TAIL_R } from './rig.js';
import { clamp, lerp, mix, PAWS } from './sheet.js';

/** @typedef {import('./sheet.js').Sheet} Sheet */
/** A round thing about his head that his front paws stay out of, such as a diving helmet: so far
 *  above and ahead of where his head turns, and so wide, in model units. `tucked`, 0 to 1: how far
 *  it has him keep his paws before his chest when he jumps for joy or waves.
 *  @typedef {{ up: number, ahead: number, radius: number, tucked: number }} Guard */

/** How high he goes in a leap for joy, and in a hop that is not one, of what motion.js has. */
const LEAP = 0.62;
const HOP = 0.45;
/** How far he turns his flank to the child to cheer, in radians. */
const ASIDE = 0.96;
/** The furthest to the side a front paw goes. */
const SPREAD = 0.25;
/** The lowest the middle of a paw may be. */
const PAW_FLOOR = 0.024;
/** Where motion.js has a paw at rest, of the figure that all Pip games share. */
const OLD_PAW = [0.072, 0.075, 0.108];
/** Everything that goes up and down with his body; his tail hangs from his pelvis. */
const BODY = ['py', 'my', 'cy', 'ny', 'hy'];
const UPPER = ['m', 'c', 'n', 'h'];
/** What never changes, made once. */
const [SIT, STAND, CROUCH, BOW] = [sitting(), standing(), crouched(), bowing()];

const { cos, hypot, max, min, sin, sqrt } = Math;

/** A front paw goes where the mood has it, as far as it is free. With something round about his head
 *  (`tucked`) a paw that would go up goes forward instead: he holds it out, as a fox gives a paw. */
function reach(/** @type {Sheet} */ s, /** @type {any} */ { at, speed }, /** @type {'L'|'R'} */ side, tucked = 0, room = 1) {
  const sign = side === 'L' ? 1 : -1;
  const free = clamp(at[`paw${side}free`], 0, 1) * s.free * room;
  if (free <= 0) return;
  const name = `f${side}`;
  const [ox, oy, oz] = [at[`paw${side}x`] - sign * OLD_PAW[0], at[`paw${side}y`] - OLD_PAW[1], at[`paw${side}z`] - OLD_PAW[2]];
  // A front leg swings forward and up, and hardly aside.
  let x = clamp(s[`${name}x`] + ox * 0.85, -0.15, 0.15);
  let y = min(s[`${name}y`] + max(0, oy) * 0.95, 0.52);
  let z = min(s[`${name}z`] + oz * 0.7 + 0.04 * clamp(oy * 4, 0, 1), 0.28);
  const forth = tucked * clamp((oy - 0.1) * 5, 0, 1);
  if (forth > 0) {
    x = lerp(x, sign * 0.08 + (ox - sign * 0.19) * 0.6, forth);
    y = lerp(y, min(y, 0.24), forth);
    z = lerp(z, s[`${name}z`] + 0.19, forth);
  }
  const up = clamp((y - 0.05) / 0.14, 0, 1);
  s[`${name}x`] = lerp(s[`${name}x`], x, free);
  s[`${name}y`] = max(PAW_FLOOR, lerp(s[`${name}y`], y, free));
  s[`${name}z`] = lerp(s[`${name}z`], z, free);
  // Lifted, his wrist bends and the paw hangs from it. It comes after: pawing down, it still points up.
  const lag = clamp(speed[`paw${side}y`] * 0.55, -1, 0.7);
  s[`${name}f`] = lerp(s[`${name}f`], (1.05 + lag) * up, free);
  s[`${name}t`] = lerp(s[`${name}t`], (0.6 + lag) * up, free);
}

/** A front paw that would go into the round thing about his head stays outside it: it gives way
 *  sideways, and as far down as it has to. */
export function keepOut(/** @type {Sheet} */ s, /** @type {Guard} */ { up, ahead, radius }) {
  const [cx, cy, cz] = [s.hx, s.hy + up, s.hz + ahead];
  for (const name of ['fL', 'fR']) {
    const [dx, dy] = [s[`${name}x`] - cx, s[`${name}y`] - cy];
    const flat = radius * radius - (s[`${name}z`] - cz) ** 2;
    const far = hypot(dx, dy);
    if (far * far >= flat) continue;
    const x = clamp(cx + (dx * sqrt(flat)) / (far || 1), -SPREAD, SPREAD);
    s[`${name}x`] = x;
    s[`${name}y`] = max(PAW_FLOOR, cy - sqrt(max(0, flat - (x - cx) ** 2)));
  }
}

/** His tail wags and lifts as his mood has it, about its root, as far as it is `loose`. */
function wag(/** @type {Sheet} */ s, /** @type {Float64Array} */ turn, /** @type {Float64Array} */ lift, low, /** @type {number} */ loose) {
  if (loose <= 0) return;
  // Up in the air it has more room than along the floor.
  const wide = 0.3 + 0.75 * clamp((s.t5y - s.t0y) * 5, 0, 1);
  for (let i = 1; i < 6; i++) {
    // Under a roof he stands among others.
    const a = clamp(turn[min(3, i - 1)] * wide, -lerp(0.7, 0.02, low), lerp(0.7, 0.02, low)) * loose;
    const [dx, dz] = [s[`t${i}x`] - s.t0x, s[`t${i}z`] - s.t0z];
    s[`t${i}x`] = s.t0x + dx * cos(a) + dz * sin(a);
    s[`t${i}z`] = s.t0z + dz * cos(a) - dx * sin(a);
    s[`t${i}y`] += clamp(lift[min(3, i - 1)], -0.6, 0.6 * (1 - low)) * 0.025 * i * loose;
    // Given from the pelvis: his fur never goes into the floor.
    s[`t${i}y`] = max(s[`t${i}y`], TAIL_R[i] + 0.008 - s.py);
  }
}

/** Both front paws up while he sits: his tail comes round in front, `k` of the way. */
function wrap(/** @type {Sheet} */ s, /** @type {number} */ k) {
  if (k <= 0) return;
  TAIL_WRAP.forEach((point, i) => ['x', 'y', 'z'].forEach((axis, a) => {
    s[`t${i}${axis}`] = lerp(s[`t${i}${axis}`], point[a], k);
  }));
  for (let i = 1; i < 6; i++) s[`t${i}y`] = max(s[`t${i}y`], TAIL_R[i] + 0.008 - s.py);
}

/** Off the ground: the leap of a fox, or with something round his head, under water, the one before it. */
function inAir(/** @type {number} */ fly, /** @type {number} */ tucked, /** @type {number} */ down) {
  if (tucked <= 0) return springing(fly);
  const top = hopping(tucked);
  const float = down > 0 ? mix(top, landing(top), down) : top;
  return tucked < 1 ? mix(springing(fly), float, tucked) : float;
}

/** His body as his mood has it: he sits, unless it has him stand, gather, bow or lie down. */
export function resting(/** @type {any} */ { at, out }, low = 0) {
  const room = 1 - low;
  const [stand, crouch, bow, lie] = [at.stand * room, at.crouch * room, at.bow * room, at.lie * room];
  let s = SIT;
  if (stand > 0.002) s = mix(s, STAND, stand);
  if (crouch > 0.002) s = mix(s, CROUCH, crouch);
  if (bow > 0.002) s = mix(s, BOW, bow);
  if (lie > 0.002) s = mix(s, lying(clamp(at.doze, 0, 1)), lie);
  s = { ...s };
  // With his flank to the child he keeps looking at it.
  s.turn = at.aside * ASIDE * room;
  s.hw = -0.72 * s.turn;
  // Now and then he has put a front paw a little elsewhere.
  const [lx, lz, rx, rz] = out.foot;
  s.fLx += lx * room;
  s.fLz += lz * room;
  s.fRx += rx * room;
  s.fRz += rz * room;
  return s;
}

/**
 * His mood laid over a sheet, and what it asks of his face.
 * @param {Sheet} s @param {any} motion of motion.js
 * @param {{ air?: number, back?: number, tucked?: number, down?: number, low?: number }} how each 0 to 1:
 *   how much he is off the ground and how far he is coming down again; how far he looks back at the
 *   child while his body points; how far his front paws stay under what is round his head (`Guard`);
 *   and how much of a roof is over him, under which he keeps himself small
 * @returns {{ sheet: Sheet, face: import('./figure.js').Face }}
 */
export function mood(s, motion, { air = 0, back = 0, tucked = 0, down = 0, low = 0 }) {
  const { at, out } = motion;
  // A hop or a leap of his mood: all four paws leave the floor.
  const sheet = air > 0 ? mix(s, { ...inAir(out.fly, tucked, down), turn: s.turn, hw: s.hw }, air) : { ...s };
  const room = 1 - 0.85 * low;
  reach(sheet, motion, 'L', tucked, room);
  reach(sheet, motion, 'R', tucked, room);
  const hop = out.hop * lerp(HOP, LEAP, air * (1 - tucked)) * lerp(1, 0.18, low);
  // Only what sits or hops bobs: on his four paws it would push his chest into the floor.
  const bob = clamp(at.hipsY, -0.06, 0.02) * clamp(s.free + air, 0, 1) * room;
  for (const key of BODY) sheet[key] += hop + bob;
  // As he pushes off, the sheet has his hind paws under the floor: they stay on it till he is up.
  for (const name of PAWS) sheet[`${name}y`] = max(PAW_FLOOR, sheet[`${name}y`] + hop);
  // His rump goes one way, and his chest and head stay.
  sheet.px += at.rump * room;
  sheet.mx += at.rump * 0.5 * room;
  // Pointing he stands as still as a stone, but for his face. Under a roof he sways little.
  const still = (1 - 0.8 * sheet.point) * room;
  for (const key of ['p', ...UPPER]) {
    sheet[`${key}x`] += at.hipsX * still;
    sheet[`${key}z`] += at.hipsZ * 0.5 * still;
  }
  // Leaning to one side, more the higher up.
  const lean = (at.hipsLean + at.chestLean) * still;
  sheet.cx -= lean * 0.08;
  sheet.nx -= lean * 0.12;
  sheet.hx -= lean * 0.18;
  // Tipped forward or back.
  const tip = clamp(at.chestX, -0.3, 0.7) * (1 - sheet.point) * clamp(s.free + air, 0, 1) * room;
  sheet.cy -= tip * 0.03;
  sheet.ny -= tip * 0.06;
  sheet.hy -= tip * 0.09;
  sheet.nz += tip * 0.02;
  sheet.hz += tip * 0.03;
  // Pointing it is in line with his back and still.
  wag(sheet, out.tail, out.lift, low, 1 - sheet.point);
  // Only what his mood lifts counts: the paws of a sheet go from one to the next in steps.
  const lifted = ['L', 'R'].map((side) => clamp(at[`paw${side}free`], 0, 1) * (at[`paw${side}y`] - OLD_PAW[1]));
  wrap(sheet, s.free * (1 - air) * clamp((min(...lifted) - 0.06) / 0.1, 0, 1));
  const most = sheet.neck;
  const yaw = clamp(at.headY + at.headTwist + at.chestY * 0.5, -most, most);
  return {
    sheet,
    face: {
      // Never so far back that his ears are gone behind his head, as it would in a crouch.
      pitch: clamp(at.headX * (1 - sheet.point) - at.chestX * 0.15 + 0.012 * out.breathe, -lerp(0.3, 0.25, low), lerp(0.6, 0.25, low)),
      // Pointing, his head is in line with his body, until he looks back: do you see it?
      yaw: lerp(yaw, -clamp(sheet.turn * 0.65, -0.95, 0.95) * back, sheet.point),
      roll: clamp(at.headZ + at.headTwist * 0.4, -lerp(0.5, 0.25, low), lerp(0.5, 0.25, low)),
      twist: at.chestTwist + at.tailTwist * 0.1,
      breathe: out.breathe,
      earLx: at.earLx * room, earLy: at.earLy * room, earLz: at.earLz * room, earRx: at.earRx * room, earRy: at.earRy * room, earRz: at.earRz * room,
      gazeX: at.gazeX, gazeY: at.gazeY, lids: at.lids * (1 - sheet.awake), mouth: at.mouth,
      scarfX: at.scarfX * room, scarfZ: at.scarfZ * room,
    },
  };
}
