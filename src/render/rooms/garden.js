/**
 * @file The garden: mown grass with daisies, a picnic blanket under the mat, a
 * picket fence at the back and a red pull wagon where the toys end up.
 */

import { blob, box, cyl, ring, slab, soft } from '../engine/geo.js';
import { GOLD } from '../toys/palette.js';
import { atChest, byVisit, createRoom, FLOOR, flat, spot, strips } from './kit.js';
import { surprise } from './surprise.js';

const RED = soft('#e8483c');
const WHITE = soft('#fdfaf3');
const LEAF = soft('#4f9e45');
const LEAF_LIGHT = soft('#6fbf54');
const POT = soft('#d97b4a');
const WOOD = soft('#b5793f');
const SUN = soft(GOLD);
const DARK = soft('#3f4a5c');
const PINK = soft('#ff8fb5');
const LILAC = soft('#a98ae8');
const WATER = soft('#5fb8e8');

/** A flat flower in the grass. */
const daisy = (x, z, petals = '#ffffff') => [
  spot(x, z, 0.13, petals, 1, 7),
  spot(x, z, 0.05, GOLD, 2, 6),
];

function blanket(cols, rows) {
  const width = cols + 2.3;
  const depth = rows + 3.4;
  const parts = [
    flat(0, 0.5, width + 0.16, depth + 0.16, '#2f86c4', 1),
    flat(0, 0.5, width - 0.1, depth - 0.1, '#7fc6ea', 2),
  ];
  for (let x = -width / 2 + 0.45; x < width / 2 - 0.3; x += 0.9) parts.push(flat(x, 0.5, 0.28, depth - 0.1, '#cdeafa', 3));
  parts.push(flat(0, 0.5 - depth / 2 + 0.45, width - 0.1, 0.24, '#48a2d8', 4));
  parts.push(flat(0, 0.5 + depth / 2 - 0.45, width - 0.1, 0.24, '#48a2d8', 4));
  return parts;
}

function ground(cols, rows) {
  const w = cols / 2;
  const h = rows / 2;
  const flowers = [
    [-w - 1.9, -h + 1.4], [-w - 1.7, -h + 1.7], [-w - 2.6, 0.9], [w + 1.8, -h + 0.9], [w + 2.9, 0.2], [w + 2.1, 2.1],
    [-w - 1.8, h + 0.4], [-2.6, h + 3], [1.4, h + 3.3], [1.75, h + 3.05], [-0.8, -h - 0.85], [2.4, -h - 0.9],
    [w + 3.6, -h + 2], [-w - 3.6, h - 1], [w + 1.7, h + 2.4], [-w - 3.2, -h - 0.4],
  ];
  return [
    ...strips(1.6, 0, '#7cb84f', ['#98cf62', '#88c355']),
    // The pond, with a lily pad.
    spot(w + 3.2, h - 0.6, 1.1, '#c9b891', 1, 18),
    spot(w + 3.2, h - 0.6, 0.95, '#63b7e2', 2, 18),
    spot(w + 2.85, h - 0.75, 0.24, '#4f9e45', 3),
    spot(w + 3.55, h - 0.25, 0.17, '#4f9e45', 3),
    spot(w + 3.55, h - 0.25, 0.07, '#ff8fb5', 4, 7),
    ...blanket(cols, rows),
    ...flowers.flatMap(([x, z], i) => daisy(x, z, i % 3 === 2 ? '#ffd1e3' : '#ffffff')),
  ];
}

/** The pull wagon, around its own origin on the grass. */
function wagon(d) {
  const wall = (c, size) => box({ c, size, radius: 0.055, detail: d }, RED);
  const wheel = (x, z) => [
    cyl({ c: [x, 0.19, z], r: 0.19, len: 0.13, axis: 'z', sides: d.sides + 4 }, DARK),
    cyl({ c: [x, 0.19, z + Math.sign(z) * 0.075], r: 0.075, len: 0.03, axis: 'z', sides: d.sides }, SUN),
  ];
  return [
    box({ c: [0, 0.2, 0], size: [1.84, 0.12, 0.92], radius: 0.05, detail: d }, soft('#b23329')),
    wall([0, 0.42, 0.43], [1.9, 0.4, 0.12]),
    wall([0, 0.42, -0.43], [1.9, 0.4, 0.12]),
    wall([-0.9, 0.42, 0], [0.12, 0.4, 0.9]),
    wall([0.9, 0.42, 0], [0.12, 0.4, 0.9]),
    ...[0.45, -0.45].map((z) => box({ c: [0, 0.62, z], size: [2.02, 0.08, 0.14], radius: 0.035, detail: d }, WHITE)),
    ...[-0.92, 0.92].map((x) => box({ c: [x, 0.62, 0], size: [0.14, 0.08, 0.8], radius: 0.035, detail: d }, WHITE)),
    ...wheel(-0.64, 0.56), ...wheel(0.64, 0.56), ...wheel(-0.64, -0.56), ...wheel(0.64, -0.56),
    // The handle rests on the grass.
    cyl({ c: [1.24, 0.14, 0], r: 0.035, len: 0.62, sides: 7, rot: [0, 0, 1.2] }, DARK),
    cyl({ c: [1.53, 0.06, 0], r: 0.055, len: 0.34, axis: 'z', sides: 7 }, DARK),
  ];
}

