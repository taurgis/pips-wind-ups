/**
 * @file The toy shop: a floor of pale pink diamonds, a scalloped teal counter
 * cloth under the mat and a big present where the toys end up. The smile is a
 * bear with round glasses who minds the shop.
 */

import { blob, box, cyl, ring, slab, soft } from '../engine/geo.js';
import { ball, books, eased, lamp, notched } from './bits.js';
import { atChest, byVisit, createRoom, FLOOR, flat, walls } from './kit.js';
import { surprise } from './surprise.js';

const PURPLE = soft('#8d5bd1');
const WHITE = soft('#fdfaf3');
const GOLD = soft('#ffc53d');
const RED = soft('#e5533d');
const BLUE = soft('#3a86ff');
const TEAL = soft('#2ec4b6');
const PINK = soft('#ff8fb5');
const GREEN = soft('#6bbf59');
const BEAR = soft('#c98a4f');
const SNOUT = soft('#f3d7ae');
const WOOD = soft('#b5793f');
const DARK = '#2b2f45';

/** Diamonds in a grid: squares turned a quarter of a right angle. */
function diamonds() {
  const step = 1.6;
  const parts = [slab({ c: [0, FLOOR - 0.13, 0], size: [32, 0.2, 40] }, '#ffdbe4')];
  for (let i = -6; i <= 6; i++) {
    for (let j = -7; j <= 7; j++) parts.push(flat(i * step, j * step, step * 0.69, step * 0.69, '#f9b9cb', 0, Math.PI / 4));
  }
  return parts;
}

/** The counter cloth, with scallops all around. */
function cloth(cols, rows) {
  const width = cols + 2;
  const depth = rows + 3.1;
  const parts = [];
  const across = Math.round(width / 0.44);
  const along = Math.round(depth / 0.44);
  for (let i = 0; i <= across; i++) {
    const x = (i / across - 0.5) * width;
    for (const end of [-1, 1]) parts.push(notched(x, 0.5 + end * depth / 2, 0.23, end > 0 ? Math.PI : 0, Math.PI, '#fff6e4', 1));
  }
  for (let j = 1; j < along; j++) {
    const z = 0.5 + (j / along - 0.5) * depth;
    for (const end of [-1, 1]) parts.push(notched(end * width / 2, z, 0.23, -end * Math.PI / 2, Math.PI, '#fff6e4', 1));
  }
  return [
    ...parts,
    flat(0, 0.5, width, depth, '#1f9e98', 2),
    flat(0, 0.5, width - 0.4, depth - 0.4, '#fff6e4', 3),
    flat(0, 0.5, width - 0.54, depth - 0.54, '#2cb3ab', 4),
  ];
}

function ground(cols, rows) {
  // The top layer first: what it covers is then never painted.
  return [...diamonds(), ...cloth(cols, rows)].reverse();
}

/** A bow of ribbon, standing against what it is tied to. */
const bow = (d, x, y, z, size) => [
  ...[-1, 1].map((s) => ring({
    c: [x + s * size * 0.95, y + size * 0.2, z], radius: size * 0.7, tube: size * 0.32, rot: [0, 0, s * 0.45], seg: d.ring,
  }, GOLD)),
  blob({ c: [x, y, z + size * 0.15], r: [size * 0.5, size * 0.5, size * 0.4], seg: d.small }, GOLD),
];

/** A big open present, around its own origin on the floor. */
function present(d) {
  return [
    box({ c: [0, 0.05, 0], size: [1.84, 0.1, 0.94], radius: 0.045, detail: d }, soft('#f6d9a4')),
    ...walls(d, PURPLE),
    ...[0.46, -0.46].map((z) => eased(d, { c: [0, 0.61, z], size: [2.02, 0.1, 0.18], radius: 0.04 }, WHITE)),
    ...[-0.92, 0.92].map((x) => eased(d, { c: [x, 0.61, 0], size: [0.18, 0.1, 0.78], radius: 0.04 }, WHITE)),
    ...[-0.62, -0.3, 0.3, 0.62].map((x) => spot2(d, x, 0.24 + (Math.abs(x) > 0.5 ? 0.16 : 0))),
    box({ c: [0, 0.31, 0.535], size: [0.17, 0.6, 0.035], radius: 0.015, detail: d }, GOLD),
    ...bow(d, 0, 0.6, 0.56, 0.15),
  ];
}

/** A dot on the front of the present. */
function spot2(d, x, y) {
  return cyl({ c: [x, y, 0.525], r: 0.07, len: 0.03, axis: 'z', sides: d.sides }, '#ffffff');
}

