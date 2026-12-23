/**
 * @file Shapes built by code: smooth blobs, rounded boxes, rings and tubes with
 * colour per vertex. Adapted from `animal-geo.js` of Pip's Pocket Forts (MIT,
 * same author), with the inside-out tube of pull request 92 fixed.
 *
 * Every shape has the attributes position, normal, color and tint, so any of
 * them can be merged. `tint` is explained in materials.js. `merge` adds
 * `inkNormal`, the way the ink line grows: every shape that gets an ink line
 * has to come out of `merge`, and must not be turned afterwards.
 */

import {
  BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry,
  Euler, Matrix4, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** How finely each quality builds its models. */
export const DETAIL = Object.freeze({
  high: { level: 2, box: 1, big: [14, 10], mid: [9, 6], small: [7, 5], tiny: [6, 3], sides: 12, ring: [5, 12], tube: [10, 7] },
  balanced: { level: 1, box: 1, big: [11, 8], mid: [7, 5], small: [6, 4], tiny: [5, 3], sides: 8, ring: [4, 9], tube: [7, 5] },
  saver: { level: 0, box: 0, big: [8, 6], mid: [6, 4], small: [5, 3], tiny: [4, 3], sides: 6, ring: [3, 6], tube: [4, 4] },
});

/** Rooms on High: round things get more corners; flat boxes would gain nothing. */
export const ROUND = Object.freeze({ level: 2, box: 1, big: [18, 12], mid: [12, 8], small: [8, 5], tiny: [6, 3], sides: 16, ring: [6, 16], tube: [10, 7] });
/**
 * Pip per quality: he is the largest thing a child looks at. Old iPads play on
 * Balanced, where a finer Pip would take the room that new toys need, so there
 * only his head and tail are a step rounder than a toy.
 */
export const PIP_DETAIL = Object.freeze({
  high: { level: 2, box: 1, big: [18, 12], mid: [11, 8], small: [8, 5], tiny: [5, 3], sides: 12, ring: [5, 14], tube: [10, 11] },
  balanced: { ...DETAIL.high, tube: [10, 10] },
  saver: DETAIL.saver,
});

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Smooth 0..1 step between the two edges, in either order. */
export function ramp(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1e-9));
  return t * t * (3 - 2 * t);
}

/** Weld the vertices and give them smooth normals. */
function smooth(geometry) {
  for (const name of Object.keys(geometry.attributes)) {
    if (name !== 'position') geometry.deleteAttribute(name);
  }
  const welded = mergeVertices(geometry, 1e-4);
  welded.computeVertexNormals();
  return welded;
}

const scratch = new Color();

/**
 * Colour a shape. `spec` is a colour, a function (x, y, z, nx, ny, nz, out) or
 * `{ dark, light, gradient?, masks? }`: darker below, lighter on top, then each
 * mask `{ color, w }` blended where `w(x, y, z, nx, ny, nz)` says so.
 */
export function paint(geometry, spec, tint = 0) {
  const at = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const count = at.count;
  const colors = new Float32Array(count * 3);
  let shade;
  if (typeof spec === 'function') {
    shade = spec;
  } else if (typeof spec === 'object' && spec.dark !== undefined) {
    geometry.computeBoundingBox();
    const minY = geometry.boundingBox.min.y;
    const span = Math.max(1e-5, geometry.boundingBox.max.y - minY);
    const dark = new Color(spec.dark);
    const light = new Color(spec.light);
    const gradient = spec.gradient ?? 0.55;
    const masks = (spec.masks ?? []).map((mask) => ({ color: new Color(mask.color), w: mask.w }));
    shade = (x, y, z, nx, ny, nz, out) => {
      out.copy(dark).lerp(light, clamp01(gradient * ((y - minY) / span) + (1 - gradient) * (ny * 0.5 + 0.5)));
      for (const mask of masks) {
        const weight = mask.w(x, y, z, nx, ny, nz);
        if (weight > 0) out.lerp(mask.color, Math.min(1, weight));
      }
    };
  } else {
    const solid = new Color(spec);
    shade = (x, y, z, nx, ny, nz, out) => out.copy(solid);
  }
  for (let i = 0; i < count; i++) {
    shade(at.getX(i), at.getY(i), at.getZ(i), normal.getX(i), normal.getY(i), normal.getZ(i), scratch);
    colors.set([scratch.r, scratch.g, scratch.b], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(count).fill(tint), 1));
  return geometry;
}

