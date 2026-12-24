/**
 * @file The parts every toy shares: eyes, the wind-up key, the nightcap, the
 * party hat of a wish, the cushion and the letter z. Each is drawn as instances of one geometry.
 */

import { ConeGeometry } from 'three';
import { blob, box, cyl, merge, paint, ring, slab, soft } from '../engine/geo.js';
import { CREAM, GOLD, INK, PINK, SECOND } from './palette.js';

/** Radius an eye is built at; each toy scales it. */
export const EYE = 0.07;

/** One open eye looking towards +z. The white rim keeps it readable at phone size. */
export function eyeOpen(detail) {
  const s = EYE;
  const parts = [
    blob({ c: [0, 0, 0.008], r: [s * 1.3, s * 1.42, 0.034], seg: detail.small }, '#ffffff'),
    blob({ c: [0, -0.006, 0.033], r: [s * 0.84, s, 0.026], seg: detail.small }, INK),
  ];
  if (detail.level > 0) {
    parts.push(blob({ c: [0.022, s * 0.42, 0.059], r: [0.02, 0.022, 0.008], seg: detail.tiny }, '#ffffff'));
  }
  return merge(parts);
}

/** A closed lid: a pale disc with the lower half of a ring on it. */
export function eyeShut(detail) {
  const s = EYE;
  return merge([
    blob({ c: [0, 0, 0], r: [s * 1.3, s * 1.3, 0.024], seg: detail.small }, CREAM),
    ring({ c: [0, 0.018, 0.026], radius: s * 0.9, tube: 0.019, rot: [0, 0, Math.PI], seg: [3, detail.ring[1] - 3], arc: Math.PI }, INK),
  ]);
}

/** A brass butterfly on a stem, lying flat so it reads from above. */
export function key(detail, longer = 0) {
  const gold = { dark: '#c9820a', light: '#ffd65c' };
  const flat = [Math.PI / 2, 0, 0];
  const top = 0.18 + longer;
  return merge([
    cyl({ c: [0, 0.075 + longer / 2, 0], r: 0.036, len: 0.2 + longer, sides: detail.sides }, gold),
    ...[-1, 1].map((s) => ring({ c: [s * 0.108, top, 0], radius: 0.072, tube: 0.038, rot: flat, seg: detail.ring }, gold)),
    blob({ c: [0, top, 0], r: [0.055, 0.05, 0.055], seg: detail.small }, gold),
  ]);
}

/** A floppy nightcap; the cone takes the instance colour, the trim stays cream. */
export function nightcap(detail) {
  const cone = new ConeGeometry(0.19, 0.42, detail.sides - (detail.level ? 2 : 0), detail.level + 1, true);
  cone.deleteAttribute('uv');
  cone.translate(0, 0.21, 0);
  const at = cone.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const k = Math.max(0, at.getY(i)) / 0.42;
    at.setX(i, at.getX(i) + 0.3 * k * k);
    at.setY(i, at.getY(i) - 0.16 * k * k * k);
  }
  cone.computeVertexNormals();
  return merge([
    paint(cone, { dark: '#c4c4c4', light: '#ffffff' }, 1),
    ring({ c: [0, 0.02, 0], radius: 0.18, tube: 0.048, rot: [Math.PI / 2, 0, 0], seg: detail.level ? [3, detail.ring[1]] : [3, 5] }, CREAM),
    blob({ c: [0.31, 0.25, 0], r: [0.08, 0.08, 0.08], seg: detail.tiny }, CREAM),
  ]);
}

/**
 * The hat of the toy that Pip wishes home first: straight and striped, with a
 * pompom on its point, where the nightcap flops over.
 */
export function partyHat(detail) {
  const band = (y, radius) => ring({ c: [0, y, 0], radius, tube: 0.034, rot: [Math.PI / 2, 0, 0], seg: detail.level ? [4, detail.ring[1]] : [3, 6] }, soft(GOLD));
  return merge([
    cyl({ c: [0, 0.17, 0], r: 0.17, top: 0.015, len: 0.34, sides: detail.sides }, soft(PINK)),
    band(0.025, 0.165),
    band(0.165, 0.092),
    blob({ c: [0, 0.37, 0], r: [0.07, 0.07, 0.07], seg: detail.tiny }, soft('#2ec4b6')),
  ]);
}

/** The faces of a box, in the order of its index: six numbers each. */
const [EAST, WEST, TOP, SOUTH, NORTH] = [0, 1, 2, 4, 5];

/** Keep only these faces of a box: the rest lies on the mat or out of sight. */
function faces(geometry, ...keep) {
  geometry.setIndex(keep.flatMap((face) => [...geometry.index.array.slice(face * 6, face * 6 + 6)]));
  return geometry;
}

/**
 * Lies under a sleeper, flat on the mat: a dark rim around a paler middle, so
 * that it stands out on pale mats too. Below High the middle is one flat face,
 * and Battery saver, which draws no ink line, has flat faces only.
 */
export function cushion(detail) {
  const rim = { c: [0, 0.012, 0], size: [0.96, 0.09, 0.96] };
  const middle = { c: [0, 0.03, 0], size: [0.78, 0.07, 0.78] };
  if (detail.level > 1) {
    const round = { ...detail, box: 1 };
    return merge([box({ ...rim, radius: 0.044, detail: round }, soft('#8f7fd6')), box({ ...middle, radius: 0.034, detail: round }, soft('#b8a9ee'))]);
  }
  const edge = slab(rim, soft('#8f7fd6'));
  return merge([detail.level ? edge : faces(edge, TOP), faces(slab(middle, soft('#b8a9ee')), TOP)]);
}

/**
 * A second border around the cushion of a sleeper that wears two caps: the
 * number can be read from the shape. Its cushion is drawn smaller inside it.
 */
export function frame(detail) {
  const [at, wide, long] = [0.44, 0.11, 0.99];
  const bars = [
    [0, -at, long, wide, NORTH], [0, at, long, wide, SOUTH],
    [-at, 0, wide, long - 2 * wide, WEST], [at, 0, wide, long - 2 * wide, EAST],
  ];
  return merge(bars.map(([x, z, w, d, outer]) => {
    const bar = slab({ c: [x, 0.02, z], size: [w, 0.08, d] }, soft(SECOND));
    if (detail.level > 1) return bar;
    return detail.level ? faces(bar, TOP, outer) : faces(bar, TOP);
  }));
}

/** The letter z, one unit wide, facing +z. Dark, so it stands out on the pale mat. */
export function letterZ() {
  const night = '#3d3a8c';
  return merge([
    slab({ c: [0, 0.37, 0], size: [0.86, 0.25, 0.16] }, night),
    slab({ c: [0, -0.37, 0], size: [0.86, 0.25, 0.16] }, night),
    slab({ c: [0, 0, 0], size: [0.25, 0.9, 0.15], rot: [0, 0, -0.74] }, night),
  ]);
}
