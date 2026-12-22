/**
 * @file The moves a tap can cause: drive off and hop into the chest, bump, wake,
 * lose a cap, doze off and snore. Everything comes from the Outcome; nothing here
 * decides a rule. Each act stops at once when the board calls the tweens off.
 */

import { cellsOf } from '../../core/rules.js';
import { lengthOf } from '../../core/toys.js';
import { GOLD, TURN } from '../toys/palette.js';
import { BOXED, heapSpot } from './cast.js';
import { CONFETTI } from './effects.js';
import { halfOf, homeOf, poseAt, spotOf, trackOf } from './grid.js';
import { CORAL, ON_CUSHION } from './highlights.js';
import { arc, ease } from './timeline.js';

const WIND = 0.14;
const HOP = 0.42;
/** How fast a key spins, in radians a second, while its toy winds up and drives. */
const WINDING = 30;
const SPINNING = 36;
/** A child sees a toy wake up before it drives off. */
const SEE = 0.3;
/** A toy crouches this flat before it leaves, and is this tall as it shoots off. */
const CROUCH = 0.18;
const STRETCH = 0.14;
/** The part of a drive in which the crouch becomes the stretch. */
const LEAP = 0.2;
/** Tiles between two puffs of dust. */
const PUFF_EVERY = 0.55;

/** From the crouch to the stretch at once, then back to its own shape by the end of the drive. */
const speedUp = (k) => (k < LEAP ? CROUCH - (k / LEAP) * (CROUCH + STRETCH) : -STRETCH * ((1 - k) / (1 - LEAP)));

/**
 * @param {Object} stage what one play works with
 * @param {import('../../contracts.js').Level} stage.level
 * @param {ReturnType<import('./cast.js').createCast>} stage.cast
 * @param {ReturnType<import('./timeline.js').createTimeline>} stage.timeline
 * @param {ReturnType<import('./effects.js').createEffects>} stage.effects
 * @param {ReturnType<import('./highlights.js').createHighlights>} stage.lights
 * @param {ReturnType<import('./companion.js').createCompanion>} stage.pip
 * @param {{ x: number, y: number, z: number }} stage.mouth where a toy drops into the chest
 * @param {boolean} stage.calm
 * @param {(cue: import('../../contracts.js').Cue, detail?: Object) => void} stage.cue
 */
