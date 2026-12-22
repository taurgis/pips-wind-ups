/**
 * @file The kitchen: warm floor tiles, a checked tea towel under the mat and a
 * wooden fruit crate where the toys end up.
 */

import { blob, box, cyl, ring, slab, soft } from '../engine/geo.js';
import { GOLD } from '../toys/palette.js';
import { atChest, byVisit, createRoom, cube, FLOOR, flat, spot, tiles } from './kit.js';
import { surprise } from './surprise.js';

const PINE = soft('#e0a862');
const WALNUT = soft('#a86b3c');
const RED = soft('#e5533d');
const WHITE = soft('#fdfaf3');
const GREEN = soft('#6bbf59');
const ORANGE = soft('#ff9a3c');
const BLUE = soft('#3a86ff');
const STEEL = soft('#9fb3c8');
const SUN = soft(GOLD);

/** A checked cloth: stripes both ways, darker where they cross. */
function towel(cols, rows) {
  const width = cols + 2.3;
  const depth = rows + 3.4;
  const parts = [flat(0, 0.5, width, depth, '#fdf6ee', 1)];
  const step = 0.7;
  const across = Math.floor(width / step);
  const along = Math.floor(depth / step);
  const xs = Array.from({ length: across }, (_, i) => (i - (across - 1) / 2) * step);
  const zs = Array.from({ length: along }, (_, i) => 0.5 + (i - (along - 1) / 2) * step);
  for (const x of xs) parts.push(flat(x, 0.5, step / 2, depth, '#f2a093', 2));
  for (const z of zs) parts.push(flat(0, z, width, step / 2, '#f2a093', 3));
  for (const x of xs) {
    for (const z of zs) {
      // Only where the cloth shows around the mat.
      if (Math.abs(x) < cols / 2 && Math.abs(z) < rows / 2) continue;
      parts.push(flat(x, z, step / 2, step / 2, '#de6150', 4));
    }
  }
  return parts;
}

function ground(cols, rows) {
  const w = cols / 2;
  const h = rows / 2;
  return [
    ...tiles(1.7, '#fff3da', ['#e9b47e', '#f6d9ae']),
    ...towel(cols, rows),
    // Crumbs.
    ...[[w + 1.6, 1.2], [w + 1.85, 1.45], [w + 1.55, 1.6], [-2.4, h + 3.1], [-2.15, h + 2.95]]
      .map(([x, z]) => spot(x, z, 0.06, '#b97a3a', 2, 6)),
  ];
}

/** The fruit crate, around its own origin on the floor: slats with gaps between. */
function crate(d) {
  const slat = (c, size, spec = PINE) => box({ c, size, radius: 0.035, detail: d }, spec);
  return [
    slat([0, 0.04, 0], [1.84, 0.08, 0.94], WALNUT),
    ...[0.18, 0.47].flatMap((y) => [
      slat([0, y, 0.45], [1.86, 0.23, 0.11]),
      slat([0, y, -0.45], [1.86, 0.23, 0.11]),
      slat([-0.9, y, 0], [0.11, 0.23, 0.9]),
      slat([0.9, y, 0], [0.11, 0.23, 0.9]),
    ]),
    ...[[-0.9, 0.45], [0.9, 0.45], [-0.9, -0.45], [0.9, -0.45]].map(
      ([x, z]) => slat([x, 0.32, z], [0.18, 0.64, 0.18], WALNUT),
    ),
    // A paper label with an apple on it.
    slab({ c: [0, 0.325, 0.515], size: [0.7, 0.34, 0.02] }, '#fff3da'),
    blob({ c: [0, 0.31, 0.53], r: [0.11, 0.11, 0.025], seg: d.small }, '#e5533d'),
    blob({ c: [0.05, 0.43, 0.535], r: [0.06, 0.03, 0.015], seg: d.tiny, rot: [0, 0, 0.6] }, '#6bbf59'),
  ];
}

