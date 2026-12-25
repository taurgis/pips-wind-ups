/**
 * @file The moves a tap can cause: drive or jump off the mat, bump, wake, lose a
 * cap, doze off, snore and a dead end. What the alarm clock and the music box do
 * to others is in spells.js, the frog's jumps in hop.js and the way from the mat
 * into the chest in rim.js. Everything comes from the Outcome; nothing here
 * decides a rule. Each act stops at once when the board calls the tweens off.
 */

import { cellsOf } from '../../core/rules.js';
import { jumps, lengthOf, lulls } from '../../core/toys.js';
import { GOLD, TURN } from '../toys/palette.js';
import { BOXED, heapSpot } from './cast.js';
import { CONFETTI } from './effects.js';
import { halfOf, homeOf, poseAt, spotOf, trackOf } from './grid.js';
import { hopAt, hopBump, hopMarks, hopSeconds, hopSquash } from './hop.js';
import { CORAL, ON_CUSHION } from './highlights.js';
import { cornering, LONG_ON_RIM, ON_RIM, RIM } from './rim.js';
import { createSpells } from './spells.js';
import { arc, ease } from './timeline.js';

const WIND = 0.14;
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
/** Over these last tiles of its road a toy shrinks to fit the edge and takes the corner onto it. */
const OFF = 0.7;
/** A music box leaves a note behind this often, in tiles. */
const TUNE_EVERY = 0.9;
/** The light around a box stands out past its walls. */
const AROUND = 1.26;

/** From the crouch to the stretch at once, then back to its own shape by the end of the drive. */
const speedUp = (k) => (k < LEAP ? CROUCH - (k / LEAP) * (CROUCH + STRETCH) : -STRETCH * ((1 - k) / (1 - LEAP)));

/**
 * @param {Object} stage what one play works with
 * @param {import('../../contracts.js').Level} stage.level
 * @param {ReturnType<typeof import('./cast.js').createCast>} stage.cast
 * @param {ReturnType<typeof import('./timeline.js').createTimeline>} stage.timeline
 * @param {ReturnType<typeof import('./effects.js').createEffects>} stage.effects
 * @param {ReturnType<typeof import('./highlights.js').createHighlights>} stage.lights
 * @param {ReturnType<typeof import('./companion.js').createCompanion>} stage.pip
 * @param {{ x: number, y: number, z: number, beside?: -1|0|1 }} stage.mouth where a toy drops into the chest
 * @param {boolean} stage.calm
 * @param {(cue: import('../../contracts.js').Cue, detail?: Object) => void} stage.cue
 * @param {ReturnType<typeof import('./boxes.js').createBoxes>} stage.boxes
 */
