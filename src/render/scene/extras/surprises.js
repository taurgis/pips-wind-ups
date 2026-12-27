/**
 * @file Small surprises in the empty room (docs/fun-plan.md, F5b): while the
 * card of a tidied room is up, three things of the room answer a tap with a
 * move and a sound. It is no reward: nothing is counted or kept.
 *
 * During a level they are part of the furniture and cost nothing. At the end of
 * a room each becomes a mesh of its own, and its corners in the furniture sink
 * out of sight under the floor until the next level.
 *
 * The board listens for the finger itself, and only here: there is no toy left
 * to tap, and `pick` stays about toys.
 */

import { BufferAttribute, BufferGeometry, Group, Mesh, Raycaster, Vector2, Vector3 } from 'three';
import { sceneInk, sceneryMaterial } from '../../engine/materials.js';
import { FLOOR } from '../../rooms/anchors.js';
import { pickThing } from '../picking.js';
import { arc, ease } from '../timeline.js';

/** How long a move takes, in seconds. A tap during it is not heard again. */
const LASTS = 0.7;
/** How far below its place a corner of the furniture waits, well under the floor. */
const SUNK = 20;
/** Room above a thing for its hop, and beside it for the edge of the screen, for the camera. */
const HEADROOM = 0.3;
const MARGIN = 0.2;

/** What each move does to a thing that stands, at `t` from 0 to 1. */
const MOVES = {
  hop: (at, t) => {
    at.position.y += arc(t) * 0.35;
    at.scale.y = 1 + arc(t) * 0.08;
  },
  wobble: (at, t) => {
    at.rotation.z = Math.sin(t * Math.PI * 4) * 0.34 * (1 - t / 2);
    at.position.y += arc(t) * 0.15;
  },
  spin: (at, t) => {
    at.rotation.y = ease(t) * Math.PI * 2;
    at.position.y += arc(t) * 0.15;
  },
  swell: (at, t) => { at.scale.setScalar(1 + arc(t) * 0.22); },
  shake: (at, t) => {
    at.rotation.y = Math.sin(t * Math.PI * 6) * 0.4 * (1 - t / 2);
    at.position.y += arc(t) * 0.15;
    at.scale.y = 1 + arc(t) * 0.15;
  },
  fly: (at, t) => {
    at.position.x += Math.sin(t * Math.PI * 2) * 0.25;
    at.position.y += arc(t) * 0.6;
    at.rotation.y = Math.sin(t * Math.PI * 2) * 0.5;
  },
};

/** The corners of `ranges` as a shape of their own, moved so that (x, z) is its middle. */
function cut(source, ranges, x, z) {
  const total = ranges.reduce((sum, [, count]) => sum + count, 0);
  const shape = new BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const { itemSize } = attribute;
    const array = new attribute.array.constructor(total * itemSize);
    let to = 0;
    for (const [first, count] of ranges) {
      array.set(attribute.array.subarray(first * itemSize, (first + count) * itemSize), to);
      to += count * itemSize;
    }
    shape.setAttribute(name, new BufferAttribute(array, itemSize, attribute.normalized));
  }
  const moved = new Int32Array(source.attributes.position.count).fill(-1);
  let next = 0;
  for (const [first, count] of ranges) {
    for (let i = first; i < first + count; i++) moved[i] = next++;
  }
  // A triangle never reaches from one shape into another, so its first corner tells.
  const index = [];
  const all = source.index.array;
  for (let i = 0; i < all.length; i += 3) {
    if (moved[all[i]] >= 0) index.push(moved[all[i]], moved[all[i + 1]], moved[all[i + 2]]);
  }
  shape.setIndex(index);
  return shape.translate(-x, 0, -z);
}

/** Move the corners of `ranges` up or down. */
function lift(geometry, ranges, by) {
  const { position } = geometry.attributes;
  for (const [first, count] of ranges) {
    for (let i = first; i < first + count; i++) position.setY(i, position.getY(i) + by);
  }
  position.needsUpdate = true;
}

/**
 * @param {Object} deps
 * @param {import('../../../contracts.js').Engine} deps.engine its canvas and camera
 * @param {import('three').Object3D} deps.root where the things stand
 * @param {{ readonly built: any }} deps.rooms the room that is shown (`scene/scenery.js`)
 * @param {{ clear(): void }} deps.bedtime the toy that sleeps through it
 * @param {() => boolean} deps.calm the sound stays, the movement is left out
 * @param {(seconds: number) => void} deps.stir
 */
