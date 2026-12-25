/**
 * @file The toys on the mat: how each one stands in a given position, and the
 * small movements it makes while nothing happens.
 */

import { lengthOf } from '../../core/toys.js';
import { createToyBatch } from '../toys/ToyBatch.js';
import { TURN } from '../toys/palette.js';
import { homeOf } from './grid.js';
import { createTrips } from './rim.js';

/** How large a toy is once it lies in the chest. */
export const BOXED = 0.42;
/** @internal At rest, one toy that can go gives a small hop after this long, then the next one after as long. */
export const HOP_AFTER = 4;
const HOP_SECONDS = 0.5;
const HOP_HIGH = 0.1;
/** A toy that drops into the chest is flat for this long, */
const LANDING = 0.12;
/** and this much. */
const FLAT = 0.2;
/** A party hat is in the air for this long. */
const TOSS_SECONDS = 1.1;

/** Where toy `i` lies in the chest: two loose rows, so the heap grows as the child plays. */
export function heapSpot(mouth, i, long = false) {
  const column = i % 8;
  const row = Math.floor(i / 8);
  const tumble = (((i * 7) % 9) - 4) * 0.22;
  const across = (column - 3.5) * 0.19;
  return {
    // A long toy lies along the chest, or it would stick out over the edge.
    x: mouth.x + (long ? Math.max(-0.4, Math.min(0.4, across)) : across),
    y: mouth.y - 0.2 + (column % 2) * 0.06 + row * 0.08,
    z: mouth.z + (row ? -0.2 : 0.1) + (column % 3) * 0.04,
    turn: long ? (i % 2 ? 1 : -1) * Math.PI / 2 + tumble * 0.2 : tumble,
  };
}

/** @internal Nightcaps a sleeper still wears in a position; a toy the music box put to sleep has one. */
export const capsOf = (def, stirred, lulled = 0) => (lulled ? 1 : Math.max(0, (def.sleep ?? 0) - (stirred ? 1 : 0)));