export function createActs({ level, cast, timeline, effects, lights, pip, mouth, calm, cue, boxes }) {
  const tween = (seconds, step) => timeline.tween(seconds, step);
  const { toys, acting, leaving } = cast;
  // The game counts the notes of the chest on from the toys that had gone before
  // this tap. One of those may still be on its way, and lands after this one.
  const before = cast.gone;
  // A toy that was hopping at rest stands on the mat again before anything else moves it.
  cast.settle();

  /** Dust behind the wheels of toy `i`, which faces the way it drives. */
  function puff(i, count, speed) {
    const toy = toys[i];
    const heel = halfOf(level, i) + 0.32;
    effects.dust({ x: toy.x - Math.sin(toy.turn) * heel, z: toy.z - Math.cos(toy.turn) * heel }, toy.turn, count, speed);
  }

  const tilesOf = (i) => cellsOf(level.toys[i]).map((cell) => spotOf(level, cell));

  function place(i, track, s) {
    const { x, z, turn } = poseAt(track, s, halfOf(level, i));
    Object.assign(toys[i], { x, z, turn });
  }

  /** The nightcap flies off, or back on when `back` is true. */
  async function throwCap(i, back, seconds = 0.45) {
    const toy = toys[i];
    if (calm) {
      toy.caps += back ? 1 : -1;
      return true;
    }
    if (!back) toy.caps -= 1;
    const done = await tween(seconds, (k) => {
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
    if (spells.rings(by)) lights.light(tilesOf(j), 0.8, undefined, ON_CUSHION);
    else {
      lights.light([{ x: Math.round(driver.x + (level.cols - 1) / 2) - (level.cols - 1) / 2,
        z: Math.round(driver.z + (level.rows - 1) / 2) - (level.rows - 1) / 2 }], 0.8);
    }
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

  const spells = createSpells({ level, toys, tween, effects, cast, calm, wake, throwCap });

  /** Toy `i` lies in the chest. */
  function arrived(i) {
    const to = toys[i];
    effects.burst({ x: to.x, y: to.y + 0.3, z: to.z }, CONFETTI, 8, 0.9);
    cue('chest', { step: cast.land(i, !calm) - before, toy: i });
  }

  /** With calm motion nothing drives to the chest or hops: the toy shrinks here and grows there. */
  async function slip(i) {
    const toy = toys[i];
    const to = heapSpot(mouth, i, lengthOf(level.toys[i].kind) > 1);
    if (!(await tween(0.16, (k) => { toy.scale = 1 - k; }))) return false;
    Object.assign(toy, to);
    if (!(await tween(0.2, (k) => { toy.scale = BOXED * k; }))) return false;
    Object.assign(toy, to, { scale: BOXED, squash: 0, caps: 0 });
    arrived(i);
    return true;
  }

  /**
   * One toy of a drive step. Resolves when it has left the mat, and from there
   * the cast takes it to the chest; `later` gets the promises of what still moves:
   * the toys it woke or put to sleep.
   */
  async function drive(driver, pace, later) {
    const i = driver.toy;
    const toy = toys[i];
    const { kind } = level.toys[i];
    const half = halfOf(level, i);
    const frog = jumps(kind);
    const track = trackOf(level, i, driver.path.map(({ cell }) => cell), driver.exit);
    const marks = frog ? hopMarks(level, level.toys[i], driver.path, driver.exit) : null;
    // Half a tile past the middle of the last cell is the end of the mat, and then its edge.
    const end = marks ? marks.at(-1) : 2 * half + driver.path.length + 0.5 + RIM;
    const waiting = driver.wakes.map((pass) => ({ ...pass }));
    const act = (pass) => later.push(pass.effect === 'lull' ? spells.lull(pass, i) : wake(pass, i));
    // The toy pulls up next to the other one: its front reaches cell `at` of the road. A frog lands there.
    const reached = marks ? (at) => marks[at + 1] - 0.1 : (at) => half + at + 0.8;
    const fire = (upTo) => {
      while (waiting.length && reached(waiting[0].at) <= upTo) act(waiting.shift());
    };
    acting.add(i);
    leaving.add(i);
    pip.watch(toy);
    toy.squash = 0;
    cue('wind', { toy: i });
    const crouch = calm ? 0 : CROUCH;
    // What happens while it is still parked; a ringing clock takes all of it.
    if (spells.rings(i)) later.push(...spells.ring(i, waiting.splice(0)));
    while (waiting.length && waiting[0].at < 0) act(waiting.shift());
    const rested = toy.keyTurn;
    const wound = await tween(WIND * pace, (k) => {
      place(i, track, half - 0.14 * ease(k));
      toy.squash = crouch * ease(k);
      toy.keyTurn = rested + k * WIND * pace * WINDING;
    });
    if (!wound) return false;
    cue('drive', { toy: i });
    pip.perk();
    const done = await (marks ? leap : roll)(i, { track, marks, end, pace, fire });
    if (!done) return false;
    fire(Infinity);
    if (calm) later.push(slip(i));
    else cast.depart(i, () => arrived(i));
    return true;
  }

  /** Over the last part of its way off the mat (`off`, 0 to 1) a toy shrinks and turns onto the edge. */
  function shrink(i, off, exit) {
    const toy = toys[i];
    toy.scale = 1 - (1 - (halfOf(level, i) ? LONG_ON_RIM : ON_RIM)) * off;
    toy.turn = cornering(level, exit, mouth.x, toy.turn, off, mouth.beside ? mouth.z : null);
  }

  /** Along the road on its wheels. */
  /** @param {number} i @param {{ track: any, end: number, pace: number, fire: (upTo: number) => void, marks?: number[] }} way */
  function roll(i, { track, end, pace, fire }) {
    const toy = toys[i];
    const half = halfOf(level, i);
    const sings = lulls(level.toys[i].kind);
    const exit = track.at(end);
    puff(i, 5, 1.25);
    let puffed = half;
    let sung = -TUNE_EVERY;
    const seconds = Math.min(0.55, 0.24 + 0.07 * (end - half)) * pace;
    const wind = toy.keyTurn;
    return tween(seconds, (k) => {
      const s = half - 0.14 + (end - half + 0.14) * k * k;
      place(i, track, s);
      toy.keyTurn = wind + k * seconds * SPINNING;
      toy.y = calm ? 0 : Math.abs(Math.sin(s * 8)) * 0.035;
      toy.squash = calm ? 0 : speedUp(k);
      if (!calm) shrink(i, Math.max(0, Math.min(1, 1 - (end - s) / OFF)), exit);
      if (s - puffed > PUFF_EVERY) {
        puffed = s;
        puff(i, 2, 0.8);
      }
      if (sings && !calm && s - sung > TUNE_EVERY) {
        sung = s;
        effects.note({ x: toy.x, y: 0.8, z: toy.z });
      }
      fire(s);
    });
  }

  /** From tile to tile in arcs. Calm motion keeps the arc: it says the frog goes over, not through. */
  function leap(i, { track, marks, end, pace, fire }) {
    const toy = toys[i];
    const exit = track.at(end);
    const last = marks.length - 2;
    const wind = toy.keyTurn;
    const seconds = hopSeconds(last + 1) * pace;
    let landed = 0;
    puff(i, 4, 1);
    return tween(seconds, (k) => {
      const { s, y, leg, u } = hopAt(marks, k, -0.14);
      place(i, track, s);
      toy.keyTurn = wind + k * seconds * SPINNING;
      toy.y = y;
      toy.squash = calm ? 0 : hopSquash(u);
      if (!calm && leg === last) shrink(i, Math.max(0, u * 2 - 1), exit);
      if (leg > landed) {
        landed = leg;
        puff(i, 3, 0.9);
      }
      fire(s);
    });
  }

  /**
   * Drive up to the toy or the shut road in the way, bump, and roll back. A frog jumps into it.
   * @param {() => void} [hit] at the moment of the bump
   */
  async function bump(i, by, path, jack, hit) {
    const toy = toys[i];
    const half = halfOf(level, i);
    const track = trackOf(level, i, path.map(({ cell }) => cell), path[path.length - 1]?.dir);
    const hop = jumps(level.toys[i].kind) ? hopBump(path.length) : null;
    const reach = hop ? hop.reach : path.length + 0.26;
    acting.add(i);
    pip.watch(toy);
    toy.squash = 0;
    const crouched = await tween(0.1, (k) => {
      place(i, track, half - 0.09 * ease(k));
      toy.squash = calm ? 0 : CROUCH * ease(k);
    });
    if (!crouched) return false;
    const there = await tween(hop ? hop.seconds : 0.14 + 0.07 * path.length, (k) => {
      if (hop) {
        const { s, y, u } = hop.at(k, -0.09);
        place(i, track, s);
        toy.y = y;
        toy.squash = calm ? 0 : hopSquash(u);
        return;
      }
      place(i, track, half - 0.09 + (reach + 0.09) * k * k);
      toy.squash = calm ? 0 : speedUp(k);
    });
    if (!there) return false;
    hit?.();
    cue('bump', { toy: i, ...(by < 0 ? { kind: 'jack' } : {}) });
    const nose = track.at(half + reach + half + 0.4);
    effects.burst({ x: nose.x, y: 0.55, z: nose.z }, [CORAL, '#fffbf1'], 8, 0.8);
    if (by < 0) {
      lights.light([spotOf(level, level.jacks[jack].at)], 0.9, CORAL, 0, AROUND);
      if (!calm) boxes.shake([jack]);
    } else lights.light(tilesOf(by), 0.9, CORAL);
    const height = toy.y;
    const [shaken, back] = await Promise.all([by < 0 || wobble(by), tween(0.3, (k) => {
      place(i, track, half + reach * (1 - ease(k)));
      // A frog comes down on its way home; a toy on wheels bounces once.
      toy.y = hop ? height * (1 - k) + arc(k) * 0.6 : (calm ? 0 : arc(k) * 0.12);
      toy.squash = 0;
    })]);
    if (!shaken || !back) return false;
    const home = homeOf(level, i);
    Object.assign(toy, { x: home.x, y: 0, z: home.z, turn: TURN[level.toys[i].dir] });
    acting.delete(i);
    return true;
  }

  /** A woken toy whose road is closed: it tries, and falls asleep again. */
  async function doze({ toy: i, by, path, jack }) {
    if (!(await bump(i, by, path, jack))) return false;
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

  /**
   * At a dead end: the tiles of the sleepers that are left light up, and they
   * stir once. With nobody asleep it is a box that is in the way: it wobbles in
   * a ring of light.
   * @param {number[]} sleepers
   * @param {number[]} shut the boxes to point at without a sleeper
   */
  function deadEnd(sleepers, shut) {
    if (sleepers.length) {
      lights.light(sleepers.flatMap(tilesOf), 2, undefined, ON_CUSHION);
      return Promise.all(sleepers.map((i) => wobble(i, 0.6)));
    }
    lights.light(shut.map((k) => spotOf(level, level.jacks[k].at)), 2, undefined, 0, AROUND);
    // Its own clock: nothing waits for it.
    if (!calm) boxes.shake(shut, 0.9);
    return Promise.resolve([]);
  }

  return {
    bump,
    deadEnd,

    /** A tap on a sleeper: it snores, and the tiles to drive over light up. */
    snore(i, tiles) {
      cue('snore', { toy: i });
      lights.light(tiles.map((cell) => spotOf(level, cell)), 1.8);
      pip.watch(toys[i]);
      pip.strike('point', 1.8);
      return wobble(i);
    },

    /**
     * Every step of a drive, one after the other, a little faster each time. With
     * `over` nothing is left to tap: it waits for the toys to reach the chest.
     * `beat`: how the boxes stand once the whole chain has ended.
     */
    async chain(steps, over = false, beat) {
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
      // A wake resolves with nothing; a slip that was called off gives false.
      if ((await Promise.all(later)).includes(false)) return false;
      if (beat !== undefined) boxes.change(beat, calm);
      if (over) await cast.hurry();
      return true;
    },
  };
}
