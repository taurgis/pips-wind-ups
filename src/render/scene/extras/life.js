/**
 * @file What lives round the mat of the garden and the pond (pips-engine's
 * `world/life/`): at most two animals in a level, and they take turns from level
 * to level. All of it stays off the mat, rests in calm motion and hides in
 * "Extra clear".
 */

import { Group, Vector3 } from 'three';
import { birds } from 'pips-engine/world/life/birds.js';
import { buds } from 'pips-engine/world/life/buds.js';
import { butterflies } from 'pips-engine/world/life/butterflies.js';
import { dragonflies } from 'pips-engine/world/life/dragonflies.js';
import { fish } from 'pips-engine/world/life/fish.js';
import { glints } from 'pips-engine/world/life/glints.js';
import { leaves } from 'pips-engine/world/life/leaves.js';
import { reeds } from 'pips-engine/world/life/reeds.js';
import { snail } from 'pips-engine/world/life/snails.js';
import { FLOOR } from '../../rooms/anchors.js';

/** The camera looks down this steeply (scene/fit.js). */
const DOWN = (57 * Math.PI) / 180;
const [C, S] = [Math.cos(DOWN), Math.sin(DOWN)];
/** Drawings that face the camera hang this far above the floor, clear of it. */
const HANG = 4;
/** How near a finger must come to a bud, in CSS pixels. */
const REACH = 36;

/** A spot on the floor, `lift` above it, as a drawing that faces the camera has it. */
const at = (x, z, lift = 0) => /** @type {[number, number]} */ ([x, (lift - HANG) * C - z * S]);
/** The same on the water, where a drawing lies flat. */
const flat = (x, z) => /** @type {[number, number]} */ ([x, -z]);

/** Buds that know where they stand, for a finger. */
const budsAt = (spots) => Object.assign(buds({ spots, size: 2 }), { spots });

function garden(w, h, n) {
  const back = -h - 1.3;
  // A flight goes straight from spot to spot: all the spots of one animal are on one side of the mat.
  const animals = [
    () => [
      butterflies({ spots: [at(-w - 1.5, -h + 0.3, 0.5), at(-w - 2.2, 0.1, 0.4), at(-w - 1.4, 1.3, 0.6), at(-w - 2.5, -h + 1, 0.5)], kinds: [0], size: 1.2, seed: n }),
      butterflies({ spots: [at(w + 1.6, -0.2, 0.6), at(w + 2.2, -h, 0.5), at(w + 1.4, -h + 1.2, 0.4), at(w + 2.5, 0.9, 0.5)], kinds: [2], size: 1.2, seed: n + 1 }),
    ],
    () => birds({
      perches: [{ at: at(-w - 1.7, -h + 1.9, 0.05), kind: 'robin', facing: 1 }, { at: at(w + 1.6, h - 2.1, 0.05), kind: 'dunnock', facing: -1 }],
      size: 1.7,
    }),
    () => snail({ at: at(-w - 2.2, h - 0.2, 0.05), size: 1.6, seed: n }),
  ];
  const [a, b] = [[0, 2], [0, 1], [1, 2]][n % 3];
  const plant = n % 2
    ? leaves({ from: at(-w - 2.6, -h + 1.2, 2), to: at(-w - 1.1, -h + 1.2, 2), drop: 1.3, count: 4, size: 1.3, seed: n })
    : budsAt([at(-w - 1.5, h - 1.4, 0.3), at(0.1, back + 0.2, 0.3)]);
  return { facing: [animals[a](), animals[b](), plant].flat(), flat: [] };
}

function pond(w, h, n) {
  // The dragonfly darts straight from spot to spot: it keeps to one side of the mat.
  const side = n % 2 ? -1 : 1;
  const facing = [
    reeds({ clumps: [[...at(-w - 1.4, -h - 0.7), 0.7], [...at(w + 1.5, 0.9), 0.6]] }),
    dragonflies({
      spots: [[1.4, -h + 0.2, 0.6], [2.3, 0.9, 0.7], [1.5, -0.4, 0.8], [2.4, -h + 0.3, 0.6]].map(([out, z, lift]) => at(side * (w + out), z, lift)),
      kinds: [n % 2], size: 0.9, seed: n,
    }),
  ];
  const water = [
    glints({
      spots: [flat(-w - 2.4, -h - 0.2), flat(-w - 1.7, 1.2), flat(w + 1.1, h - 1.8), flat(w + 1.6, -h - 0.4),
        flat(-2.3, -h - 1.1), flat(0.9, -h - 1.9), flat(-w - 2.9, -h + 1.4)],
      long: 0.7, seed: n,
    }),
    n % 2
      ? fish({ from: flat(-w - 4, h - 0.4), to: flat(-w - 0.6, -h - 1.6), count: 6, size: 1.2, opacity: 0.8, seed: n })
      : fish({ from: flat(w + 4, -h - 1.1), to: flat(-w - 3, -h - 1.5), count: 6, size: 1.2, opacity: 0.8, seed: n }),
  ];
  return { facing, flat: water };
}

const PLACES = { garden, pond };

/**
 * @param {{ add(object: any): void }} parent the board
 */
export function createLife(parent) {
  const root = new Group();
  root.name = 'life';
  parent.add(root);
  /** @type {any[]} */
  let things = [];
  let time = 0;
  let calm = false;
  let shown = '';
  const spot = new Vector3();

  function clear() {
    for (const thing of things) {
      thing.object.removeFromParent();
      thing.dispose();
    }
    things = [];
    root.clear();
  }

  function paint() {
    for (const thing of things) thing.update(time, calm);
  }

  return {
    /** What lives round the mat of this level: nothing in a room that has nothing. */
    show(name, level) {
      const key = `${name} ${level.cols} ${level.rows} ${level.id}`;
      if (key === shown) return;
      shown = key;
      clear();
      const make = PLACES[name];
      if (!make) return;
      const made = make(level.cols / 2, level.rows / 2, level.id ?? 0);
      for (const [list, turn, y] of /** @type {const} */ ([[made.facing, -DOWN, FLOOR + HANG], [made.flat, -Math.PI / 2, FLOOR + 0.07]])) {
        const holder = new Group();
        holder.position.y = y;
        holder.rotation.x = turn;
        for (const thing of list) holder.add(thing.object);
        root.add(holder);
        things.push(...list);
      }
      paint();
    },
    /** A finger on a bud opens it. */
    poke(x, y, camera, canvas) {
      const box = canvas.getBoundingClientRect();
      for (const thing of things) {
        if (!thing.tap || !root.visible) continue;
        root.updateMatrixWorld(true);
        for (const [i, [sx, sy]] of thing.spots.entries()) {
          thing.object.parent.localToWorld(spot.set(sx, sy, 0)).project(camera);
          const px = box.left + ((spot.x + 1) / 2) * box.width;
          const py = box.top + ((1 - spot.y) / 2) * box.height;
          if (Math.hypot(px - x, py - y) < REACH) {
            thing.tap(i, time);
            return true;
          }
        }
      }
      return false;
    },
    setCalm(next) {
      calm = next;
      paint();
    },
    setExtraClear(on) { root.visible = !on; },
    update(dt) {
      if (!things.length || !root.visible) return;
      time += dt;
      paint();
    },
    dispose: clear,
  };
}
