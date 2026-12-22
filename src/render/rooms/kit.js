/**
 * @file How every room is built: the play mat, the two meshes and the places for
 * the chest and Pip.
 *
 * A room hands `createRoom` what lies flat (`ground`: no shadow of its own, no
 * ink), what stands on the floor (`props`) and the colours of its mat. The rest
 * of this file is shapes that several rooms use.
 */

import { Group, Mesh, PlaneGeometry } from 'three';
import { box, cyl, DETAIL, merge, paint, slab, soft } from '../engine/geo.js';
import { plainMaterial, sceneInk } from '../engine/materials.js';
import { anchors, FLOOR } from './anchors.js';

export { FLOOR };
/** Height of a flat layer above the floor: higher numbers lie on top. */
const layer = (n) => FLOOR + 0.004 + n * 0.008;

/** A rectangle lying at height y. Only its top: two triangles. */
function rect(x, y, z, w, d, colour, turn = 0) {
  const geometry = new PlaneGeometry(w, d);
  geometry.deleteAttribute('uv');
  geometry.rotateX(-Math.PI / 2);
  geometry.rotateY(turn);
  geometry.translate(x, y, z);
  return paint(geometry, colour);
}

/** A flat rectangle on the floor, centred on (x, z). */
export const flat = (x, z, w, d, colour, level = 0, turn = 0) => rect(x, layer(level), z, w, d, colour, turn);

/**
 * A plank or strip of floor running away from the camera. A box would have side
 * walls seen edge-on over its whole length, which leave stray lines on what lies
 * in front.
 */
export const plank = (x, width, colour) => rect(x, FLOOR, 0, width, 40, colour);

/** A flat round spot on the floor. */
export const spot = (x, z, radius, colour, level = 0, sides = 10) => cyl({
  c: [x, layer(level) - 0.02, z], r: radius, len: 0.04, sides,
}, colour);

/** A floor of square tiles with grout between them, far enough for any screen. */
export function tiles(size, grout, colours) {
  const parts = [slab({ c: [0, FLOOR - 0.13, 0], size: [32, 0.2, 40] }, grout)];
  const across = Math.ceil(12 / size);
  const along = Math.ceil(15 / size);
  for (let i = -across; i <= across; i++) {
    for (let j = -along; j <= along; j++) {
      const colour = colours[Math.abs(i + j) % colours.length];
      // Only the top counts, so a flat slab is enough.
      parts.push(flat(i * size, j * size, size - 0.05, size - 0.05, colour));
    }
  }
  return parts;
}

/** A floor of long strips running away from the camera: planks or mown grass. */
export function strips(width, gap, under, colours) {
  const parts = [slab({ c: [0, FLOOR - 0.13, 0], size: [32, 0.2, 40] }, under)];
  const count = Math.ceil(14 / width);
  for (let i = -count; i <= count; i++) {
    parts.push(plank(i * width, width - gap, colours[Math.abs(i * 7) % colours.length]));
  }
  return parts;
}

/** The play mat: two shades of pale tiles, like a checkerboard. */
function matTiles(cols, rows, colours) {
  const parts = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c - (cols - 1) / 2;
      const z = r - (rows - 1) / 2;
      parts.push(slab({ c: [x, -0.03, z], size: [0.95, 0.06, 0.95] }, colours[(r + c) % 2]));
    }
  }
  return parts;
}

/** A wooden or plastic block. */
export function cube(d, x, z, size, colour, turn = 0, y = FLOOR) {
  return box({ c: [x, y + size / 2, z], size: [size, size, size], radius: size * 0.16, rot: [0, turn, 0], detail: d }, colour);
}

/** The four sides of an open chest, around its own origin on the floor. */
export function walls(d, colour) {
  return [
    [[0, 0.31, 0.46], [1.9, 0.56, 0.13]],
    [[0, 0.31, -0.46], [1.9, 0.56, 0.13]],
    [[-0.9, 0.31, 0], [0.13, 0.56, 0.96]],
    [[0.9, 0.31, 0], [0.13, 0.56, 0.96]],
  ].map(([c, size]) => box({ c, size, radius: 0.055, detail: d }, colour));
}

/**
 * @param {Object} room
 * @param {number} room.background the colour of the floor, for beyond its edge
 * @param {[string, string]} room.mat the two shades of the play mat
 * @param {string} room.base the thick edge of the play mat
 * @param {(cols: number, rows: number) => any[]} room.ground flat things
 * @param {(cols: number, rows: number, d: any) => any[]} room.props standing things, the chest included
 * @returns {import('../../contracts.js').Room & { anchors: Function }}
 */
export function createRoom({ background, mat, base, ground, props }) {
  return {
    background,

    build(cols, rows, preset) {
      // The room stands still behind the toys, so High needs no finer room.
      // Its big flat boxes stay true boxes even on Battery saver.
      const d = preset === 'saver' ? { ...DETAIL.saver, box: 1 } : DETAIL.balanced;
      const floor = new Mesh(merge([...ground(cols, rows), ...matTiles(cols, rows, mat)]), plainMaterial);
      floor.name = 'ground';
      floor.receiveShadow = true;

      const edge = box({ c: [0, -0.17, 0], size: [cols + 0.5, 0.3, rows + 0.5], radius: 0.14, detail: d }, soft(base));
      const standing = new Mesh(merge([edge, ...props(cols, rows, d)]), plainMaterial);
      standing.name = 'props';
      standing.castShadow = true;
      standing.receiveShadow = true;
      const ink = new Mesh(standing.geometry, sceneInk);
      ink.name = 'props ink';
      ink.userData.ink = true;
      standing.add(ink);

      const group = new Group();
      group.add(floor, standing);
      return group;
    },

    anchors,
  };
}

/** Move a container built around its own origin to the place of the chest. */
export function atChest(cols, rows, parts) {
  const { chest } = anchors(cols, rows);
  return parts.map((geometry) => geometry.translate(chest.x, chest.y, chest.z));
}
