/**
 * @file The way from the mat to the chest. A toy that has left the mat drives
 * along the mat's thick edge, round the corner if need be, to the side of the
 * chest, and hops in. Nothing waits for it: the next toy can be tapped meanwhile.
 * Toys on the same side keep their distance, so none drives through another.
 * The frog hops along the edge, and every toy hops over a notch of a shaped mat.
 */

import { jumps, lengthOf } from '../../core/toys.js';
import { arc } from './timeline.js';

/** How far outside the tiles a toy drives, on the edge of the mat. */
export const RIM = 0.17;
/** A toy is this small on the edge, so it passes beside the toys on the mat. */
export const ON_RIM = 0.58;
/** A long one a little smaller still, or its ends would leave a narrow screen. */
export const LONG_ON_RIM = 0.5;
/** Tiles a second on the edge, */
const SPEED = 11;
/** faster where the way would take longer than this, */
const LONGEST = 0.8;
/** and faster still when the level is over and all wait for the last one. */
const HURRY = 0.35;
const HOP = 0.3;
/** A toy whose road ends at a hole in the mat jumps to the edge in this time. */
const LEAP = 0.3;
/** It hops into the chest from this far beside the chest's middle. */
const BESIDE = 0.55;
/** How fast it turns a corner, in radians a second. */
const TURNING = 18;
const SPINNING = 36;
/** Tiles between two puffs of dust on the edge. */
const PUFF_EVERY = 1.2;
/** A frog's hop along the edge is this long and this high, */
const FROG_LEAP = 0.9;
const FROG_HIGH = 0.28;
/** and a hop over a missing tile this high. */
const GAP_HIGH = 0.3;

const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const towards = (from, to, k) => ({ x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k });
/** The short way round from one heading to another. */
const difference = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * The corners of the way from `from`, where a toy left the mat, to where it hops
 * into the chest. `leap` is the point on the edge it jumps to first, when its
 * road ended at a hole inside the mat.
 *
 * @param {{ cols: number, rows: number }} mat
 * @param {{ x: number, z: number }} from
 * @param {number} chest x of the chest's middle
 * @param {number|null} [beside] its z when it stands beside the mat, null below it
 * @returns {{ leap: { x: number, z: number } | null, corners: { x: number, z: number }[], side: -1 | 1 }}
 *
 * @internal
 */
export function rimWay({ cols, rows }, from, chest, beside = null) {
  const x = cols / 2 + RIM;
  const z = rows / 2 + RIM;
  const near = (a, b) => Math.abs(a - b) < 0.05;
  let start = from;
  let leap = null;
  if (!near(Math.abs(from.x), x) && !near(Math.abs(from.z), z)) {
    const edges = [{ x: from.x, z }, { x, z: from.z }, { x: -x, z: from.z }, { x: from.x, z: -z }];
    leap = edges.reduce((best, edge) => (distance(from, edge) < distance(from, best) ? edge : best));
    start = leap;
  }
  if (beside !== null) return { leap, ...wayAside({ x, z }, start, chest < 0 ? -1 : 1, beside) };
  const hopAt = (side) => ({ x: chest + side * BESIDE, z });
  const bottom = (side) => (side * (start.x - chest) > BESIDE ? [hopAt(side)] : []);

  if (near(start.z, z)) {
    const side = start.x < chest ? -1 : 1;
    return { leap, corners: bottom(side), side };
  }
  if (near(Math.abs(start.x), x)) {
    const side = /** @type {-1 | 1} */ (Math.sign(start.x));
    return { leap, corners: [{ x: start.x, z }, hopAt(side)], side };
  }
  // Along the far edge, then down the side that makes the shorter way.
  const length = (side) => Math.abs(side * x - start.x) + Math.abs(side * x - hopAt(side).x);
  const side = length(-1) < length(1) ? -1 : 1;
  return { leap, corners: [{ x: side * x, z: -z }, { x: side * x, z }, hopAt(side)], side };
}

/**
 * The way to a chest beside the mat: along the edge to the chest's side, and on
 * that side to beside its end, from where the toy hops in.
 *
 * @param {{ x: number, z: number }} edge how far out the toys drive
 * @param {{ x: number, z: number }} start a point on the edge
 * @param {-1 | 1} side the chest's
 * @param {number} at z of the chest
 */
