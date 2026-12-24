/**
 * @file Pip from one thing to the next. What he does with his body gives a sheet
 * (poses.js): he sits, gathers and leaps, holds something down or points. One
 * sheet turns into the next, a paw that has to go elsewhere is picked up, and
 * his mood (motion.js, gestures.js) moves what the sheet leaves free: head, ears,
 * eyes and mouth always, his front paws when he sits.
 */

import { moveExtras } from '../extras.js';
import { ease } from './ease.js';
import { grounded, holding, hopping, landing, leaping, mix, PAWS, pointing, crouched, sitting, spotting, standing, TAIL_WRAP } from './poses.js';
import { TAIL_R } from './rig.js';
import { SIZE } from './shape.js';

/** @typedef {import('./poses.js').Sheet} Sheet */
/** What his body is asked to do besides his mood. @typedef {{ how: 'gather'|'leap'|'stand', k: number }} Act */
/** A round thing about his head that his front paws stay out of, such as a diving helmet: so far
 *  above and ahead of where his head turns, and so wide, in model units. `tucked`, 0 to 1: how far
 *  it has him keep his paws before his chest when he jumps for joy or waves.
 *  @typedef {{ up: number, ahead: number, radius: number, tucked: number }} Guard */

/** Seconds in which one sheet turns into another. */
const BLEND = 0.37;
/** Turning his whole body faster than this, in radians a second, his paws leave the floor: */
const SPIN = 1;
/** so far, and for a moment after: a quick little hop round, so that they never twist. */
const SPIN_LIFT = 0.035;
const SPIN_REST = 0.12;
/** The furthest to the side a front paw goes. */
const SPREAD = 0.25;
/** The lowest the middle of a paw may be. */
const PAW_FLOOR = 0.024;
/** Where motion.js has a paw at rest, of the figure that all Pip games share. */
const OLD_PAW = [0.072, 0.075, 0.108];
/** He is drawn this much larger than the mesh, and so as large as the figure has always been. */
const LARGE = 1.12;
/** Where a pose of gestures.js looks over a moment that the body shows: when he looks back while
 *  he points, and when he throws his weight on what he holds. */
const ASKS = { from: 1.5, to: 2.3, first: 1.1, every: 2.6 };
const HEAVE = { up: 0.12, held: 0.6, gone: 0.95 };
/** Where he points unless told otherwise: up to what lies behind him, a little to his left. */
const BEHIND = Object.freeze([0.71, 0.61, -0.35]);
/** Everything that goes up and down with his body; his tail hangs from his pelvis. */
const BODY = ['py', 'my', 'cy', 'ny', 'hy'];
const UPPER = ['m', 'c', 'n', 'h'];

const { abs, atan2, cos, hypot, max, min, sin, sqrt } = Math;
const clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => min(b, max(a, v));
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;

/** A front paw goes where the mood has it, as far as it is free. With something round about his head
 *  (`tucked`) a paw that would go up goes forward instead: he holds it out, as a fox gives a paw. */