export function createSurprises({ engine, root: board, rooms, bedtime, calm, stir }) {
  const root = new Group();
  root.name = 'surprises';
  board.add(root);
  const ray = new Raycaster();
  const pointer = new Vector2();

  /** The room's end has begun: the camera keeps the things in view. */
  let dark = false;
  /** `{ mesh, things }` while they can be tapped. */
  let awake = null;

  const furniture = () => rooms.built?.getObjectByName('props');
  const listed = () => furniture()?.userData.things ?? [];

  function poke(i) {
    const thing = awake?.things[i];
    if (!thing || thing.time !== null) return;
    awake.cue?.(thing.sound);
    if (calm()) return;
    thing.time = 0;
    stir(LASTS);
  }

  /** @returns {number} the thing at that point of the window, -1 none or while they cannot be tapped */
  function at(x, y) {
    if (!awake) return -1;
    const box = engine.canvas.getBoundingClientRect();
    pointer.set(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2);
    ray.setFromCamera(pointer, engine.camera);
    return pickThing(ray.ray, awake.things.map((thing) => thing.box));
  }

  function down(event) {
    if (event.button <= 0 && awake) poke(at(event.clientX, event.clientY));
  }

  /** The thing as it stands in the room. */
  function rest(thing) {
    thing.pivot.position.copy(thing.home);
    thing.pivot.rotation.set(0, 0, 0);
    thing.pivot.scale.setScalar(1);
  }

  /** Put the things back into the furniture. */
  function still() {
    if (!awake) return;
    engine.canvas.removeEventListener?.('pointerdown', down);
    const { mesh, things } = awake;
    for (const thing of things) {
      lift(mesh.geometry, thing.ranges, SUNK);
      root.remove(thing.pivot);
      thing.geometry.dispose();
    }
    awake = null;
  }

  /** It is day again: the sleeping toy goes, and the things of the room lie still. */
  function end() {
    bedtime.clear();
    dark = false;
    still();
  }

  return {
    end,
    at,
    dispose() {
      end();
      board.remove(root);
    },
    /**
     * It is evening, before the things wake: `frame` counts them from now on. The
     * board is asked where the bed will be before `goodNight` is.
     */
    fall() {
      dark = true;
    },
    get dark() { return dark; },
    /**
     * Put the things back while the room is built anew.
     * @returns {(() => void) | null} takes them out again, null when none were out
     */
    sleep() {
      if (!awake) return null;
      const { cue } = awake;
      still();
      return () => this.wake(cue);
    },
    /** The points that the camera keeps in view as well, at the end of a room. */
    frame() {
      if (!dark) return [];
      return listed().flatMap(({ box: { min, max } }) => [
        [min.x - MARGIN, FLOOR, max.z], [max.x + MARGIN, FLOOR, max.z],
        [min.x - MARGIN, max.y + HEADROOM, min.z], [max.x + MARGIN, max.y + HEADROOM, min.z],
      ]);
    },
    /** @returns {import('three').Vector3 | null} the middle of thing `i` */
    middle(i) {
      return listed()[i]?.box.getCenter(new Vector3()) ?? null;
    },
    /**
     * @param {(sound: import('../../../contracts.js').SurpriseSound) => void} [cue]
     */
    wake(cue) {
      // Not `end`: the toy is about to hop to its bed.
      still();
      dark = true;
      const mesh = furniture();
      if (!mesh) return;
      const things = listed().map(({ sound, move, ranges, box }) => {
        const middle = box.getCenter(new Vector3());
        const geometry = cut(mesh.geometry, ranges, middle.x, middle.z);
        // It turns and grows about its own foot. The corners keep their height,
        // which the ink line needs to stay above the floor.
        const pivot = new Group();
        const body = new Mesh(geometry, sceneryMaterial);
        body.name = 'surprise';
        body.castShadow = true;
        body.receiveShadow = true;
        body.position.y = -box.min.y;
        const ink = new Mesh(geometry, sceneInk);
        ink.name = 'surprise ink';
        ink.userData.ink = true;
        body.add(ink);
        pivot.add(body);
        pivot.position.set(middle.x, box.min.y, middle.z);
        root.add(pivot);
        lift(mesh.geometry, ranges, -SUNK);
        return { sound, move, ranges, box, geometry, pivot, home: pivot.position.clone(), time: null };
      });
      awake = { mesh, things, cue };
      engine.canvas.addEventListener?.('pointerdown', down);
    },
    poke,
    get busy() { return Boolean(awake?.things.some((thing) => thing.time !== null)); },
    /** @param {number} dt */
    update(dt) {
      for (const thing of awake?.things ?? []) {
        if (thing.time === null) continue;
        thing.time += dt;
        const t = thing.time / LASTS;
        rest(thing);
        if (t >= 1) thing.time = null;
        else MOVES[thing.move](thing.pivot, t);
      }
    },
  };
}
