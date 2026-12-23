/**
 * @file The toys on the rug of the start screen, and how they get there without a
 * hitch. The first time, the work is done in steps, one for each picture while
 * Pip is already up: one shape a step, then one program or shape a step is sent
 * to the graphics chip, as `render/scene/prepare.js` does for the first level.
 * The toys show only when all of that is done. From then on they are built at
 * once: the programs are there.
 */

import { CircleGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { firstPicture } from '../scene/prepare.js';
import { KINDS } from '../toys/kinds.js';
import { INK } from '../toys/palette.js';
import { createToyBatch } from '../toys/ToyBatch.js';
import { fitBody, SHELF_TURN } from './fit.js';

/** A finger finds a toy on the start screen in a square of at least this many pixels. */
const FINGER = 48;
/** Pip is on screen for this many steps before the work starts. */
const PIP_FIRST = 3;

/**
 * @param {import('three').Scene} scene
 * @param {import('three').Camera} camera
 */
export function createStartToys(scene, camera) {
  const group = new Group();
  group.visible = false;
  scene.add(group);
  // Kept for as long as the canvas: a new material would mean a new program.
  const shade = {
    geometry: new CircleGeometry(1, 24).rotateX(-Math.PI / 2),
    material: new MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.14, depthWrite: false, toneMapped: false }),
  };
  let batch = null;
  let shapes = [];
  let hits = [];
  /** What `lay` asked for. */
  let job = null;
  /** The steps still to take. */
  let steps = null;
  /** The step that runs beside the page, if one does. */
  let beside = null;
  let wait = PIP_FIRST;
  let warm = false;

  function clear() {
    batch?.dispose();
    batch = null;
    group.clear();
    group.visible = false;
    shapes = [];
    hits = [];
    job = null;
    steps = null;
    beside = null;
  }

  /** Where each toy stands, its shade, and where a finger finds it. */
  function stand({ toys, layout, onFloor }) {
    shapes = batch.toys.map((toy, i) => {
      const { box, face } = layout.toys[i];
      const body = /** @type {Mesh} */ (batch.root.getObjectByName(KINDS[toy.kind] ? toy.kind : 'robot')).geometry;
      body.computeBoundingBox();
      const { scale, feet, across } = fitBody(body, box);
      const [x, y, z] = onFloor(box.x + box.width / 2, feet);
      const rest = { key: toys[i].key, x, y, z, scale, turn: face * SHELF_TURN };
      Object.assign(toy, { x, y, z, scale, turn: rest.turn });

      const disc = new Mesh(shade.geometry, shade.material);
      disc.position.set(x, y - 0.5, z);
      disc.scale.set(across * 0.55, 1, across * 0.4);
      group.add(disc);

      const wide = Math.max(FINGER, box.width);
      const high = Math.max(FINGER, box.height);
      hits.push({
        key: rest.key, feet,
        box: { x: box.x + (box.width - wide) / 2, y: box.y + box.height - high, width: wide, height: high },
      });
      return rest;
    });
    // The nearest is asked first.
    hits.sort((a, b) => b.feet - a.feet);
    batch.update(0);
    group.add(batch.root);
  }

  /** @yields {() => unknown} a step, small enough for one picture */
  function* preparation(asked, renderer) {
    const toys = asked.toys.slice(0, asked.layout.toys.length);
    batch = createToyBatch({ preset: 'balanced', capacity: toys.length });
    // One more toy a step, so that each step builds one shape.
    for (let count = 1; count <= toys.length; count++) {
      yield () => {
        batch.setToys(toys.slice(0, count).map(({ kind, color, finish }) => ({ kind, color, finish })));
        batch.update(0);
      };
    }
    yield () => stand({ ...asked, toys });
    // Pip and his rug are on screen already, and one shade stands for all three.
    yield* firstPicture(
      /** @type {any} */ ({ renderer, scene, camera }),
      (mesh) => mesh === group.children[0] || batch.root.getObjectById(mesh.id) !== undefined,
    );
  }

  function finish() {
    steps = null;
    warm = true;
    group.visible = true;
  }

  return {
    get batch() { return batch; },
    /** Empty until the toys show. */
    get shapes() { return group.visible ? shapes : []; },
    /**
     * These toys, in these places. Without the first time behind it they come
     * later, by `step`.
     *
     * @param {{ toys: import('../../contracts.js').FrontToy[], layout: ReturnType<typeof import('./startLayout.js').startLayout>,
     *           onFloor: (x: number, y: number) => number[] }} asked
     */
    lay(asked) {
      clear();
      if (!asked.toys.length) return;
      job = asked;
      if (!warm) return;
      for (const step of preparation(job, null)) step();
      finish();
    },
    /**
     * One step of the first time, if there is one to take.
     * @param {import('three').WebGLRenderer} [renderer]
     * @returns {boolean} whether the picture has to be drawn again
     */
    step(renderer) {
      if (!job || group.visible || beside) return false;
      if (wait > 0) {
        wait -= 1;
        if (wait > 0) return false;
      }
      steps ??= preparation(job, renderer);
      // Seen by the step that draws one of them alone, not by the picture after it.
      group.visible = true;
      const { value, done } = steps.next();
      const result = done ? null : value();
      group.visible = false;
      if (done) finish();
      else if (result instanceof Promise) {
        const waiting = result.catch(() => {}).then(() => {
          if (beside === waiting) beside = null;
        });
        beside = waiting;
      }
      return true;
    },
    /** The toy at this point of the canvas. */
    pick: (x, y) => (group.visible
      ? hits.find(({ box }) => x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height)?.key ?? null
      : null),
    clear,
    dispose() {
      clear();
      shade.geometry.dispose();
      shade.material.dispose();
    },
  };
}