function reach(/** @type {Sheet} */ s, /** @type {Record<string, number>} */ at, /** @type {'L'|'R'} */ side, tucked = 0) {
  const sign = side === 'L' ? 1 : -1;
  const free = clamp(at[`paw${side}free`], 0, 1) * s.free;
  if (free <= 0) return;
  const name = `f${side}`;
  const [ox, oy, oz] = [at[`paw${side}x`] - sign * OLD_PAW[0], at[`paw${side}y`] - OLD_PAW[1], at[`paw${side}z`] - OLD_PAW[2]];
  // Up in the air his two dark paws stay apart, or they would read as one spot on his chest.
  const spread = 0.04 * clamp(oy * 5, 0, 1);
  let x = clamp(s[`${name}x`] + ox * 0.85 + sign * spread, -0.23, 0.23);
  let y = min(s[`${name}y`] + max(0, oy) * 0.95, 0.52);
  let z = min(s[`${name}z`] + oz * 0.7 + 0.03 * clamp(oy * 4, 0, 1), 0.26);
  const forth = tucked * clamp((oy - 0.1) * 5, 0, 1);
  if (forth > 0) {
    x = lerp(x, sign * 0.08 + (ox - sign * 0.19) * 0.6, forth);
    y = lerp(y, min(y, 0.24), forth);
    z = lerp(z, s[`${name}z`] + 0.19, forth);
  }
  const up = clamp((y - 0.1) / 0.25, 0, 1);
  s[`${name}x`] = lerp(s[`${name}x`], x, free);
  s[`${name}y`] = max(PAW_FLOOR, lerp(s[`${name}y`], y, free));
  s[`${name}z`] = lerp(s[`${name}z`], z, free);
  // Lifted, the wrist goes under the paw.
  s[`${name}f`] = lerp(s[`${name}f`], -1.5 * up, free);
  s[`${name}t`] = lerp(s[`${name}t`], -1.0 * up, free);
}

/** A front paw that would go into the round thing about his head stays outside it: it gives way
 *  sideways, and as far down as it has to. */