/**
 * One flat colour on every vertex, and nothing else: for shapes with a material
 * of their own, which needs no shading and no tint.
 */
export function paintAll(geometry, colour) {
  const { r, g, b } = new Color(colour);
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

/** A colour with its shaded side, for `paint`. */
export function soft(hex) {
  return { dark: new Color(hex).multiplyScalar(0.72), light: new Color(hex).lerp(new Color(1, 1, 1), 0.08) };
}

/** Shades of grey that take the toy's colour where `tint` is above 0. */
export const CLAY = Object.freeze({ dark: new Color(0.7, 0.7, 0.7), light: new Color(1, 1, 1) });

const matrix = new Matrix4();
const euler = new Euler();
function place(geometry, c, rot) {
  if (rot) geometry.applyMatrix4(matrix.makeRotationFromEuler(euler.set(.../** @type {[number, number, number]} */ (rot))));
  if (c) geometry.translate(.../** @type {[number, number, number]} */ (c));
  return geometry;
}

/** Ellipsoid. `shape(v, u)` may bend point v; u is the same point on the unit sphere. */
export function blob({ c, r, seg, shape = null, rot = null }, spec, tint) {
  const geometry = new SphereGeometry(1, seg[0], seg[1]);
  const at = geometry.attributes.position;
  const u = new Vector3();
  const v = new Vector3();
  for (let i = 0; i < at.count; i++) {
    u.fromBufferAttribute(at, i);
    v.set(u.x * r[0], u.y * r[1], u.z * r[2]);
    shape?.(v, u);
    at.setXYZ(i, v.x, v.y, v.z);
  }
  place(geometry, c, rot);
  return paint(smooth(geometry), spec, tint);
}

/**
 * Rounded box. The coarsest quality makes a squared-off ball, at a third of the cost.
 * @param {{ c?: number[], size: number[], radius: number, rot?: number[],
 *           detail: { box: number, [more: string]: any } }} shape
 * @param {any} spec see `paint`
 * @param {number} [tint]
 */
export function box({ c, size: [w, h, d], radius, rot = null, detail }, spec, tint) {
  if (detail.box === 0) {
    const square = (value) => Math.sign(value) * Math.abs(value) ** 0.5;
    const shape = (v, u) => v.set((square(u.x) * w) / 2, (square(u.y) * h) / 2, (square(u.z) * d) / 2);
    return blob({ c, r: [1, 1, 1], seg: [8, 6], shape, rot }, spec, tint);
  }
  const geometry = new RoundedBoxGeometry(w, h, d, detail.box, Math.min(radius, w / 2.05, h / 2.05, d / 2.05));
  place(geometry, c, rot);
  return paint(smooth(geometry), spec, tint);
}

/** Cylinder or cone along an axis, with crisp flat ends. */
export function cyl({ c, r, top = r, len, axis = 'y', sides, rot = null }, spec, tint) {
  const geometry = new CylinderGeometry(top, r, len, sides, 1);
  geometry.deleteAttribute('uv');
  if (axis === 'x') geometry.rotateZ(Math.PI / 2);
  if (axis === 'z') geometry.rotateX(Math.PI / 2);
  place(geometry, c, rot);
  return paint(geometry, spec, tint);
}

/** Ring from a torus; `arc` below a full turn gives a bent sausage. */
export function ring({ c, radius, tube: thickness, rot = null, seg, arc = Math.PI * 2 }, spec, tint) {
  const geometry = new TorusGeometry(radius, thickness, seg[0], seg[1], arc);
  place(geometry, c, rot);
  if (arc < Math.PI * 2) {
    geometry.deleteAttribute('uv');
    return paint(geometry, spec, tint);
  }
  return paint(smooth(geometry), spec, tint);
}

/** Flat box without rounding, for strokes and planks. */
export function slab({ c, size, rot = null }, spec, tint) {
  const geometry = new BoxGeometry(.../** @type {[number, number, number]} */ (size));
  geometry.deleteAttribute('uv');
  place(geometry, c, rot);
  return paint(geometry, spec, tint);
}

/** Swept tube along a smooth path, closed at both ends: tails. */
export function tube({ path, steps, sides, radius, color }, tint = 0) {
  const curve = new CatmullRomCurve3(path.map((p) => new Vector3(...p)));
  const frames = curve.computeFrenetFrames(steps, false);
  const positions = [];
  const colors = [];
  const index = [];
  const p = new Vector3();
  const out = new Color();
  const push = (x, y, z, t, theta) => {
    positions.push(x, y, z);
    color(t, theta, out);
    colors.push(out.r, out.g, out.b);
  };
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    curve.getPoint(t, p);
    const n = frames.normals[i];
    const b = frames.binormals[i];
    for (let j = 0; j < sides; j++) {
      const theta = (j / sides) * Math.PI * 2;
      const r = radius(t);
      const [cos, sin] = [Math.cos(theta) * r, Math.sin(theta) * r];
      push(p.x + n.x * cos + b.x * sin, p.y + n.y * cos + b.y * sin, p.z + n.z * cos + b.z * sin, t, theta);
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j;
      const b = i * sides + ((j + 1) % sides);
      const c = a + sides;
      const d = b + sides;
      index.push(a, b, c, b, d, c); // counter-clockwise seen from outside
    }
  }
  const first = positions.length / 3;
  curve.getPoint(0, p);
  push(p.x, p.y, p.z, 0, 0);
  for (let j = 0; j < sides; j++) index.push(first, (j + 1) % sides, j);
  const tip = positions.length / 3;
  curve.getPoint(1, p);
  push(p.x, p.y, p.z, 1, 0);
  const last = steps * sides;
  for (let j = 0; j < sides; j++) index.push(tip, last + j, last + ((j + 1) % sides));
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(positions.length / 3).fill(tint), 1));
  return geometry;
}