/** A closed parcel with a ribbon both ways. Sharp corners and a simple bow: there are many. */
function parcel(d, x, z, size, colour, ribbon, turn = 0) {
  const half = size / 2;
  return [
    slab({ c: [x, FLOOR + half, z], size: [size, size, size], rot: [0, turn, 0] }, colour),
    slab({ c: [x, FLOOR + half, z], size: [size * 0.2, size * 1.02, size * 1.02], rot: [0, turn, 0] }, ribbon),
    slab({ c: [x, FLOOR + half, z], size: [size * 1.03, size * 1.01, size * 0.2], rot: [0, turn, 0] }, ribbon),
    ...[-1, 1].map((s) => cyl({
      c: [x + s * size * 0.14, FLOOR + size + size * 0.08, z], r: size * 0.13, top: 0, len: size * 0.28, sides: 4, rot: [0, 0, s * Math.PI / 2],
    }, ribbon)),
  ];
}

/** A bear with round glasses and a bow tie. */
function bear(d, x, z) {
  const y = (h) => FLOOR + h;
  return [
    blob({ c: [x, y(0.42), z], r: [0.4, 0.44, 0.32], seg: d.big }, BEAR),
    blob({ c: [x, y(0.36), z + 0.24], r: [0.24, 0.26, 0.12], seg: d.mid }, SNOUT),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.32, y(0.13), z + 0.24], r: [0.16, 0.13, 0.24], seg: d.mid }, BEAR)),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.4, y(0.56), z + 0.08], r: [0.12, 0.23, 0.12], seg: d.small, rot: [0, 0, s * 0.6] }, BEAR)),
    blob({ c: [x, y(1.1), z], r: [0.4, 0.36, 0.32], seg: d.big }, BEAR),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.3, y(1.42), z], r: [0.15, 0.15, 0.09], seg: d.mid }, BEAR)),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.3, y(1.42), z + 0.08], r: [0.08, 0.08, 0.04], seg: d.tiny }, SNOUT)),
    blob({ c: [x, y(1.0), z + 0.27], r: [0.18, 0.14, 0.14], seg: d.mid }, SNOUT),
    blob({ c: [x, y(1.05), z + 0.42], r: [0.065, 0.05, 0.05], seg: d.small }, DARK),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.15, y(1.18), z + 0.32], r: [0.045, 0.055, 0.035], seg: d.tiny }, DARK)),
    ...[-1, 1].map((s) => ring({ c: [x + s * 0.15, y(1.18), z + 0.35], radius: 0.12, tube: 0.022, seg: d.ring }, BLUE)),
    slab({ c: [x, y(1.21), z + 0.35], size: [0.08, 0.025, 0.025] }, BLUE),
    ...[-1, 1].map((s) => cyl({
      c: [x + s * 0.14, y(0.78), z + 0.3], r: 0.12, top: 0, len: 0.22, sides: 4, rot: [0, 0, s * Math.PI / 2],
    }, RED)),
    blob({ c: [x, y(0.78), z + 0.33], r: [0.065, 0.065, 0.05], seg: d.tiny }, RED),
  ];
}

/** The bell on the counter. */
const shopBell = (d, x, z) => [
  cyl({ c: [x, FLOOR + 0.07, z], r: 0.46, len: 0.14, sides: d.sides + 8 }, WOOD),
  blob({ c: [x, FLOOR + 0.17, z], r: [0.36, 0.36, 0.36], seg: d.big, shape: (v, u) => { if (u.y < 0) v.y *= 0.15; } }, GOLD),
  cyl({ c: [x, FLOOR + 0.57, z], r: 0.035, len: 0.12, sides: 6 }, WHITE),
  blob({ c: [x, FLOOR + 0.66, z], r: [0.09, 0.06, 0.09], seg: d.small }, RED),
];

/** A spinning top that leans on its point. */
function top(d, x, z) {
  const lean = [0, 0, -0.3];
  const at = (h) => [x + Math.sin(0.3) * h, FLOOR + Math.cos(0.3) * h, z];
  return [
    cyl({ c: at(0.24), r: 0.02, top: 0.42, len: 0.42, sides: d.sides + 6, rot: lean }, TEAL),
    cyl({ c: at(0.5), r: 0.43, len: 0.11, sides: d.sides + 6, rot: lean }, RED),
    cyl({ c: at(0.62), r: 0.42, top: 0.1, len: 0.14, sides: d.sides + 6, rot: lean }, GOLD),
    cyl({ c: at(0.8), r: 0.055, len: 0.24, sides: 7, rot: lean }, WHITE),
    blob({ c: at(0.93), r: [0.09, 0.07, 0.09], seg: d.small }, PURPLE),
  ];
}