function keepOut(/** @type {Sheet} */ s, /** @type {Guard} */ { up, ahead, radius }) {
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

/** His tail wags and lifts as his mood has it, about its root. */
function wag(/** @type {Sheet} */ s, /** @type {Float64Array} */ turn, /** @type {Float64Array} */ lift) {
  for (let i = 1; i < 6; i++) {
    const a = clamp(turn[min(3, i - 1)] * 0.3, -0.4, 0.4);
    const [dx, dz] = [s[`t${i}x`] - s.t0x, s[`t${i}z`] - s.t0z];
    s[`t${i}x`] = s.t0x + dx * cos(a) + dz * sin(a);
    s[`t${i}z`] = s.t0z + dz * cos(a) - dx * sin(a);
    s[`t${i}y`] += clamp(lift[min(3, i - 1)], -0.6, 0.6) * 0.025 * i;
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

/**
 * His mood laid over a sheet, and what it asks of his face.
 * @param {Sheet} s @param {any} motion of motion.js @param {number} air how much he is off the ground, 0 to 1
 * @param {number} back how far he looks back at the child while his body points, 0 to 1
 * @param {number} tucked how far his front paws stay under what is round his head (`Guard`)
 * @param {number} down how far he is coming down again, 0 to 1
 * @returns {{ sheet: Sheet, face: import('./figure.js').Face }}
 */
function mood(s, motion, air, back, tucked, down) {
  const { at, out } = motion;
  // A hop or a leap of his mood: all four paws leave the floor.
  let top = air > 0 ? hopping(tucked) : null;
  if (top && down > 0) top = mix(top, landing(top), down);
  const sheet = top ? mix(s, top, air) : { ...s };
  reach(sheet, at, 'L', tucked);
  reach(sheet, at, 'R', tucked);
  const hop = out.hop * 0.45;
  // Only what sits or hops bobs: on his four paws it would push his chest into the floor.
  const bob = clamp(at.hipsY, -0.06, 0.02) * clamp(s.free + air, 0, 1);
  for (const key of BODY) sheet[key] += hop + bob;
  // The hop's sheet has his hind paws under the floor: they are there only once he is up.
  for (const name of PAWS) sheet[`${name}y`] = max(PAW_FLOOR, sheet[`${name}y`] + hop);
  // Pointing he stands as still as a stone, but for his face.
  const still = 1 - 0.8 * sheet.point;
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
  const tip = clamp(at.chestX, -0.3, 0.7) * (1 - sheet.point) * clamp(s.free + air, 0, 1);
  sheet.cy -= tip * 0.03;
  sheet.ny -= tip * 0.06;
  sheet.hy -= tip * 0.09;
  sheet.nz += tip * 0.02;
  sheet.hz += tip * 0.03;
  if (sheet.point < 0.5) wag(sheet, out.tail, out.lift);
  wrap(sheet, s.free * (1 - air) * clamp((min(sheet.fLy, sheet.fRy) - 0.08) / 0.1, 0, 1));
  const most = sheet.neck;
  const yaw = clamp(at.headY + at.headTwist + at.chestY * 0.5, -most, most);
  return {
    sheet,
    face: {
      // Never so far back that his ears are gone behind his head, as it would in a crouch.
      pitch: clamp(at.headX * (1 - sheet.point) - at.chestX * 0.15 + 0.012 * out.breathe, -0.3, 0.6),
      // Pointing, his head is in line with his body, until he looks back: do you see it?
      yaw: lerp(yaw, -clamp(sheet.turn * 0.65, -0.95, 0.95) * back, sheet.point),
      roll: clamp(at.headZ + at.headTwist * 0.4, -0.5, 0.5),
      twist: at.chestTwist + at.tailTwist * 0.1,
      breathe: out.breathe,
      earLx: at.earLx, earLz: at.earLz, earRx: at.earRx, earRz: at.earRz,
      gazeX: at.gazeX, gazeY: at.gazeY, lids: at.lids * (1 - sheet.awake), mouth: at.mouth,
      scarfX: at.scarfX, scarfZ: at.scarfZ,
    },
  };
}

/** How much of a pose's one moment is on, `t` seconds into it. */
function heaveAt(/** @type {number} */ t) {
  return ease(t / HEAVE.up) * (1 - ease((t - HEAVE.held) / (HEAVE.gone - HEAVE.held)));
}

/** Whether he looks back at the child, `t` seconds into pointing. */
function asksAt(/** @type {number} */ t) {
  const round = t < ASKS.first + ASKS.every ? t : ASKS.first + ((t - ASKS.first) % ASKS.every);
  return round > ASKS.from && round < ASKS.to ? 1 : 0;
}

/**
 * @param {ReturnType<typeof import('./figure.js').createFigure>} figure
 * @param {any} motion of motion.js
 * @param {number} chin how far his chin is up and his head back, for a camera that looks down on him
 * @param {import('three').Object3D} group what the caller places and turns: the figure is inside it
 * @param {boolean} [sits] he stays sitting to point (poses.js `spotting`)
 */
export function createMoves(figure, motion, chin, group, sits = false) {
  /** @type {Act|null} */
  let act = null;
  let calm = false;
  /** @type {Guard|null} */
  let guard = null;
  /** Where the thing is that he points at, from his eyes. */
  let aim = /** @type {readonly number[]} */ (BEHIND);
  /** What he does, what is asked of him, what was asked a frame ago, and what is left of the sheet before. */
  let how = 'sit';
  let shown = sitting();
  /** @type {Sheet|null} */
  let rest = null;
  let since = 0;
  /** @type {number|null} the way he faced a frame ago, by the caller and by himself */
  let turnWas = null;
  let spin = 0;
  /** How high his mood had him a frame ago, and how far he is coming down. */
  let high = 0;
  let down = 0;
  let back = 0;
  let air = 0;
  /** How high each paw is lifted over the floor on its way to where a new sheet wants it. */
  const hop = [0, 0, 0, 0];

  const nameOf = () => {
    if (act) return act.how;
    if (motion.pose === 'lean' || motion.pose === 'heave') return 'hold';
    return motion.pose === 'point' ? 'point' : 'sit';
  };

  /** @param {string} name @param {number} held seconds in his pose */
  function asked(name, held) {
    if (name === 'gather') return mix(standing(), crouched(), ease(act?.k ?? 0));
    if (name === 'leap') return leaping(act?.k ?? 0);
    if (name === 'stand') return standing();
    if (name === 'hold') return holding(motion.pose === 'heave' && !calm ? heaveAt(held) : 0);
    if (name === 'point') return sits ? spotting(aim) : pointing(aim, chin);
    return sitting();
  }

  /** The sheet of this moment, with the last one fading out of it. */
  function sheet(dt, held) {
    const name = nameOf();
    const next = grounded(asked(name, held));
    if (name !== how) {
      rest = {};
      for (const key in next) rest[key] = shown[key] - next[key];
      since = 0;
      how = name;
    }
    for (let i = 0; i < 4; i++) hop[i] = max(0, hop[i] - dt * 0.4);
    if (!rest) {
      shown = next;
      return;
    }
    since += dt;
    const b = ease(since / BLEND);
    shown = { ...next };
    for (const key in next) shown[key] += rest[key] * (1 - b);
    // None goes into the floor on the way.
    for (const end of PAWS) shown[`${end}y`] = max(shown[`${end}y`], min(next[`${end}y`], PAW_FLOOR));
    // A paw that has to move elsewhere is picked up, not dragged. Up quickly, down as it arrives.
    if (!calm) {
      const up = sin(Math.PI * (b < 0.5 ? min(0.5, sqrt(b)) : b));
      PAWS.forEach((end, i) => {
        const off = hypot(rest[`${end}x`], rest[`${end}z`]);
        if (off > 0.008) hop[i] = max(hop[i], min(0.05, 0.014 + off * 0.5) * up);
      });
    }
    if (b >= 1) rest = null;
  }

  return {
    /** @param {Act|null} next */
    set(next) { act = next; },
    /** Where the thing is that he points at: a direction of length 1 from his eyes, or null. */
    aim(/** @type {readonly number[]|null} */ way) { aim = way ?? BEHIND; },
    /** He goes from one sheet to the next, or is asked to act. */
    get moving() { return Boolean(rest) || act !== null; },
    setCalm(/** @type {boolean} */ next) { calm = next; },
    setGuard(/** @type {Guard|null} */ next) { guard = next; },
    /** After his mood has moved in this frame. @param {number} dt @param {number} held seconds in his pose */
    update(dt, held) {
      sheet(dt, held);
      const facing = group.rotation.y + shown.turn;
      const turned = turnWas === null ? 0 : abs(atan2(sin(facing - turnWas), cos(facing - turnWas)));
      turnWas = facing;
      spin = !calm && turned > dt * SPIN ? 1 : max(0, spin - dt / SPIN_REST);
      const lifted = { ...shown };
      PAWS.forEach((end, i) => { lifted[`${end}y`] += spin * SPIN_LIFT + hop[i]; });
      // A leap of its own leaves no room for the hop of a mood.
      const off = act ? 0 : clamp(motion.out.hop / 0.07, 0, 1);
      air = dt <= 0 ? off : air + clamp(off - air, -dt * 6, dt * 6);
      const asks = how === 'point' && !calm ? asksAt(held) : Number(how === 'point');
      back = dt <= 0 || calm ? asks : back + clamp(asks - back, -dt * 5, dt * 5);
      const height = motion.out.hop;
      const falls = dt <= 0 || calm ? 0 : clamp((high - height) / dt * 3, 0, 1);
      high = height;
      down = dt <= 0 ? 0 : down + clamp(falls - down, -dt * 8, dt * 8);
      const now = mood(lifted, motion, air, back, guard?.tucked ?? 0, down);
      // Chin up, his head comes back over his body, or it would hide his scarf and chest.
      const up = chin * (1 - 0.6 * now.sheet.point) * (act ? 0.4 : 1);
      now.face.pitch -= up;
      now.sheet.hz -= up * 0.09;
      now.sheet.nz -= up * 0.04;
      if (guard) keepOut(now.sheet, guard);
      figure.apply(now.sheet, now.face);
      moveExtras(figure.bones, motion.out, SIZE);
      const stretch = motion.out.stretch;
      const thin = 1 / sqrt(stretch);
      const size = now.sheet.size * LARGE;
      figure.group.scale.set(thin * size, stretch * size, thin * size);
      figure.group.rotation.y = now.sheet.turn;
    },
  };
}