/** A white picket fence along the far side. */
function fence(d, z) {
  const parts = [0.12, 0.46].map((y) => slab({ c: [0, FLOOR + y + 0.1, z - 0.07], size: [13, 0.11, 0.07] }, WHITE));
  const reach = d.level > 0 ? 15 : 8;
  for (let i = -reach; i <= reach; i++) {
    const x = i * 0.43;
    parts.push(slab({ c: [x, FLOOR + 0.39, z], size: [0.2, 0.78, 0.07] }, WHITE));
    parts.push(cyl({ c: [x, FLOOR + 0.85, z], r: 0.125, top: 0, len: 0.16, sides: 4, rot: [0, Math.PI / 4, 0] }, WHITE));
  }
  return parts;
}

/** A round bush, with berries or blossom. */
function bush(d, x, z, size, dot) {
  const lump = (dx, dy, dz, r, spec) => blob({ c: [x + dx * size, FLOOR + dy * size, z + dz * size], r: [r * size, r * size * 0.9, r * size], seg: d.big }, spec);
  return [
    lump(0, 0.42, 0, 0.55, LEAF), lump(-0.45, 0.28, 0.15, 0.36, LEAF_LIGHT), lump(0.44, 0.3, 0.12, 0.4, LEAF_LIGHT),
    ...[[-0.45, 0.6, 0.36], [0.08, 0.89, 0.22], [0.5, 0.62, 0.32]].map(([dx, dy, dz]) => blob({
      c: [x + dx * size, FLOOR + dy * size, z + dz * size], r: [0.08 * size, 0.08 * size, 0.08 * size], seg: d.tiny,
    }, dot)),
  ];
}

/** A pot with one big flower. */
function flowerpot(d, x, z, petals) {
  const petal = (i) => {
    const a = (i / 5) * Math.PI * 2;
    return blob({ c: [x + Math.cos(a) * 0.17, FLOOR + 0.9, z + Math.sin(a) * 0.17], r: [0.13, 0.06, 0.13], seg: d.small }, petals);
  };
  return [
    cyl({ c: [x, FLOOR + 0.22, z], r: 0.22, top: 0.31, len: 0.44, sides: d.sides + 2 }, POT),
    cyl({ c: [x, FLOOR + 0.45, z], r: 0.34, len: 0.08, sides: d.sides + 2 }, POT),
    cyl({ c: [x, FLOOR + 0.66, z], r: 0.035, len: 0.44, sides: 5 }, LEAF),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.13, FLOOR + 0.6, z], r: [0.14, 0.04, 0.08], seg: d.tiny, rot: [0, 0, s * 0.5] }, LEAF_LIGHT)),
    ...[0, 1, 2, 3, 4].map(petal),
    blob({ c: [x, FLOOR + 0.93, z], r: [0.11, 0.09, 0.11], seg: d.small }, SUN),
  ];
}

function mushroom(d, x, z, size) {
  const dome = (v, u) => {
    if (u.y < 0) v.y *= 0.25;
  };
  return [
    cyl({ c: [x, FLOOR + 0.18 * size, z], r: 0.13 * size, top: 0.1 * size, len: 0.36 * size, sides: d.sides }, soft('#f6ecd9')),
    blob({ c: [x, FLOOR + 0.38 * size, z], r: [0.33 * size, 0.24 * size, 0.33 * size], seg: d.big, shape: dome }, RED),
    ...[[-0.14, 0.09], [0.13, 0.12], [0.03, -0.16]].map(([dx, dz]) => blob({
      c: [x + dx * size, FLOOR + 0.57 * size, z + dz * size], r: [0.06 * size, 0.03 * size, 0.06 * size], seg: d.tiny,
    }, '#ffffff')),
  ];
}

