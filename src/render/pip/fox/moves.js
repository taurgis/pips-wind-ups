/**
 * @file Pip from one thing to the next. What he does with his body gives a sheet
 * (poses.js): he sits, gathers and leaps, holds something down or points. One
 * sheet turns into the next, a paw that has to go elsewhere takes a step
 * (steps.js), and his mood is laid over it (mood.js).
 */

import { moveExtras } from '../extras.js';
import { ease } from './ease.js';
import { keepOut, mood, resting } from './mood.js';
import { crouched, gathering, grounded, holding, leaping, pointing, sitting, spotting, standing } from './poses.js';
import { SIZE } from './shape.js';
import { clamp, mix, PAWS } from './sheet.js';
import { createSteps } from './steps.js';

/** @typedef {import('./sheet.js').Sheet} Sheet */
/** @typedef {import('./mood.js').Guard} Guard */
/** What his body is asked to do besides his mood. @typedef {{ how: 'gather'|'leap'|'stand', k: number }} Act */

const [STAND, CROUCH] = [standing(), crouched()];
/** Seconds in which one sheet turns into another. */
const BLEND = 0.37;
/** and in which he turns his whole body to something: he has to step round. */
const BLEND_ROUND = 0.6;
/** He is drawn this much larger than the mesh, and so as large as the figure has always been. */
const LARGE = 1.12;
/** Where a pose of gestures.js looks over a moment that the body shows: when he looks back while
 *  he points, and when he throws his weight on what he holds. */
const ASKS = { from: 1.5, to: 2.3, first: 1.1, every: 2.6 };
const HEAVE = { up: 0.12, held: 0.6, gone: 0.95 };
/** Where he points unless told otherwise: up to what lies behind him, a little to his left. */
const BEHIND = Object.freeze([0.71, 0.61, -0.35]);

const { max, sqrt } = Math;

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
  let long = BLEND;
  const steps = createSteps();
  /** How high his mood had him a frame ago, and how far he is coming down. */
  let high = 0;
  let down = 0;
  let back = 0;
  let air = 0;

  const nameOf = () => {
    if (act) return act.how;
    if (motion.pose === 'lean' || motion.pose === 'heave') return 'hold';
    return motion.pose === 'point' ? 'point' : 'sit';
  };

  /** @param {string} name @param {number} held seconds in his pose */
  function asked(name, held) {
    if (name === 'gather') return gathering(act?.k ?? 0);
    if (name === 'leap') return leaping(act?.k ?? 0);
    // Landed, he gives with it for a moment.
    if (name === 'stand') return mix(STAND, CROUCH, clamp(motion.at.crouch, -0.1, 1));
    if (name === 'hold') return holding(motion.pose === 'heave' && !calm ? heaveAt(held) : 0);
    if (name === 'point') return sits ? spotting(aim) : pointing(aim, chin);
    return resting(motion);
  }

  /** The sheet of this moment, with the last one fading out of it. */
  function sheet(dt, held) {
    const name = nameOf();
    const next = grounded(asked(name, held));
    if (name !== how) {
      rest = {};
      for (const key in next) rest[key] = shown[key] - next[key];
      // His paws step to where they have to be (steps.js).
      for (const end of PAWS) for (const of of 'xyzft') rest[end + of] = 0;
      if (how === 'leap' && !calm) motion.speed.crouch += 9;
      since = 0;
      long = (name === 'point' || how === 'point') && !sits && !calm ? BLEND_ROUND : BLEND;
      how = name;
    }
    if (!rest) {
      shown = next;
      return;
    }
    since += dt;
    const b = ease(since / long);
    /** @type {Sheet} */
    const before = {};
    for (const key in next) before[key] = next[key] + rest[key];
    shown = mix(next, before, 1 - b);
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
      // A leap of its own leaves no room for the hop of a mood.
      const off = act || motion.out.hop <= 0 ? 0 : max(motion.out.leap, guard?.tucked ?? 0);
      air = dt <= 0 ? off : air + clamp(off - air, -dt * 7, dt * 10);
      const asks = how === 'point' && !calm ? asksAt(held) : Number(how === 'point');
      back = dt <= 0 || calm ? asks : back + clamp(asks - back, -dt * 5, dt * 5);
      const height = motion.out.hop;
      const falls = dt <= 0 || calm ? 0 : clamp((high - height) / dt * 3, 0, 1);
      high = height;
      down = dt <= 0 ? 0 : down + clamp(falls - down, -dt * 8, dt * 8);
      const now = mood(shown, motion, { air, back, tucked: guard?.tucked ?? 0, down });
      // Chin up, his head comes back over his body, or it would hide his scarf and chest.
      const up = chin * (1 - 0.6 * now.sheet.point) * (act ? 0.4 : 1);
      now.face.pitch -= up;
      now.sheet.hz -= up * 0.09;
      now.sheet.nz -= up * 0.04;
      steps.update(now.sheet, calm ? 0 : dt, group.rotation.y + now.sheet.turn, motion.out.hop > 0 || how === 'leap');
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
