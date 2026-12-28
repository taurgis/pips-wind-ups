/**
 * @file How every room is built: the play mat, the two meshes and the places for
 * the chest and Pip.
 *
 * A room hands `createRoom` what lies flat (`ground`: no shadow of its own, no
 * ink), what stands on the floor (`props`) and the colours of its mat. It gets
 * back the room of a first visit, and in `visits` the room of each visit: other
 * light (light.js) and two or three other things, which the room picks with
 * `byVisit`. A mat with missing tiles gets an edge that follows them
 * (shaped.js). Three of the things answer a tap once the room is tidied
 * (surprise.js). The rest of this file is shapes that several rooms use.
 */

import { Color, Group, Mesh, PlaneGeometry } from 'three';
import { box, cyl, DETAIL, merge, paint, ROUND, slab, soft } from '../engine/geo.js';
import { bareFloorMaterial, floorMaterial, lightFloor, sceneInk, sceneryMaterial } from '../engine/materials.js';
import { anchors, FLOOR } from './anchors.js';
import { around } from './around.js';
import { makeWay } from './aside.js';
import { footOf, LIGHTS, lightShapes, paintLight } from './light.js';
import { mistOf } from './mist.js';
import { enclosed, missing, shapedEdge } from './shaped.js';
import { thingsOf } from './surprise.js';

export { FLOOR };

/** @internal The light of the first, second and third time a child comes into a room. */
export const VISITS = Object.freeze(/** @type {const} */ (['day', 'evening', 'morning']));

/**
 * What stands at one place on this visit: the makers are for the first, second
 * and third visit, and the last one also serves every visit after it.
 * @param {number} visit from 1
 * @param {...() => any[]} makers
 */
/** @type {<T>(visit: number, ...makers: (() => T)[]) => T} */
export const byVisit = (visit, ...makers) => makers[Math.min(visit, makers.length) - 1]();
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

/**
 * The play mat: two shades of pale tiles, like a checkerboard. In a hole of a
 * shaped mat the floor lies in shade, so that it never looks like a tile; a
 * notch at the side just shows the floor.
 */
function matTiles(cols, rows, colours, holes, floor) {
  const parts = [];
  const gone = missing(holes);
  const deep = enclosed(cols, rows, holes);
  const shade = new Color(floor).multiplyScalar(0.55);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c - (cols - 1) / 2;
      const z = r - (rows - 1) / 2;
      // Above every rug and blanket that lies under a mat.
      if (deep.has(`${c},${r}`)) parts.push(rect(x, FLOOR + 0.07, z, 1, 1, shade));
      else if (!gone.has(`${c},${r}`)) parts.push(slab({ c: [x, -0.03, z], size: [0.95, 0.06, 0.95] }, colours[(r + c) % 2]));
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

/** The colour beyond the floor, in the light that falls there. */
const beyond = (colour, light) => new Color(colour).multiply(new Color(...LIGHTS[light].far)).getHex();

/**
 * The floor, with its painted light in a texture that goes when the room goes,
 * or without.
 */
function floorOf(parts, texture) {
  const floor = new Mesh(merge(parts), texture ? floorMaterial : bareFloorMaterial);
  floor.name = 'ground';
  floor.receiveShadow = true;
  if (!texture) return floor;
  floor.userData.light = texture;
  floor.onBeforeRender = () => lightFloor(texture, /** @type {import('three').ShaderMaterial} */ (floor.material));
  floor.userData.free = () => {
    lightFloor(null, /** @type {import('three').ShaderMaterial} */ (floor.material));
    texture.dispose();
  };
  return floor;
}

/**
 * @param {Object} room
 * @param {number} room.background the colour of the floor, for beyond its edge
 * @param {[string, string]} room.mat the two shades of the play mat
 * @param {string} room.base the thick edge of the play mat
 * @param {(cols: number, rows: number, stage?: import('./around.js').Stage) => any[]} room.ground flat things;
 *   `stage` is given when it is the floor round Pip on the start screen
 * @param {(cols: number, rows: number, d: any, visit: number) => any[]} room.props standing things, the chest included
 * @param {boolean} [room.outdoor] no window lights it
 * @param {'garden'|'pond'|null} [room.life] what lives round its mat (scene/extras/life.js)
 * @returns {import('../../contracts.js').Room & { visits: import('../../contracts.js').Room[] }}
 */
export function createRoom({ background, mat, base, ground, props, outdoor = false, life = null }) {
  /** @param {keyof typeof LIGHTS} light @param {number} visit */
  const onVisit = (light, visit) => ({
    // The day leaves the colour as it was: the floor covers every screen.
    background: light === 'day' ? background : beyond(background, light),
    mist: mistOf(light === 'day' ? background : beyond(background, light), light),
    /** What lives round the mat (scene/extras/life.js). */
    life,

    build(cols, rows, preset, holes, beside = /** @type {-1|0|1} */ (0)) {
      // Big flat boxes stay true boxes even on Battery saver.
      const d = { high: ROUND, balanced: DETAIL.balanced, saver: { ...DETAIL.saver, box: 1 } }[preset];
      // Battery saver paints no light by day: the lookup cost more than it has to
      // spare. An evening or a morning is nothing without it.
      const lit = preset === 'saver' && light === 'day' ? null : { cols, rows, light, outdoor };
      let stands = props(cols, rows, d, visit);
      if (beside) stands = makeWay(stands, cols, rows, beside);
      // Where they stand, before the merge takes the parts.
      const feet = stands.map(footOf).filter(Boolean);
      const floor = floorOf([...ground(cols, rows), ...matTiles(cols, rows, mat, holes, background)], lit && paintLight(lit, feet));

      const edge = holes?.length
        ? shapedEdge(cols, rows, holes, d, soft(base))
        : box({ c: [0, -0.17, 0], size: [cols + 0.5, 0.3, rows + 0.5], radius: 0.14, detail: d }, soft(base));
      const parts = [edge, ...stands];
      // Before the merge takes the parts.
      const things = thingsOf(parts);
      const standing = new Mesh(merge(parts), sceneryMaterial);
      standing.userData.things = things;
      if (lit) lightShapes(standing.geometry, lit);
      standing.name = 'props';
      // On Balanced the furniture throws no shadow of its own: its soft shade is painted
      // on the floor, and Pip is rounder, so his triangles come first (docs/architecture.md).
      standing.castShadow = preset !== 'balanced';
      standing.receiveShadow = true;
      const ink = new Mesh(standing.geometry, sceneInk);
      ink.name = 'props ink';
      ink.userData.ink = true;
      standing.add(ink);

      const group = new Group();
      group.add(floor, standing);
      return group;
    },

    /** The room round Pip on the start screen (around.js). */
    around: (preset, stage) => around({
      ground, floorOf, light, outdoor, props: (cols, rows, d) => props(cols, rows, d, visit),
    }, preset, stage),

    anchors,
  });
  // An object per visit: the board keeps a room it has built until it is asked for another.
  const visits = VISITS.map((light, i) => onVisit(light, i + 1));
  return Object.assign(visits[0], { visits });
}

/** Move a container built around its own origin to the place of the chest. */
export function atChest(cols, rows, parts) {
  const { chest } = anchors(cols, rows);
  return parts.map((geometry) => {
    geometry.userData.chest = true;
    return geometry.translate(chest.x, chest.y, chest.z);
  });
}