/** z on an ellipsoid at (x, y), to glue eyes onto a head. */
export function surfaceZ({ c, r }, x, y, inset = 0) {
  const k = 1 - ((x - c[0]) / r[0]) ** 2 - ((y - c[1]) / r[1]) ** 2;
  return c[2] + r[2] * Math.sqrt(Math.max(0, k)) - inset;
}

/** Half a millimetre of the mat, so that the sines of one corner land together. */
const GRID = 2000;
/** A very sharp point would grow a long spike; this is the most a line is stretched. */
const MITRE = 1.75;
/** A whole number per place, for shapes within 32 units of their origin. */
const place3 = (x, y, z) => ((Math.round(x * GRID) + 65536) * 131072 + Math.round(y * GRID) + 65536) * 131072
  + Math.round(z * GRID) + 65536;

/**
 * Where faces meet at a hard edge, each has its own normal, and a hull pushed out
 * along those tears open. So all corners in one place get one direction, the
 * average, as long as the line stays as wide on each of those faces.
 */
function addInkNormal(geometry) {
  const at = geometry.attributes.position.array;
  const normal = geometry.attributes.normal.array;
  const places = new Map();
  const found = [];
  for (let i = 0; i < at.length; i += 3) {
    const key = place3(at[i], at[i + 1], at[i + 2]);
    let here = places.get(key);
    if (!here) places.set(key, here = { sum: [0, 0, 0], corners: [] });
    here.sum[0] += normal[i];
    here.sum[1] += normal[i + 1];
    here.sum[2] += normal[i + 2];
    here.corners.push(i);
    found.push(here);
  }
  for (const { sum, corners } of places.values()) {
    const length = Math.hypot(sum[0], sum[1], sum[2]);
    if (length < 1e-3) continue; // Back to back: each keeps its own.
    let along = 1;
    for (const i of corners) {
      along = Math.min(along, (sum[0] * normal[i] + sum[1] * normal[i + 1] + sum[2] * normal[i + 2]) / length);
    }
    const stretch = 1 / (length * Math.max(along, 1 / MITRE));
    sum[0] *= stretch;
    sum[1] *= stretch;
    sum[2] *= stretch;
    corners.done = true;
  }
  const out = new Float32Array(at.length);
  for (let i = 0; i < at.length; i += 3) {
    const { sum, corners } = found[i / 3];
    out.set(corners.done ? sum : normal.subarray(i, i + 3), i);
  }
  geometry.setAttribute('inkNormal', new BufferAttribute(out, 3));
  return geometry;
}

/** Glue shapes into one. */
export function merge(parts) {
  const list = parts.map((g) => (g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()])));
  list.forEach(addInkNormal);
  const merged = mergeGeometries(list, false);
  for (const part of list) part.dispose();
  return merged;
}
