/**
 * @file The painted light of a room (docs/research/visual-upgrade.md, V3 and
 * V4): a pool of light around the mat, the panes of a window indoors, and soft
 * shade where the mat and the furniture stand.
 *
 * It is worked out when a room is built, never during play. The floor looks it up
 * in one small texture (`floorMaterial` in engine/materials.js); furniture takes
 * the light of its spot into its colours. Toys and Pip take none, so they stand
 * out, most of all in the evening.
 */

import { DataTexture, LinearFilter } from 'three';
import { FLOOR } from './anchors.js';

/** The part of the floor the texture covers; further out it goes on as at its edge. */
export const AREA = Object.freeze({ x: -9, z: -9.5, w: 18, d: 20 });
/** @internal */
export const TEXELS = 128;

/** What is left of the light, per colour, where a spot sees nothing of the sky. */
const SHADE = [0.42, 0.4, 0.62];

/**
 * The light of each time of day, as factors on a colour (1 leaves it as it is):
 * `near` the mat, `far` from it, and what a `window` adds: sun by day, the moon
 * in the evening, a low pink sun in the morning. `pool` is where the light starts and ends its fall, in tiles
 * from the mat.
 */
export const LIGHTS = Object.freeze({
  day: Object.freeze({ near: [1, 1, 1], far: [0.72, 0.76, 0.92], window: [0.62, 0.52, 0.26], pool: [0.5, 6] }),
  evening: Object.freeze({ near: [0.94, 0.77, 0.6], far: [0.2, 0.22, 0.44], window: [0.1, 0.2, 0.42], pool: [0, 3.4] }),
  morning: Object.freeze({ near: [1, 0.93, 0.87], far: [0.86, 0.62, 0.7], window: [0.72, 0.36, 0.3], pool: [0.2, 4.6] }),
});

/**
 * @typedef {Object} Lit
 * @property {number} cols of the mat
 * @property {number} rows of the mat
 * @property {keyof typeof LIGHTS} light the time of day
 * @property {boolean} outdoor no window
 */

const smooth = (from, to, x) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** How far a point lies outside a rectangle with round corners; negative inside. */
function outside(x, z, cx, cz, hx, hz, round) {
  const qx = Math.abs(x - cx) - hx + round;
  const qz = Math.abs(z - cz) - hz + round;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - round;
}

/** Two by three panes, slanting over the floor from the far left. */
function pane(x, z) {
  const u = x + 0.55 * (z + 2) + 3.4;
  const v = z + 3.2;
  if (Math.abs(u) > 2.1 || Math.abs(v) > 3.2) return 0;
  let lit = 0;
  for (const pu of [-0.95, 0.95]) {
    for (const pv of [-1.9, 0, 1.9]) lit = Math.max(lit, 1 - smooth(-0.1, 0.1, outside(u, v, pu, pv, 0.85, 0.85, 0.1)));
  }
  return lit;
}

/**
 * The light that falls on a spot.
 * @param {Lit} room
 * @param {number} x
 * @param {number} z
 * @param {number[]} [out] red, green, blue
 *
 * @internal
 */
export function lightAt({ cols, rows, light, outdoor }, x, z, out = [0, 0, 0]) {
  const { near, far, window, pool } = LIGHTS[light];
  const w = cols / 2 + 0.25;
  const h = rows / 2 + 0.25;
  // The pool reaches over the chest and Pip, below the mat.
  const lit = 1 - smooth(pool[0], pool[1], Math.max(0, outside(x, z, 0, 0.7, w, h + 0.7, 0.8)));
  // On the mat the window stays faint: the tiles are what the child reads.
  const sun = outdoor ? 0 : pane(x, z) * (outside(x, z, 0, 0, w, h, 0.1) < 0.02 ? 0.2 : 1);
  for (let c = 0; c < 3; c++) out[c] = far[c] + (near[c] - far[c]) * lit + window[c] * sun;
  return out;
}