function wayAside(edge, start, side, at) {
  const near = (a, b) => Math.abs(a - b) < 0.05;
  const corners = [];
  if (near(start.x, -side * edge.x) && !near(Math.abs(start.z), edge.z)) {
    // From the far side: round by the end that makes the shorter way.
    const round = start.z + at < 0 ? -edge.z : edge.z;
    corners.push({ x: start.x, z: round }, { x: side * edge.x, z: round });
  } else if (!near(start.x, side * edge.x)) {
    corners.push({ x: side * edge.x, z: start.z });
  }
  corners.push({ x: side * edge.x, z: at });
  // A corner it already stands on would give it no heading.
  return { corners: corners.filter((corner, n) => distance(n ? corners[n - 1] : start, corner) > 0.05), side };
}

/**
 * The heading of a toy that left the mat at `from`, part of the way (`k`, 0 to 1)
 * from `turn` to the way it drives on along the edge. It takes the corner while
 * it still drives off the mat. A toy that hops from where it is does not turn.
 */
export function cornering(mat, from, chest, turn, k, beside = null) {
  const { leap, corners } = rimWay(mat, from, chest, beside);
  if (leap || !corners.length) return turn;
  const next = corners[0];
  return turn + difference(turn, Math.atan2(next.x - from.x, next.z - from.z)) * k;
}

/**
 * How high a toy on the edge is at `at` to clear a notch of the mat: 0 where a
 * tile lies beside it, an arc over each missing one.
 *
 * @param {{ cols: number, rows: number, holes?: number[][] }} mat
 *
 * @internal
 */
export function overGap({ cols, rows, holes = [] }, { x, z }) {
  if (!holes.length) return 0;
  const onSide = Math.abs(x) > cols / 2;
  const onEnd = Math.abs(z) > rows / 2;
  if (onSide === onEnd) return 0;
  const along = onSide ? z + rows / 2 : x + cols / 2;
  const across = onSide ? (x > 0 ? cols - 1 : 0) : (z > 0 ? rows - 1 : 0);
  const n = Math.floor(along);
  const tile = onSide ? [across, n] : [n, across];
  return holes.some(([c, r]) => c === tile[0] && r === tile[1]) ? arc(along - n) * GAP_HIGH : 0;
}

/**
 * The toys that are on their way to the chest.
 *
 * @param {Object} deps
 * @param {() => any[]} deps.toys the toys of the batch
 * @param {(i: number) => { x: number, y: number, z: number, turn: number }} deps.spot where toy `i` lies in the chest
 * @param {number} deps.boxed the size of a toy in the chest
 */
