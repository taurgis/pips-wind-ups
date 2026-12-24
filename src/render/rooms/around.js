/**
 * @file A room round Pip on the start screen: its floor without a mat, the chest
 * behind him, and of its things those that stand clear of the toys and the
 * buttons. A thing is what touches: it stays whole or goes whole.
 */

import { Box3, Group, Mesh, Vector3 } from 'three';
import { DETAIL, merge, ROUND } from '../engine/geo.js';
import { plainMaterial, sceneInk } from '../engine/materials.js';
import { anchors, FLOOR } from './anchors.js';
import { footOf, lightShapes, paintLight } from './light.js';

/** The mat that the room is asked to furnish. */
const COLS = 2.6;
const ROWS = 2.2;
/** The wall stands at -3.1: what reaches past it would be cut in two. */
const BACK = -3.05;
/** What lies this flat on the floor cannot be stood on. */
const FLAT = FLOOR + 0.1;

/**
 * @typedef {Object} Stage
 * @property {boolean} tall the toys stand beside Pip
 * @property {number[]} chest `[x, z]`, where the chest stands
 * @property {(low: number[], high: number[]) => boolean} clear heights are above the floor
 * @property {number[] | null} corner `[x, z]` of a free place for one thing that had to go
 */

/**
 * Shapes that touch, gathered into things.
 * @param {import('three').BufferGeometry[]} shapes
 * @returns {{ box: Box3, shapes: import('three').BufferGeometry[] }[]}
 */
function gather(shapes) {
  const things = [];
  for (const shape of shapes) {
    shape.computeBoundingBox();
    let thing = { box: shape.boundingBox.clone(), shapes: [shape] };
    const near = () => thing.box.clone().expandByScalar(0.02);
    for (let i = things.length - 1; i >= 0; i--) {
      if (!near().intersectsBox(things[i].box)) continue;
      thing = { box: thing.box.union(things[i].box), shapes: [...things[i].shapes, ...thing.shapes] };
      things.splice(i, 1);
      i = things.length;
    }
    things.push(thing);
  }
  return things;
}

const low = ({ min }) => [min.x, Math.max(0, min.y - FLOOR), min.z];
const high = ({ max }) => [max.x, Math.max(0, max.y - FLOOR), max.z];

/** Whether it shows nowhere it should not: in front of the wall and clear of toys and buttons. */
const fits = (box, stage) => box.min.z > BACK && (box.max.y < FLAT || stage.clear(low(box), high(box)));

/** What of the room's shapes stands on the start screen, in its new place. */
function chosen(shapes, stage) {
  const { chest } = anchors(COLS, ROWS);
  const isChest = (shape) => {
    shape.computeBoundingBox();
    const { min, max } = shape.boundingBox;
    return Math.abs((min.x + max.x) / 2 - chest.x) < 1.5 && Math.abs((min.z + max.z) / 2 - chest.z) < 0.95;
  };
  const its = shapes.filter(isChest);
  for (const shape of its) shape.translate(stage.chest[0] - chest.x, 0, stage.chest[1] - chest.z);
  const stands = [...its];
  let corner = stage.corner;
  for (const thing of gather(shapes.filter((shape) => !its.includes(shape)))) {
    if (fits(thing.box, stage)) {
      stands.push(...thing.shapes);
      continue;
    }
    if (!corner) continue;
    const { min, max } = thing.box;
    const move = /** @type {[number, number, number]} */ ([corner[0] - (min.x + max.x) / 2, 0, corner[1] - (min.z + max.z) / 2]);
    const moved = thing.box.clone().translate(new Vector3(...move));
    if (max.x - min.x > 1.2 || !stage.clear(low(moved), high(moved))) continue;
    for (const shape of thing.shapes) shape.translate(move[0], 0, move[2]);
    stands.push(...thing.shapes);
    corner = null;
  }
  return stands;
}

/**
 * The room round Pip, built in steps that are each small enough for one picture.
 *
 * @param {Object} room
 * @param {(cols: number, rows: number, stage: Stage) => any[]} room.ground
 * @param {(cols: number, rows: number, d: any) => any[]} room.props
 * @param {(parts: any[], texture: any) => Mesh} room.floorOf
 * @param {keyof typeof import('./light.js').LIGHTS} room.light
 * @param {boolean} room.outdoor
 * @param {'high'|'balanced'|'saver'} preset
 * @param {Stage} stage
 * @returns {Generator<undefined, Group>}
 */
export function* around({ ground, props, floorOf, light, outdoor }, preset, stage) {
  const d = { high: ROUND, balanced: DETAIL.balanced, saver: { ...DETAIL.saver, box: 1 } }[preset];
  const stands = chosen(props(COLS, ROWS, d), stage);
  yield;
  // Pip's own shade is that of a very small mat.
  const lit = { cols: 0.7, rows: 0.1, light, outdoor };
  const floor = floorOf(ground(COLS, ROWS, stage), paintLight(lit, stands.map(footOf).filter(Boolean)));
  floor.receiveShadow = false;
  yield;
  const standing = new Mesh(merge(stands), plainMaterial);
  standing.name = 'props';
  standing.userData.box = new Box3().setFromBufferAttribute(/** @type {any} */ (standing.geometry.attributes.position));
  lightShapes(standing.geometry, lit);
  const ink = new Mesh(standing.geometry, sceneInk);
  ink.name = 'props ink';
  const group = new Group();
  group.add(floor, standing, ink);
  return group;
}

/** Give back what a built room holds. */
export function freeAround(group) {
  for (const mesh of /** @type {Mesh[]} */ (group.children)) {
    mesh.userData.free?.();
    mesh.geometry.dispose();
  }
}