/**
 * Where a shape stands on the floor, as [x, z, half width, half depth], or null
 * for what lies flat or hangs in the air.
 * @param {import('three').BufferGeometry} shape
 */
export function footOf(shape) {
  shape.computeBoundingBox();
  const { min, max } = shape.boundingBox;
  if (min.y > FLOOR + 0.12 || max.y < FLOOR + 0.1) return null;
  return [(min.x + max.x) / 2, (min.z + max.z) / 2, (max.x - min.x) / 2, (max.z - min.z) / 2];
}

/** How open each texel is, 1 = all of the sky: darker close to a foot and to the mat. */
function openness({ cols, rows }, feet) {
  const open = new Float32Array(TEXELS * TEXELS).fill(1);
  const xOf = (i) => AREA.x + ((i + 0.5) / TEXELS) * AREA.w;
  const zOf = (j) => AREA.z + ((j + 0.5) / TEXELS) * AREA.d;
  const column = (x) => Math.min(TEXELS - 1, Math.max(0, Math.round(((x - AREA.x) / AREA.w) * TEXELS - 0.5)));
  const line = (z) => Math.min(TEXELS - 1, Math.max(0, Math.round(((z - AREA.z) / AREA.d) * TEXELS - 0.5)));
  const reach = 0.8;
  for (const [fx, fz, hx, hz] of feet) {
    for (let j = line(fz - hz - reach); j <= line(fz + hz + reach); j++) {
      for (let i = column(fx - hx - reach); i <= column(fx + hx + reach); i++) {
        const away = Math.max(0, outside(xOf(i), zOf(j), fx, fz, hx, hz, Math.min(hx, hz)));
        // The darkest foot counts, so that a thing of many parts casts one shade.
        if (away < reach) open[j * TEXELS + i] = Math.min(open[j * TEXELS + i], 1 - 0.4 * Math.exp(-away * 5));
      }
    }
  }
  for (let j = 0; j < TEXELS; j++) {
    for (let i = 0; i < TEXELS; i++) {
      const away = outside(xOf(i), zOf(j), 0, 0, cols / 2 + 0.25, rows / 2 + 0.25, 0.2);
      if (away > -0.1) open[j * TEXELS + i] *= 1 - 0.42 * Math.exp(-Math.max(0, away) * 3.2);
    }
  }
  return open;
}

/**
 * The texture of a room: the light on each spot, shade included, as red, green
 * and blue (128 leaves a colour as it is). Where the floor sees less of the sky
 * it is darker and a little blue.
 * @param {Lit} room
 * @param {number[][]} feet from `footOf`
 */
export function paintLight(room, feet) {
  const data = new Uint8Array(TEXELS * TEXELS * 4);
  const open = openness(room, feet);
  const rgb = [0, 0, 0];
  for (let j = 0; j < TEXELS; j++) {
    for (let i = 0; i < TEXELS; i++) {
      lightAt(room, AREA.x + ((i + 0.5) / TEXELS) * AREA.w, AREA.z + ((j + 0.5) / TEXELS) * AREA.d, rgb);
      const k = (j * TEXELS + i) * 4;
      const sky = open[j * TEXELS + i];
      for (let c = 0; c < 3; c++) data[k + c] = Math.min(255, Math.round(rgb[c] * (SHADE[c] + (1 - SHADE[c]) * sky) * 128));
      data[k + 3] = 255;
    }
  }
  const texture = new DataTexture(data, TEXELS, TEXELS);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Furniture carries the light of its spot in the colours of its corners.
 * @param {import('three').BufferGeometry} geometry
 * @param {Lit} room
 */
export function lightShapes(geometry, room) {
  const { position, color } = geometry.attributes;
  const rgb = [0, 0, 0];
  for (let i = 0; i < position.count; i++) {
    lightAt(room, position.getX(i), position.getZ(i), rgb);
    color.setXYZ(i, color.getX(i) * rgb[0], color.getY(i) * rgb[1], color.getZ(i) * rgb[2]);
  }
}
