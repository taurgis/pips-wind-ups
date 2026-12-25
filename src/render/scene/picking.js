/** @file Which toy a finger means, and which one an arrow key moves to. */

import { Box3, Plane, Vector3 } from 'three';
import { DIRS } from '../../core/rules.js';
import { halfOf } from './grid.js';

/** A tap this far from a toy, in tiles, still counts when nothing is under the finger. */
const REACH = 0.6;
/** Where a tile is smaller than a finger, a finger that lands this far from a toy still means it, in CSS pixels. */
const FINGER_PX = 44;
/** Further outside the mat than this, in tiles, that wider reach does not count. */
const RIM = 0.5;
const BODY = 0.6;

const box = new Box3();
const hit = new Vector3();
const ground = new Plane(new Vector3(0, 1, 0), 0);
const here = new Vector3();
const beside = new Vector3();

/**
 * The reach of a finger that lands, in tiles: more than `REACH` where the screen is small.
 * @param {import('three').Camera} camera
 * @param {number} width of the screen, in CSS pixels
 */
export function fingerReach(camera, width) {
  here.set(0, 0, 0).project(camera);
  beside.set(1, 0, 0).project(camera);
  return Math.max(REACH, FINGER_PX / ((Math.abs(beside.x - here.x) / 2) * width));
}

/**
 * The toy under the finger; if there is none, the nearest one close by.
 * @param {{ intersectBox: Function, intersectPlane: Function, origin: any }} ray
 * @param {import('../../contracts.js').Level} level
 * @param {{ x: number, z: number }[]} toys where each toy is now
 * @param {number[]} standing the toys that can be tapped
 * @param {number} [reach] how far beside a toy still counts, on and around the mat (`fingerReach`)
 */
export function pickToy(ray, level, toys, standing, reach = REACH) {
  let best = -1;
  let nearest = Infinity;
  for (const i of standing) {
    const [dx, dz] = DIRS[level.toys[i].dir];
    const half = halfOf(level, i);
    const wide = dx ? half + 0.4 : 0.38;
    const deep = dz ? half + 0.4 : 0.38;
    box.min.set(toys[i].x - wide, 0, toys[i].z - deep);
    box.max.set(toys[i].x + wide, BODY, toys[i].z + deep);
    if (!ray.intersectBox(box, hit)) continue;
    const distance = hit.distanceTo(ray.origin);
    if (distance < nearest) {
      best = i;
      nearest = distance;
    }
  }
  if (best >= 0 || !ray.intersectPlane(ground, hit)) return best;

  const onMat = Math.abs(hit.x) <= level.cols / 2 + RIM && Math.abs(hit.z) <= level.rows / 2 + RIM;
  nearest = onMat ? reach : REACH;
  for (const i of standing) {
    const [dx, dz] = DIRS[level.toys[i].dir];
    const half = halfOf(level, i);
    // The closest point of the line from the rear to the front of the toy.
    const along = Math.max(-half, Math.min(half, (hit.x - toys[i].x) * dx + (hit.z - toys[i].z) * dz));
    const distance = Math.hypot(hit.x - toys[i].x - dx * along, hit.z - toys[i].z - dz * along);
    if (distance <= nearest) {
      best = i;
      nearest = distance;
    }
  }
  return best;
}

/** A finger this far beside a thing of a room, in tiles, still means it. */
const NEAR = 0.3;

/**
 * The thing of a room under the finger (`extras/surprises.js`), or -1.
 * @param {{ intersectBox: Function, distanceToPoint: Function }} ray
 * @param {import('three').Box3[]} boxes where each thing stands
 */
export function pickThing(ray, boxes) {
  let best = -1;
  let nearest = Infinity;
  boxes.forEach((thing, i) => {
    if (!ray.intersectBox(box.copy(thing).expandByScalar(NEAR), hit)) return;
    // Of two under one finger, the one whose middle the finger is closest to.
    const distance = ray.distanceToPoint(thing.getCenter(hit));
    if (distance < nearest) {
      best = i;
      nearest = distance;
    }
  });
  return best;
}

/**
 * The toy an arrow key goes to from `from`: the closest one that way, or `from`
 * when there is none. Without a current toy, the one nearest to the child.
 * @param {{ x: number, z: number }[]} toys
 * @param {number[]} standing
 * @param {number} from
 * @param {number[]} way [x, z]
 */
export function neighbour(toys, standing, from, [dx, dz]) {
  if (!standing.includes(from)) {
    const start = toys[from] ?? { x: 0, z: 4 };
    const near = (i) => Math.hypot(toys[i].x - start.x, toys[i].z - start.z);
    return standing.reduce((best, i) => (best < 0 || near(i) < near(best) ? i : best), -1);
  }
  let best = from;
  let score = Infinity;
  for (const i of standing) {
    const x = toys[i].x - toys[from].x;
    const z = toys[i].z - toys[from].z;
    const along = x * dx + z * dz;
    if (i === from || along < 0.2) continue;
    const value = along + 2 * Math.abs(x * dz - z * dx);
    if (value < score) {
      best = i;
      score = value;
    }
  }
  return best;
}