function piggy(d, x, z) {
  const skin = PINK;
  return [
    blob({ c: [x, FLOOR + 0.36, z], r: [0.4, 0.3, 0.3], seg: d.big }, skin),
    ...[[-0.2, 0.15], [0.2, 0.15], [-0.2, -0.15], [0.2, -0.15]].map(
      ([dx, dz]) => cyl({ c: [x + dx, FLOOR + 0.07, z + dz], r: 0.07, len: 0.14, sides: 6 }, skin),
    ),
    cyl({ c: [x + 0.42, FLOOR + 0.38, z], r: 0.12, len: 0.1, axis: 'x', sides: d.sides }, soft('#ff6f9a')),
    ...[-1, 1].map((s) => cyl({ c: [x + 0.22, FLOOR + 0.66, z + s * 0.15], r: 0.09, top: 0, len: 0.16, sides: 4 }, skin)),
    blob({ c: [x + 0.33, FLOOR + 0.48, z + 0.22], r: [0.045, 0.055, 0.03], seg: d.tiny }, DARK),
    slab({ c: [x, FLOOR + 0.665, z], size: [0.22, 0.015, 0.05] }, DARK),
  ];
}

/** A shelf unit with parcels and balls along the far side. */
function shelves(d, z) {
  return [
    box({ c: [0, 0.02, z - 0.3], size: [11, 0.62, 0.6], radius: 0.07, detail: d }, soft('#f5e3c3')),
    box({ c: [0, 0.38, z - 0.3], size: [11.2, 0.11, 0.74], radius: 0.05, detail: d }, WOOD),
    ...[-4.4, -2.9, -1.4, 0.1, 1.6, 3.1, 4.6].flatMap((x, i) => [
      slab({ c: [x, -0.01, z + 0.02], size: [1.2, 0.38, 0.05] }, [PINK, TEAL, BLUE, GOLD][i % 4]),
      blob({ c: [x, 0.08, z + 0.07], r: [0.07, 0.07, 0.05], seg: d.tiny }, WHITE),
    ]),
  ];
}

function props(cols, rows, d, visit) {
  const w = cols / 2;
  const h = rows / 2;
  const parts = [
    ...atChest(cols, rows, present(d)),
    ...byVisit(visit,
      () => parcel(d, -w - 0.9, -h + 0.5, 0.52, TEAL, RED, 0.35),
      () => lamp(d, -w - 0.9, -h + 0.55, { dark: '#ff9a3c', light: '#ffe6b8' })),
    ...byVisit(visit,
      () => ball(d, w + 0.9, -0.5, 0.36, BLUE),
      () => books(d, w + 0.95, -0.5, [GREEN, PURPLE, RED])),
    ...byVisit(visit,
      () => parcel(d, -w - 0.95, h - 1.2, 0.46, GOLD, PURPLE, -0.3),
      () => piggy(d, -w - 1, h - 1.2)),
    // Three things with room around them: beside the mat on a wide screen, above it on a tall one.
    ...surprise('squeak', 'hop', bear(d, -w - 1.55, 0.25)),
    ...byVisit(visit,
      () => surprise('ding', 'shake', shopBell(d, 0.15, -h - 1.25)),
      () => surprise('knock', 'hop', piggy(d, 0.15, -h - 1.25))),
    ...surprise('flutter', 'spin', top(d, w + 1.6, -h + 0.9)),
    ...parcel(d, -1.75, -h - 1.35, 0.55, BLUE, GOLD, 0.25),
    ...parcel(d, 1.75, -h - 1.35, 0.5, GREEN, PINK, -0.3),
  ];
  if (d.level > 0) {
    parts.push(
      ...shelves(d, -h - 2.1),
      ...parcel(d, -w - 2.4, -h - 0.3, 0.85, BLUE, GOLD, 0.2),
      ...parcel(d, -w - 2.75, 1.25, 0.55, RED, WHITE, -0.4),
      ...parcel(d, w + 2.3, -h - 0.3, 0.7, GREEN, PINK, -0.15),
      ...parcel(d, w + 2.35, 1.3, 0.6, PINK, TEAL, 0.4),
      ...ball(d, w + 2.9, -0.2, 0.42, GOLD),
      ...ball(d, -w - 2.9, -0.4, 0.34, GREEN),
      ...books(d, -w - 1.9, h + 0.9, [BLUE, GOLD, RED]),
      ...parcel(d, w + 2, h + 1.6, 0.6, TEAL, GOLD, 0.6),
      ...ball(d, -w - 2.1, h + 2.2, 0.36, RED),
      ...books(d, 0.2, h + 3.3, [PURPLE, TEAL]),
    );
  }
  return parts;
}

export default createRoom({
  background: 0xf4a0b8,
  mat: ['#fffaf2', '#ffdfcb'],
  base: '#7a48b8',
  ground,
  props,
});