export function createActs({ level, cast, timeline, effects, lights, pip, mouth, calm, cue }) {
  const tween = (seconds, step) => timeline.tween(seconds, step);
  const { toys, acting, leaving } = cast;
  let landed = 0;
  // A toy that was hopping at rest stands on the mat again before anything else moves it.
  cast.settle();

  /** Dust behind the wheels of toy `i`, which faces the way it drives. */
  function puff(i, count, speed) {
    const toy = toys[i];
    const heel = halfOf(level, i) + 0.32;
    effects.dust({ x: toy.x - Math.sin(toy.turn) * heel, z: toy.z - Math.cos(toy.turn) * heel }, toy.turn, count, speed);
  }

  function place(i, track, s) {
    const { x, z, turn } = poseAt(track, s, halfOf(level, i));
    Object.assign(toys[i], { x, z, turn });
  }

  /** The nightcap flies off, or back on when `back` is true. */
  async function throwCap(i, back) {
    const toy = toys[i];
    if (calm) {
      toy.caps += back ? 1 : -1;
      return true;
    }
    if (!back) toy.caps -= 1;
    const done = await tween(0.45, (k) => {
      toy.loose = back ? Math.max(0.001, 1 - k) : k;
    });
    if (!done) return false;
    if (back) toy.caps += 1;
    toy.loose = 0;
    return true;
  }

  /** A short shake around the toy's own length. */
  function wobble(i, seconds = 0.45) {
    if (calm) return Promise.resolve(true);
    acting.add(i);
    return tween(seconds, (k) => {
      toys[i].roll = Math.sin(k * Math.PI * 4) * 0.17 * (1 - k);
    }).then((done) => {
      if (done) acting.delete(i);
      return done;
    });
  }

  /** `by` passed sleeper `toy`: it wakes, or loses its first cap. */
  async function wake({ toy: j, effect }, by) {
    const sleeper = toys[j];
    const driver = toys[by];
    effects.trail({ x: driver.x, y: 0.5, z: driver.z }, { x: sleeper.x, y: 0.7, z: sleeper.z }, [GOLD, '#fff6de']);
    lights.light([{ x: Math.round(driver.x + (level.cols - 1) / 2) - (level.cols - 1) / 2,
      z: Math.round(driver.z + (level.rows - 1) / 2) - (level.rows - 1) / 2 }], 0.8);
    cue(effect === 'cap' ? 'cap' : 'wake', { toy: j });
    pip.perk();
    const cap = throwCap(j, false);
    if (effect === 'cap') {
      await Promise.all([cap, wobble(j)]);
      return;
    }
    sleeper.eyesOpen = true;
    sleeper.zzz = false;
    sleeper.squash = 0;
    // Beside its head, so the open eyes stay in sight.
    effects.bang({ x: sleeper.x + 0.4, y: 0.95, z: sleeper.z - 0.15 });
    if (calm) return;
    acting.add(j);
    const jump = await tween(0.34, (k) => {
      sleeper.y = arc(k) * 0.34;
      sleeper.squash = -arc(k) * 0.12;
    });
    if (jump) acting.delete(j);
    await cap;
  }

  /** Into the chest: a high hop, or without motion a quick shrink here and there. */
  async function hop(i) {
    const toy = toys[i];
    const from = { x: toy.x, y: toy.y, z: toy.z, turn: toy.turn };
    const to = heapSpot(mouth, i, lengthOf(level.toys[i].kind) > 1);
    if (calm) {
      if (!(await tween(0.16, (k) => { toy.scale = 1 - k; }))) return false;
      Object.assign(toy, to);
      if (!(await tween(0.2, (k) => { toy.scale = BOXED * k; }))) return false;
    } else {
      const height = 1.3 + Math.hypot(to.x - from.x, to.z - from.z) * 0.18;
      const done = await tween(HOP, (k) => {
        toy.x = from.x + (to.x - from.x) * k;
        toy.z = from.z + (to.z - from.z) * k;
        toy.y = from.y + (to.y - from.y) * k + arc(k) * height;
        toy.squash = -arc(k) * STRETCH;
        toy.scale = 1 - (1 - BOXED) * k * k;
        // Turn in the air to the way it will lie.
        toy.turn = from.turn + Math.atan2(Math.sin(to.turn - from.turn), Math.cos(to.turn - from.turn)) * k;
      });
      if (!done) return false;
    }
    Object.assign(toy, to, { scale: BOXED, squash: 0, caps: 0 });
    // It flattens as it lands, beside whatever comes next: nothing waits for it.
    if (!calm) cast.land(i);
    effects.burst({ x: to.x, y: to.y + 0.3, z: to.z }, CONFETTI, 8, 0.9);
    cue('chest', { step: landed++, toy: i });
    return true;
  }

  /**
   * One toy of a drive step. Resolves when it has left the mat; `later` gets the
   * promises of what still moves: its jump into the chest and the toys it woke.
   */
  async function drive(driver, pace, later) {
    const i = driver.toy;
    const toy = toys[i];
    const half = halfOf(level, i);
    const track = trackOf(level, i, driver.path.map(({ cell }) => cell), driver.exit);
    const end = 2 * half + driver.path.length + (half ? 1.2 : 0.7);
    const waiting = driver.wakes.map((pass) => ({ ...pass }));
    const fire = (upTo) => {
      // The toy pulls up next to the sleeper: its front reaches cell `at` of the road.
      while (waiting.length && half + waiting[0].at + 0.8 <= upTo) later.push(wake(waiting.shift(), i));
    };
    acting.add(i);
    leaving.add(i);
    toy.squash = 0;
    cue('wind', { toy: i });
    const crouch = calm ? 0 : CROUCH;
    while (waiting.length && waiting[0].at < 0) later.push(wake(waiting.shift(), i));
    const rested = toy.keyTurn;
    const wound = await tween(WIND * pace, (k) => {
      place(i, track, half - 0.14 * ease(k));
      toy.squash = crouch * ease(k);
      toy.keyTurn = rested + k * WIND * pace * WINDING;
    });
    if (!wound) return false;
    cue('drive', { toy: i });
    pip.perk();
    puff(i, 5, 1.25);
    let puffed = half;
    const seconds = Math.min(0.55, 0.24 + 0.07 * (end - half)) * pace;
    const wind = toy.keyTurn;
    const done = await tween(seconds, (k) => {
      const s = half - 0.14 + (end - half + 0.14) * k * k;
      place(i, track, s);
      toy.keyTurn = wind + k * seconds * SPINNING;
      toy.y = calm ? 0 : Math.abs(Math.sin(s * 8)) * 0.035;
      toy.squash = calm ? 0 : speedUp(k);
      if (s - puffed > PUFF_EVERY) {
        puffed = s;
        puff(i, 2, 0.8);
      }
      fire(s);
    });
    if (!done) return false;
    fire(Infinity);
    later.push(hop(i));
    return true;
  }

  /** Drive up to the toy in the way, bump, and roll back. */
  async function bump(i, by, path) {
    const toy = toys[i];
    const half = halfOf(level, i);
    const track = trackOf(level, i, path.map(({ cell }) => cell), path[path.length - 1]?.dir);
    const reach = path.length + 0.26;
    acting.add(i);
    toy.squash = 0;
    const crouched = await tween(0.1, (k) => {
      place(i, track, half - 0.09 * ease(k));
      toy.squash = calm ? 0 : CROUCH * ease(k);
    });
    if (!crouched) return false;
    const there = await tween(0.14 + 0.07 * path.length, (k) => {
      place(i, track, half - 0.09 + (reach + 0.09) * k * k);
      toy.squash = calm ? 0 : speedUp(k);
    });
    if (!there) return false;
    cue('bump', { toy: i });
    const nose = track.at(half + reach + half + 0.4);
    effects.burst({ x: nose.x, y: 0.55, z: nose.z }, [CORAL, '#fffbf1'], 8, 0.8);
    lights.light(cellsOf(level.toys[by]).map((cell) => spotOf(level, cell)), 0.9, CORAL);
    const [shaken, back] = await Promise.all([wobble(by), tween(0.3, (k) => {
      place(i, track, half + reach * (1 - ease(k)));
      toy.y = calm ? 0 : arc(k) * 0.12;
    })]);
    if (!shaken || !back) return false;
    const home = homeOf(level, i);
    Object.assign(toy, { x: home.x, y: 0, z: home.z, turn: TURN[level.toys[i].dir] });
    acting.delete(i);
    return true;
  }

  /** A woken toy whose road is closed: it tries, and falls asleep again. */
  async function doze({ toy: i, by, path }) {
    if (!(await bump(i, by, path))) return false;
    const toy = toys[i];
    cue('doze', { toy: i });
    toy.eyesOpen = false;
    toy.zzz = true;
    acting.add(i);
    const yawn = calm ? Promise.resolve(true) : tween(0.4, (k) => { toy.squash = arc(k) * 0.14; });
    const [cap, sat] = await Promise.all([throwCap(i, true), yawn]);
    if (cap && sat) acting.delete(i);
    return cap && sat;
  }

  return {
    bump,

    /** At a dead end: the tiles of the sleepers that are left light up, and they stir once. */
    restless(sleepers) {
      const tiles = sleepers.flatMap((i) => cellsOf(level.toys[i]).map((cell) => spotOf(level, cell)));
      lights.light(tiles, 2, undefined, ON_CUSHION);
      return Promise.all(sleepers.map((i) => wobble(i, 0.6)));
    },

    /** A tap on a sleeper: it snores, and the tiles to drive over light up. */
    snore(i, tiles) {
      cue('snore', { toy: i });
      lights.light(tiles.map((cell) => spotOf(level, cell)), 1.8);
      pip.strike('point', 1.8);
      return wobble(i);
    },

    /** Every step of a drive, one after the other, a little faster each time. */
    async chain(steps) {
      const later = [];
      let n = 0;
      for (const step of steps) {
        if (step.kind === 'doze') {
          if (!(await doze(step))) return false;
          continue;
        }
        const pace = Math.max(0.65, 1 - 0.1 * n++);
        const gone = await Promise.all(step.drivers.map((driver) => drive(driver, pace, later)));
        if (!gone.every(Boolean)) return false;
        const woke = step.drivers.some((driver) => driver.wakes.length);
        if (woke && step !== steps[steps.length - 1] && !(await tween(SEE * pace))) return false;
      }
      // A wake resolves with nothing; a hop that was called off gives false.
      return !(await Promise.all(later)).includes(false);
    },
  };
}