function mug(d, x, z, colour) {
  return [
    cyl({ c: [x, FLOOR + 0.3, z], r: 0.27, len: 0.6, sides: d.sides + 4 }, colour),
    ring({ c: [x + 0.3, FLOOR + 0.32, z], radius: 0.15, tube: 0.052, seg: d.ring }, colour),
    cyl({ c: [x, FLOOR + 0.6, z], r: 0.21, len: 0.02, sides: d.sides + 4 }, '#8a4f2c'),
    ring({ c: [x, FLOOR + 0.6, z], radius: 0.24, tube: 0.035, rot: [Math.PI / 2, 0, 0], seg: d.ring }, WHITE),
  ];
}

/** A bowl with apples and an orange. */
function fruit(d, x, z) {
  const apple = (dx, dz, colour) => [
    blob({ c: [x + dx, FLOOR + 0.46, z + dz], r: [0.23, 0.22, 0.23], seg: d.big }, colour),
    cyl({ c: [x + dx, FLOOR + 0.7, z + dz], r: 0.022, len: 0.1, sides: 5 }, '#7a4a25'),
  ];
  return [
    cyl({ c: [x, FLOOR + 0.2, z], r: 0.36, top: 0.6, len: 0.4, sides: d.sides + 6 }, BLUE),
    ring({ c: [x, FLOOR + 0.4, z], radius: 0.6, tube: 0.05, rot: [Math.PI / 2, 0, 0], seg: d.ring }, WHITE),
    ...apple(-0.2, 0.05, RED), ...apple(0.22, -0.1, ORANGE), ...apple(0.1, 0.24, GREEN),
  ];
}

/** A rolling pin, lying down. */
function pin(d, x, z, turn) {
  const at = (along) => [x + Math.cos(turn) * along, FLOOR + 0.16, z - Math.sin(turn) * along];
  const rot = [0, turn, -Math.PI / 2];
  return [
    cyl({ c: at(0), r: 0.16, len: 1.1, sides: d.sides + 2, rot }, PINE),
    ...[-1, 1].map((s) => cyl({ c: at(s * 0.7), r: 0.065, len: 0.32, sides: d.sides, rot }, RED)),
  ];
}

/** A wooden spoon. */
function spoon(d, x, z, turn) {
  const at = (along, y) => [x + Math.cos(turn) * along, FLOOR + y, z - Math.sin(turn) * along];
  return [
    cyl({ c: at(0, 0.07), r: 0.06, len: 0.95, sides: d.sides, rot: [0, turn, -Math.PI / 2] }, PINE),
    blob({ c: at(0.62, 0.08), r: [0.23, 0.08, 0.16], seg: d.mid, rot: [0, turn, 0] }, PINE),
    blob({ c: at(0.64, 0.14), r: [0.15, 0.03, 0.1], seg: d.small, rot: [0, turn, 0] }, WALNUT),
  ];
}

/** A small pan with its lid. */
function pan(d, x, z) {
  return [
    cyl({ c: [x, FLOOR + 0.26, z], r: 0.48, len: 0.52, sides: d.sides + 6 }, RED),
    cyl({ c: [x, FLOOR + 0.56, z], r: 0.5, top: 0.38, len: 0.1, sides: d.sides + 6 }, STEEL),
    blob({ c: [x, FLOOR + 0.66, z], r: [0.09, 0.07, 0.09], seg: d.small }, soft('#3f5c70')),
    ...[-1, 1].map((s) => box({ c: [x + s * 0.57, FLOOR + 0.4, z], size: [0.22, 0.09, 0.2], radius: 0.035, detail: d }, soft('#3f5c70'))),
  ];
}

function plates(d, x, z) {
  return [0, 1, 2].flatMap((i) => [
    cyl({ c: [x, FLOOR + 0.06 + i * 0.11, z], r: 0.38, top: 0.52, len: 0.09, sides: d.sides + 6 }, WHITE),
    ring({ c: [x, FLOOR + 0.11 + i * 0.11, z], radius: 0.49, tube: 0.025, rot: [Math.PI / 2, 0, 0], seg: d.ring }, BLUE),
  ]);
}

/** A jar of jam under a checked lid. */
function jar(d, x, z, colour) {
  return [
    cyl({ c: [x, FLOOR + 0.3, z], r: 0.25, len: 0.6, sides: d.sides + 2 }, colour),
    cyl({ c: [x, FLOOR + 0.66, z], r: 0.28, top: 0.22, len: 0.12, sides: d.sides + 2 }, WHITE),
    cyl({ c: [x, FLOOR + 0.3, z], r: 0.258, len: 0.24, sides: d.sides + 2 }, '#fff3da'),
  ];
}

