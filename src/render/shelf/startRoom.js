/**
 * @file The room behind Pip on the start screen: its own scene, seen by an eye
 * with perspective, so that planks run together, while Pip and his toys keep
 * the camera they have. Both look down equally far and meet at his feet.
 *
 * A room is built in steps, one a picture, so that nothing on screen hitches.
 * While another one is being built, the one before it stays. What stands still
 * is drawn once (backdrop.js); what moves in it is drawn over that picture.
 */

import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { addLights } from '../engine/lights.js';
import { floorTwin } from '../engine/materials.js';
import { createWall } from '../land/walls.js';
import { freeAround } from '../rooms/around.js';
import { FLOOR } from '../rooms/anchors.js';
import { roomFor } from '../rooms/index.js';
import { firstPicture } from '../scene/prepare.js';
import { TILT } from './fit.js';
import { CORNER, CORNER_FROM, FAR, LIES, SMALL, clearIn } from './roomView.js';
import { createWindowLight } from './window-light.js';

/** A room fades in over the flat colours of the page in this many seconds. */
const FADE_S = 0.2;
const LIGHT_NAMES = /** @type {const} */ (['day', 'evening', 'morning']);

export function createStartRoom() {
  const scene = new Scene();
  const moving = new Scene();
  addLights(scene);
  const eye = new PerspectiveCamera(30, 1, 1, 60);
  eye.position.set(0, FLOOR + Math.sin(TILT) * FAR, Math.cos(TILT) * FAR);
  eye.lookAt(0, FLOOR, 0);

  /** What the page asked for, and how the canvas lies. */
  let asked = null;
  let lie = { tall: true, corner: false };
  /** The room on screen, and the one being built. */
  let shown = null;
  let job = null;
  let beside = null;
  let calm = false;
  let fade = 1;
  /** Seconds that the things in the room have moved. */
  let time = 0;
  let builds = 0;
  /** An old tablet or Battery saver: no light through the window, only the shades. */
  let plain = false;

  const keyOf = () => asked && `${asked.number}:${asked.visit}:${asked.evening}:${lie.tall}:${lie.corner}:${plain}`;

  function free(room) {
    if (!room) return;
    scene.remove(room.group, room.wall.still);
    moving.remove(room.wall.moving);
    freeAround(room.group);
    room.wall.dispose();
    room.light?.dispose();
  }

  function put(room) {
    free(shown);
    shown = room;
    scene.add(room.group, room.wall.still);
    moving.add(room.wall.moving);
    if (room.light) {
      scene.add(room.light.still);
      moving.add(room.light.air);
      room.light.update(time, calm);
    }
    room.wall.move(calm ? 0 : time);
  }

  /** @yields {() => unknown} a step, small enough for one picture */
  function* preparation(key, { number, visit, evening }, how) {
    const place = LIES[how.tall ? 'tall' : 'wide'];
    const stage = {
      tall: how.tall,
      chest: place.chest,
      corner: how.corner ? [...CORNER] : null,
      clear: clearIn(how.tall ? 'tall' : 'wide'),
    };
    // The evening after a tidied room is the light that the room has on its second visit.
    const which = evening ? 2 : visit;
    const steps = roomFor(number, which).around('balanced', stage);
    let group = null;
    for (;;) {
      let next;
      yield () => { next = steps.next(); };
      if (next.done) {
        group = next.value;
        break;
      }
    }
    // This canvas has a renderer of its own, so a floor shader of its own.
    const ground = group.getObjectByName('ground');
    if (ground) ground.material = floorTwin(ground.material);
    let wall = null;
    let light = null;
    const hour = LIGHT_NAMES[Math.min(which, 3) - 1];
    yield () => {
      wall = createWall(number, { light: hour, tall: how.tall });
    };
    if (wall.window && !how.plain) {
      yield () => { light = createWindowLight(wall.window, hour, how.tall); };
    }
    return { key, group, wall, light };
  }

  /**
   * The room that was built, made ready for the graphics chip: programs and shapes, one a step.
   * @yields {() => unknown}
   */
  function* sending(room, renderer) {
    const stage = new Scene();
    addLights(stage);
    stage.add(room.group, room.wall.still, room.wall.moving);
    if (room.light) stage.add(room.light.still, room.light.air);
    yield* firstPicture(/** @type {any} */ ({ renderer, scene: stage, camera: eye }));
  }

  /** @yields {() => unknown} */
  function* all(key, what, how, renderer) {
    const room = yield* preparation(key, what, how);
    yield* sending(room, renderer);
    return room;
  }

  function drop() {
    job = null;
    beside = null;
  }

  return {
    scene,
    moving,
    eye,
    /**
     * The canvas, and where Pip is on it: the eye meets his camera at his feet.
     * @param {number} width
     * @param {number} height
     * @param {{ middle: number, feet: number, unit: number, tall: boolean }} at
     */
    aim(width, height, { middle, feet, unit, tall }) {
      eye.fov = (Math.atan(height / 2 / (FAR * unit * SMALL)) * 360) / Math.PI;
      eye.aspect = width / height;
      eye.setViewOffset(width, height, width / 2 - middle, height / 2 - feet, width, height);
      lie = { tall, corner: !tall && (height - feet) / unit >= CORNER_FROM };
    },
    /** @param {import('../../contracts.js').StartRoom | null} next */
    want(next) {
      asked = next;
      if (asked) return;
      drop();
      free(shown);
      shown = null;
    },
    /** True while there is a step to take. */
    get building() { return asked !== null && shown?.key !== keyOf(); },
    /**
     * One step towards the room that is asked for.
     * @param {import('three').WebGLRenderer} [renderer] none in a test: then nothing is sent to it
     * @returns {boolean} whether the picture changed
     */
    step(renderer) {
      if (!this.building) {
        drop();
        return false;
      }
      if (beside) return false;
      if (job?.key !== keyOf()) {
        job = { key: keyOf(), steps: all(keyOf(), asked, { ...lie, plain }, renderer) };
      }
      const { value, done } = job.steps.next();
      if (done) {
        fade = shown || calm ? 1 : 0;
        put(value);
        builds += 1;
        job = null;
        return true;
      }
      const result = value();
      if (result instanceof Promise) {
        const waiting = result.catch(() => {}).then(() => {
          if (beside === waiting) beside = null;
        });
        beside = waiting;
      }
      return false;
    },
    /** What is drawn first, behind everything. Null until there is a room. */
    get behind() {
      return shown && {
        scene, moving: shown.wall.moving.children.length || shown.light ? moving : null, camera: eye,
        key: `${shown.key}#${builds}`, fade,
      };
    },
    /** Where each thing of the wall is, for the tests. */
    get wall() { return shown?.wall ?? null; },
    /** The things that stand on the floor, for the tests. */
    get group() { return shown?.group ?? null; },
    /** @param {boolean} next no light through the window: the room is made anew */
    setPlain(next) { plain = next; },
    setCalm(next) {
      calm = next;
      if (calm) {
        fade = 1;
        shown?.wall.move(0);
        shown?.light?.update(0, true);
      }
    },
    /**
     * @param {number} dt
     * @returns {boolean} whether the picture changed
     */
    update(dt) {
      if (!shown) return false;
      let changed = false;
      if (fade < 1) {
        fade = Math.min(1, fade + dt / FADE_S);
        changed = true;
      }
      if (!calm && (shown.wall.moving.children.length || shown.light)) {
        time += dt;
        shown.wall.move(time);
        shown.light?.update(time, false);
        changed = true;
      }
      return changed;
    },
    /** A point of the room, in pixels of a canvas of this size: for the tests. */
    onCanvas(x, y, z, width, height) {
      eye.updateMatrixWorld(true);
      const point = new Vector3(x, y, z).project(eye);
      return [((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height];
    },
    dispose() {
      drop();
      asked = null;
      free(shown);
      shown = null;
    },
  };
}