function wateringCan(d, x, z) {
  return [
    cyl({ c: [x, FLOOR + 0.32, z], r: 0.36, len: 0.64, sides: d.sides + 4 }, WATER),
    ring({ c: [x, FLOOR + 0.66, z], radius: 0.25, tube: 0.05, seg: d.ring }, WATER),
    cyl({ c: [x + 0.55, FLOOR + 0.5, z], r: 0.09, top: 0.055, len: 0.62, sides: d.sides, rot: [0, 0, -0.95] }, WATER),
    cyl({ c: [x + 0.82, FLOOR + 0.69, z], r: 0.07, top: 0.13, len: 0.12, sides: d.sides, rot: [0, 0, -0.95] }, SUN),
  ];
}

function stone(d, x, z, size) {
  return blob({ c: [x, FLOOR + 0.07 * size, z], r: [0.3 * size, 0.14 * size, 0.24 * size], seg: d.mid }, soft('#c3c2bd'));
}

function butterfly(d, x, z, colour) {
  const wing = (s, back, r) => blob({
    c: [x + s * 0.13, FLOOR + 0.52, z + back], r: [r, 0.02, r * 0.85], seg: d.small, rot: [0, 0, s * 0.45],
  }, colour);
  return [
    wing(-1, -0.06, 0.15), wing(1, -0.06, 0.15), wing(-1, 0.11, 0.1), wing(1, 0.11, 0.1),
    blob({ c: [x, FLOOR + 0.49, z + 0.02], r: [0.035, 0.035, 0.17], seg: d.tiny }, DARK),
  ];
}

function props(cols, rows, d, visit) {
  const w = cols / 2;
  const h = rows / 2;
  const parts = [
    ...atChest(cols, rows, wagon(d)),
    ...byVisit(visit,
      () => [...mushroom(d, -w - 0.95, -h + 0.5, 0.9), ...mushroom(d, -w - 1.25, -h + 0.95, 0.6)],
      () => wateringCan(d, -w - 1.2, -h + 0.7),
      () => bush(d, -w - 1.15, -h + 0.6, 0.6, LILAC)),
    ...byVisit(visit,
      () => flowerpot(d, w + 1, -0.7, PINK),
      () => mushroom(d, w + 0.95, -0.6, 0.9),
      () => [...butterfly(d, w + 0.85, -0.9, PINK), ...butterfly(d, w + 1.15, -0.2, SUN)]),
    stone(d, -w - 0.85, h - 1, 1),
    stone(d, w + 0.8, -h + 0.2, 0.8),
    // Along the far side: what a tall phone sees above the mat.
    ...fence(d, -h - 2.1),
    ...surprise('rustle', 'shake', bush(d, -1.8, -h - 1.3, 0.8, PINK)),
    ...byVisit(visit,
      () => surprise('boing', 'wobble', flowerpot(d, 0.6, -h - 1.2, LILAC)),
      () => surprise('boing', 'swell', mushroom(d, 0.6, -h - 1.2, 1.2)),
      () => surprise('boing', 'wobble', flowerpot(d, 0.6, -h - 1.2, SUN))),
    ...surprise('flutter', 'fly', butterfly(d, 1.8, -h - 1.05, SUN)),
  ];
  if (d.level > 0) {
    parts.push(
      ...bush(d, -w - 2.4, -h - 0.2, 1.15, WHITE),
      ...bush(d, w + 2.3, -h - 0.5, 1, PINK),
      ...bush(d, w + 3.6, -h + 0.8, 0.8, PINK),
      ...wateringCan(d, -w - 2.3, 1.2),
      ...flowerpot(d, -w - 1.9, -0.6, SUN),
      ...flowerpot(d, w + 2.1, 0.6, LILAC),
      ...mushroom(d, w + 1.7, h + 1.6, 0.8),
      ...bush(d, -w - 2.2, h + 1.9, 0.85, SUN),
      ...butterfly(d, -w - 1.5, h - 1.9, LILAC),
      ...butterfly(d, w + 1.6, -h + 2, PINK),
      stone(d, w + 2.05, h - 1.2, 0.9),
      stone(d, w + 4.25, h - 1.1, 1.1),
      stone(d, -1.9, h + 3.1, 1),
      // A tree stump with its rings.
      cyl({ c: [-w - 3.3, FLOOR + 0.2, -0.3], r: 0.5, top: 0.44, len: 0.4, sides: d.sides + 4 }, WOOD),
      cyl({ c: [-w - 3.3, FLOOR + 0.405, -0.3], r: 0.34, len: 0.02, sides: d.sides + 4 }, '#e8c48f'),
      cyl({ c: [-w - 3.3, FLOOR + 0.416, -0.3], r: 0.14, len: 0.02, sides: d.sides + 4 }, '#c99a62'),
    );
  }
  return parts;
}

export default createRoom({
  background: 0x8fca5b,
  mat: ['#fffaec', '#dcefc4'],
  base: '#a96f3a',
  ground,
  props,
  outdoor: true,
  life: 'garden',
});