export function createTrips({ toys, spot, boxed }) {
  /** In the order they left the mat. */
  let trips = [];
  let level = null;
  let waiting = [];

  const lengthLeft = (trip) => trip.corners.reduce((sum, corner, n) => sum + distance(n ? trip.corners[n - 1] : trip.at, corner), 0);

  /** Room that two toys need between their middles. */
  const gap = (a, b) => (a.length + b.length) / 2 + 0.08;

  function end(trip) {
    Object.assign(toys()[trip.toy], spot(trip.toy), { scale: boxed, squash: 0, roll: 0, caps: 0 });
    trips = trips.filter((other) => other !== trip);
    trip.arrived();
  }

  function settle() {
    if (trips.length) return;
    const done = waiting;
    waiting = [];
    for (const resolve of done) resolve();
  }

  /** Drive `tiles` further along the corners. */
  function advance(trip, tiles) {
    let left = tiles;
    while (trip.corners.length) {
      const next = trip.corners[0];
      const reach = distance(trip.at, next);
      if (reach > 1e-6) trip.heading = Math.atan2(next.x - trip.at.x, next.z - trip.at.z);
      if (reach > left) {
        trip.at = towards(trip.at, next, left / reach);
        return;
      }
      left -= reach;
      trip.at = next;
      trip.corners.shift();
    }
  }

  function drive(trip, tiles, dt, dust) {
    const toy = toys()[trip.toy];
    advance(trip, tiles);
    const turn = difference(toy.turn, trip.heading);
    toy.turn += Math.sign(turn) * Math.min(Math.abs(turn), TURNING * dt);
    trip.gone += tiles;
    const bob = trip.frog ? Math.abs(Math.sin((trip.gone * Math.PI) / FROG_LEAP)) * FROG_HIGH : Math.abs(Math.sin(trip.gone * 8)) * 0.03;
    Object.assign(toy, { x: trip.at.x, z: trip.at.z, y: Math.max(bob, overGap(level, trip.at)), squash: 0, scale: trip.scale });
    toy.keyTurn += dt * SPINNING;
    if (tiles && trip.gone - trip.puffed > PUFF_EVERY) {
      trip.puffed = trip.gone;
      const heel = trip.length * 0.55;
      dust({ x: toy.x - Math.sin(toy.turn) * heel, z: toy.z - Math.cos(toy.turn) * heel }, toy.turn);
    }
  }

  /** The leap to the edge, or the hop into the chest. */
  function fly(trip, dt) {
    const toy = toys()[trip.toy];
    const { from, to, seconds, height, scale } = trip.flight;
    trip.flight.time += dt;
    const k = Math.min(1, trip.flight.time / seconds);
    Object.assign(toy, towards(from, to, k), {
      y: from.y + (to.y - from.y) * k + arc(k) * height,
      scale: from.scale + (scale - from.scale) * k,
      turn: from.turn + difference(from.turn, to.turn ?? from.turn) * k,
      squash: -arc(k) * 0.14,
    });
    if (k < 1) return;
    const { hop } = trip.flight;
    trip.flight = null;
    toy.squash = 0;
    if (hop) end(trip);
  }

  const flight = (toy, to, more) => ({ from: { x: toy.x, y: toy.y, z: toy.z, turn: toy.turn, scale: toy.scale }, to, time: 0, ...more });

  return {
    get size() { return trips.length; },
    has: (i) => trips.some((trip) => trip.toy === i),
    /** @param {{ cols: number, rows: number, toys: { kind: string }[] }} next */
    load(next) {
      level = next;
      trips = [];
      settle();
    },
    /**
     * Toy `i` has just left the mat.
     * @param {{ x: number, z: number, beside?: number }} chest where it drops in
     * @param {() => void} arrived when it lies in the chest
     */
    start(i, chest, arrived) {
      const toy = toys()[i];
      const way = rimWay(level, toy, chest.x, chest.beside ? chest.z : null);
      const long = lengthOf(level.toys[i].kind) > 1;
      const scale = long ? LONG_ON_RIM : ON_RIM;
      const from = way.leap ?? { x: toy.x, z: toy.z };
      const trip = {
        // `length`: how much of the edge it takes up.
        toy: i, scale, length: (long ? 1.9 : 0.8) * scale, arrived, side: way.side, corners: way.corners,
        at: from, heading: toy.turn, gone: 0, puffed: 0, speed: SPEED, flight: null, frog: jumps(level.toys[i].kind),
      };
      trip.speed = Math.max(SPEED, lengthLeft(trip) / LONGEST);
      if (way.leap) trip.flight = flight(toy, { ...way.leap, y: 0 }, { seconds: LEAP, height: 0.9, scale });
      else toy.scale = scale;
      trips.push(trip);
    },
    /** Every toy that is on its way now gets there soon. @returns {Promise<void>} when all lie in the chest */
    hurry() {
      for (const trip of trips) trip.speed = Math.max(trip.speed, lengthLeft(trip) / HURRY);
      if (!trips.length) return Promise.resolve();
      return new Promise((resolve) => waiting.push(resolve));
    },
    /** Forget the trips of toys for which `keep` says no: Step back has put them on the mat again. */
    keep(keep) {
      trips = trips.filter((trip) => keep(trip.toy));
      settle();
    },
    /** All lie in the chest at once: calm motion was switched on. */
    finish() {
      for (const trip of [...trips]) end(trip);
      settle();
    },
    /** @param {number} dt @param {(at: { x: number, z: number }, heading: number) => void} dust */
    update(dt, dust) {
      if (!trips.length) return;
      // On each side the toy with the shortest way left moves first, and the next one keeps behind it.
      const ahead = {};
      const driving = trips.filter((trip) => !trip.flight && trip.corners.length);
      for (const trip of driving.map((t) => [lengthLeft(t), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => t)) {
        const before = ahead[trip.side];
        const room = before ? lengthLeft(trip) - lengthLeft(before) - gap(trip, before) : Infinity;
        drive(trip, Math.max(0, Math.min(trip.speed * dt, room)), dt, dust);
        ahead[trip.side] = trip;
      }
      for (const trip of [...trips]) {
        const toy = toys()[trip.toy];
        if (trip.flight) fly(trip, dt);
        else if (!trip.corners.length) {
          const to = spot(trip.toy);
          trip.flight = flight(toy, to, { seconds: HOP, height: 0.9, scale: boxed, hop: true });
        }
      }
      settle();
    },
  };
}