function carrot(d, x, z, turn) {
  const at = (along) => [x + Math.cos(turn) * along, FLOOR + 0.13, z - Math.sin(turn) * along];
  const rot = [0, turn, -Math.PI / 2];
  return [
    cyl({ c: at(0), r: 0.13, top: 0.025, len: 0.85, sides: d.sides, rot }, ORANGE),
    ...[-0.5, 0, 0.5].map((a) => blob({
      c: [at(-0.56)[0] + Math.sin(a) * 0.05, FLOOR + 0.13, at(-0.56)[2] + a * 0.12], r: [0.17, 0.045, 0.06], seg: d.tiny, rot: [0, turn + a, 0],
    }, GREEN)),
  ];
}

/** The front of a low cupboard along the far side. */
function cupboard(d, z) {
  const door = soft('#7cc0b0');
  return [
    box({ c: [0, -0.02, z - 0.35], size: [9, 0.56, 0.6], radius: 0.06, detail: d }, door),
    box({ c: [0, 0.31, z - 0.3], size: [9.2, 0.12, 0.8], radius: 0.05, detail: d }, PINE),
    ...[-3.4, -2, -0.6, 0.8, 2.2, 3.6].flatMap((x) => [
      box({ c: [x, -0.04, z - 0.03], size: [1.18, 0.4, 0.06], radius: 0.028, detail: d }, soft('#93d0c1')),
      blob({ c: [x, -0.02, z + 0.02], r: [0.08, 0.08, 0.06], seg: d.small }, SUN),
    ]),
  ];
}

function props(cols, rows, d, visit) {
  const w = cols / 2;
  const h = rows / 2;
  const parts = [
    ...atChest(cols, rows, crate(d)),
    ...byVisit(visit,
      () => mug(d, -w - 1, -h + 0.6, SUN),
      () => jar(d, -w - 0.95, -h + 0.6, soft('#8d5bd1')),
      () => plates(d, -w - 1.05, -h + 0.7)),
    ...spoon(d, -w - 0.75, h - 1.5, 1.75),
    ...byVisit(visit,
      () => pin(d, w + 0.95, -0.4, 1.45),
      () => carrot(d, w + 0.95, -0.4, 1.5),
      () => mug(d, w + 0.95, -0.4, GREEN)),
    ...byVisit(visit,
      () => jar(d, w + 0.9, -h + 0.4, RED),
      () => mug(d, w + 0.9, -h + 0.4, RED),
      () => [cube(d, w + 0.8, -h + 0.3, 0.34, WHITE, 0.4), cube(d, w + 1.1, -h + 0.7, 0.3, ORANGE, -0.3)]),
    // Along the far side: what a tall phone sees above the mat.
    ...surprise('squeak', 'spin', carrot(d, -1.5, -h - 1.15, 0.25)),
    ...surprise('click', 'hop', jar(d, 0.35, -h - 1.2, soft('#8d5bd1'))),
    ...surprise('ding', 'wobble', mug(d, 1.6, -h - 1.2, BLUE)),
  ];
  if (d.level > 0) {
    parts.push(
      ...cupboard(d, -h - 1.9),
      ...fruit(d, -w - 2.3, 0.3),
      ...pan(d, w + 2.35, -1.6),
      ...plates(d, w + 2.3, 1.2),
      ...plates(d, -w - 2.4, -h + 0.1),
      ...carrot(d, -w - 1.9, h - 0.3, 2.6),
      ...carrot(d, -w - 2.2, h + 0.15, 2.9),
      ...mug(d, w + 2, h + 0.9, GREEN),
      ...fruit(d, -w - 1.8, h + 2.2),
      ...spoon(d, 0.2, h + 3.1, 0.3),
      cube(d, w + 1.35, h - 0.3, 0.34, WHITE, 0.4),
      cube(d, w + 1.75, h - 0.05, 0.34, WHITE, -0.3),
    );
  }
  return parts;
}

export default createRoom({
  background: 0xf6d9ae,
  mat: ['#fffaf0', '#fbe7b0'],
  base: '#c2573f',
  ground,
  props,
});