/** @param {import('../../contracts.js').QualityPreset} preset */
export function createCast(preset) {
  const batch = createToyBatch({ preset, contact: true });
  let level = null;
  let mouth = null;
  let gone = 0;
  /** Toys an animation is moving: they make no movements of their own. */
  const acting = new Set();
  /** Toys on their way to the chest: they cannot be tapped any more. */
  const leaving = new Set();
  let free = new Set();
  let time = 0;
  /** The toy that hops at rest (-1: none), the one before it, and how long nothing has happened. */
  let hopper = -1;
  let hopped = -1;
  let waited = 0;
  /** A finger or Pip's question has lit the mat: nothing hops then. */
  let held = false;
  /** Toys that have just dropped into the chest, and for how long. */
  const landing = new Map();
  /** How many toys lie in the chest: those that are gone and have arrived. */
  let inChest = 0;
  /** The toys that have left the mat and drive along its edge to the chest. */
  const trips = createTrips({
    toys: () => batch.toys,
    spot: (i) => heapSpot(mouth, i, lengthOf(level.toys[i].kind) > 1),
    boxed: BOXED,
  });
  /** The toy that wears the party hat (-1: none), and the one whose hat is in the air. */
  let crowned = -1;
  let tossing = -1;
  let tossed = 0;

  /** Put the hopping toy down, and count anew. A toy that an act moves is left to the act. */
  function settle() {
    if (hopper >= 0 && !acting.has(hopper)) Object.assign(batch.toys[hopper], { y: 0, squash: 0 });
    hopper = -1;
    waited = 0;
  }

  /** One free toy at a time gives two little bounces, each in its turn, never a sleeper. */
  function hopAtRest(dt) {
    waited += dt;
    if (hopper < 0) {
      if (waited < HOP_AFTER) return;
      const ready = [...free].filter((i) => !((gone >> i) & 1) && !batch.toys[i].zzz).sort((a, b) => a - b);
      if (!ready.length) return;
      hopper = ready.find((i) => i > hopped) ?? ready[0];
      hopped = hopper;
      waited = 0;
      return;
    }
    const k = waited / HOP_SECONDS;
    if (k >= 1) {
      settle();
      return;
    }
    const up = Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k / 2);
    Object.assign(batch.toys[hopper], { y: up * HOP_HIGH, squash: -up * 0.07 });
  }

  function flatten(dt) {
    for (const [i, before] of landing) {
      const since = before + dt;
      batch.toys[i].squash = since < LANDING ? Math.sin((since / LANDING) * Math.PI) * FLAT : 0;
      if (since < LANDING) landing.set(i, since);
      else landing.delete(i);
    }
  }

  /** The hat goes up, and is gone when it comes to the end. */
  function fly(dt) {
    if (tossing < 0) return;
    tossed += dt;
    const k = tossed / TOSS_SECONDS;
    const toy = batch.toys[tossing];
    toy.toss = k < 1 ? Math.max(0.001, k) : 0;
    toy.hat = false;
    if (k >= 1) tossing = -1;
  }

  /** Put toy `i` where `position` says it is, at rest. */
  function rest(i, position) {
    const toy = batch.toys[i];
    const def = level.toys[i];
    const home = homeOf(level, i);
    const boxed = Boolean((position.gone >> i) & 1);
    const lulled = ((position.lulled ?? 0) >> i) & 1;
    const sleeper = (Boolean(def.sleep) || Boolean(lulled)) && !boxed;
    Object.assign(toy, {
      x: home.x, y: 0, z: home.z, turn: TURN[def.dir], roll: 0, squash: 0, scale: 1, visible: true,
      eyesOpen: !sleeper, zzz: sleeper,
      caps: boxed ? 0 : capsOf(def, (position.stirred >> i) & 1, lulled), loose: 0,
      hat: i === crowned, toss: 0,
      cushion: sleeper ? { x: home.x, z: home.z, turn: TURN[def.dir] } : null,
      ...(boxed ? { ...heapSpot(mouth, i, lengthOf(def.kind) > 1), scale: BOXED } : {}),
    });
  }

  return {
    root: batch.root,
    get toys() { return batch.toys; },
    acting,
    leaving,
    /** @param {{ x: number, y: number, z: number }} chest where toys drop in */
    load(next, chest) {
      level = next;
      mouth = chest;
      batch.setToys(level.toys);
      hopper = -1;
      hopped = -1;
      landing.clear();
      inChest = 0;
      trips.load(level);
      crowned = -1;
      tossing = -1;
    },
    /** The chest stands elsewhere now: what drives there arrives at once, and what lies in it moves along. */
    move(chest) {
      const before = mouth;
      mouth = chest;
      for (const toy of batch.toys) {
        if (toy.scale !== BOXED) continue;
        Object.assign(toy, { x: toy.x + chest.x - before.x, z: toy.z + chest.z - before.z });
      }
      trips.finish();
    },
    /** Snap every toy to `position`. @param {number[]} canGo the toys that can drive */
    show(position, canGo) {
      acting.clear();
      leaving.clear();
      free = new Set(canGo);
      gone = position.gone;
      hopper = -1;
      waited = 0;
      held = false;
      // A toy that Step back takes out of the chest has not landed.
      for (const i of landing.keys()) if (!((gone >> i) & 1)) landing.delete(i);
      trips.keep((i) => (gone >> i) & 1);
      inChest = batch.toys.filter((_, i) => (gone >> i) & 1).length - trips.size;
      // A toy on its way to the chest drives on.
      batch.toys.forEach((_, i) => {
        if (!trips.has(i)) rest(i, position);
      });
      // A hat that Step back brings back is on a head again.
      if (tossing >= 0 && !((gone >> tossing) & 1)) tossing = -1;
      fly(0);
    },
    /** Indices of the toys that stand on the mat and can be tapped. */
    standing: () => batch.toys.map((_, i) => i).filter((i) => !((gone >> i) & 1) && !leaving.has(i)),
    settle,
    /** The music box reaches toy `i`: it gets its cushion, and its key stops turning. */
    dozeOff(i) {
      const def = level.toys[i];
      const home = homeOf(level, i);
      free.delete(i);
      batch.toys[i].cushion = { x: home.x, z: home.z, turn: TURN[def.dir] };
    },
    /** How many toys had left the mat in the position last shown. */
    get gone() { return batch.toys.filter((_, i) => (gone >> i) & 1).length; },
    /** Toy `i` has just dropped into the chest. @returns {number} how many lay there before it */
    land(i, flat = true) {
      if (flat) landing.set(i, 0);
      return inChest++;
    },
    /**
     * Toy `i` has left the mat: it drives along the edge and hops in.
     * @param {() => void} arrived when it lies in the chest
     */
    depart: (i, arrived) => trips.start(i, mouth, arrived),
    /** Those on their way hurry. @returns {Promise<void>} when they all lie in the chest */
    hurry: () => trips.hurry(),
    /** The party hat goes on toy `i`, or with -1 comes off. */
    crown(i) {
      if (crowned >= 0 && batch.toys[crowned]) batch.toys[crowned].hat = false;
      crowned = i;
      if (batch.toys[i]) batch.toys[i].hat = true;
    },
    /** Throw a party hat up from toy `i`. */
    toss(i) {
      if (!batch.toys[i]) return;
      tossing = i;
      tossed = 0;
      fly(0);
    },
    /** No hop while the mat is lit. @param {boolean} next */
    hold(next) {
      held = next;
      if (held) settle();
    },
    /** A toy hops, lands or drives to the chest, or a hat flies: every frame is drawn meanwhile. */
    get moving() { return hopper >= 0 || landing.size > 0 || trips.size > 0 || tossing >= 0; },
    /**
     * Sleepers breathe, the keys of free toys turn, and after a while one hops.
     * Toys on the edge drive on.
     * @param {number} dt @param {boolean} calm
     * @param {(at: { x: number, z: number }, heading: number) => void} [dust]
     */
    update(dt, calm, dust = () => {}) {
      time += dt;
      batch.toys.forEach((toy, i) => {
        if (acting.has(i) || (gone >> i) & 1) return;
        toy.squash = toy.zzz && !calm ? Math.sin(time * 2 + i) * 0.03 : 0;
        if (!calm && free.has(i)) toy.keyTurn += dt * 2.2;
      });
      if (calm) {
        landing.clear();
        trips.finish();
      } else trips.update(dt, dust);
      // At rest only: not while a toy drives, bumps or shakes.
      if (calm || held || acting.size || leaving.size) settle();
      else hopAtRest(dt);
      flatten(dt);
      fly(dt);
      // Without a time the letters z stand still.
      batch.update(calm ? 0 : time);
    },
    setPreset: (next) => batch.setPreset(next),
    dispose: () => batch.dispose(),
  };
}
