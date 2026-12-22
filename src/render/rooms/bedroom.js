/**
 * @file The bedroom: a deep blue carpet with stars and moons, a patchwork quilt
 * under the mat, the foot of a bed at the far side and a drawer from under it
 * where the toys end up. The smile is a pair of rabbit slippers.
 */

import { blob, box, cyl, ring, slab, soft } from '../engine/geo.js';
import { ball, books, candle, disc, eased, lamp } from './bits.js';
import { atChest, byVisit, createRoom, FLOOR, flat, walls } from './kit.js';
import { surprise } from './surprise.js';

const SKY = soft('#7ea6f0');
const WHITE = soft('#fdfaf3');
const WOOD = soft('#d9a066');
const GOLD = soft('#ffc53d');
const CORAL = soft('#ff7f7a');
const MINT = soft('#7fd8be');
const LILAC = soft('#b79ced');
const PINK = soft('#ff8fb5');
const DARK = '#2b2f45';
const CARPET = '#34437e';
const PATCHES = ['#f7b7c4', '#ffdf86', '#a9ddc9', '#c9b6f0', '#a9cdf5'];

/** A five-pointed star as two flat triangles. */
const star = (x, z, r, turn) => [0, Math.PI].map((a) => cyl({
  c: [x, FLOOR + 0.02, z], r, len: 0.012, sides: 3, rot: [0, turn + a, 0],
}, '#ffe59a'));

/** A crescent: a pale disc with a bite of carpet. */
const moon = (x, z, r) => [disc(x, z, r, '#ffe59a', 1, 16), disc(x + r * 0.42, z - r * 0.24, r * 0.82, CARPET, 2, 16)];

/** Squares of cloth, stitched together, with a white hem. */
function quilt(cols, rows) {
  const across = Math.round((cols + 2.1) / 0.78);
  const along = Math.round((rows + 3.2) / 0.78);
  const width = across * 0.78;
  const depth = along * 0.78;
  const parts = [flat(0, 0.5, width + 0.3, depth + 0.3, '#fdf6ee', 1)];
  for (let i = 0; i < across; i++) {
    for (let j = 0; j < along; j++) {
      const x = (i + 0.5) * 0.78 - width / 2;
      const z = 0.5 + (j + 0.5) * 0.78 - depth / 2;
      // Under the mat nothing shows.
      if (Math.abs(x) < cols / 2 - 0.4 && Math.abs(z) < rows / 2 - 0.4) continue;
      parts.push(flat(x, z, 0.72, 0.72, PATCHES[(i * 2 + j * 3) % PATCHES.length], 2));
      if ((i + j) % 3 === 0) parts.push(flat(x, z, 0.2, 0.2, '#fdf6ee', 3, Math.PI / 4));
    }
  }
  return parts;
}

function ground(cols, rows) {
  const w = cols / 2;
  const h = rows / 2;
  const stars = [
    [-w - 2, -h + 1.4, 0.2, 0.3], [-w - 2.7, -h + 2.1, 0.12, 1], [w + 2.1, -h + 0.7, 0.16, 0.7], [w + 1.8, 1.9, 0.11, 0.2],
    [-w - 1.8, 1.9, 0.14, 0.9], [2.3, h + 3, 0.17, 0.4], [-2.6, h + 3.2, 0.12, 1.2], [w + 3.3, h - 1, 0.19, 0.1],
    [-w - 3.6, -h - 0.4, 0.17, 0.6], [w + 3.8, -h + 2.2, 0.12, 1.1], [0.4, h + 3.5, 0.11, 0.8],
  ];
  // The top layer first: what it covers is then never painted.
  return [
    slab({ c: [0, FLOOR - 0.13, 0], size: [32, 0.2, 40] }, CARPET),
    ...stars.flatMap(([x, z, r, turn]) => star(x, z, r, turn)),
    ...moon(-w - 2.7, 0.5, 0.55),
    ...moon(w + 2.7, 0.5, 0.45),
    ...quilt(cols, rows),
  ].reverse();
}

/** A drawer from under the bed, around its own origin on the floor. */
function drawer(d) {
  return [
    box({ c: [0, 0.05, 0], size: [1.84, 0.1, 0.94], radius: 0.045, detail: d }, soft('#f6e3bf')),
    ...walls(d, SKY),
    ...[0.46, -0.46].map((z) => box({ c: [0, 0.61, z], size: [2.02, 0.09, 0.17], radius: 0.035, detail: d }, WHITE)),
    ...[-0.92, 0.92].map((x) => box({ c: [x, 0.61, 0], size: [0.17, 0.09, 0.8], radius: 0.035, detail: d }, WHITE)),
    ...[-0.55, 0.55].map((x) => blob({ c: [x, 0.33, 0.55], r: [0.11, 0.11, 0.08], seg: d.mid }, GOLD)),
    // A star on the front.
    ...[0, Math.PI].map((a) => cyl({ c: [0, 0.32, 0.53], r: 0.19, len: 0.03, sides: 3, rot: [Math.PI / 2, a, 0] }, GOLD)),
  ];
}

/** The foot of the bed: a wooden board between two posts, the blanket behind it. */
function bed(d, z) {
  const post = (x) => [
    box({ c: [x, 0.16, z], size: [0.28, 0.92, 0.28], radius: 0.09, detail: d }, WOOD),
    blob({ c: [x, 0.72, z], r: [0.19, 0.17, 0.19], seg: d.mid }, WOOD),
  ];
  return [
    ...post(-2.7), ...post(2.7),
    box({ c: [0, 0.22, z], size: [5.2, 0.42, 0.16], radius: 0.07, detail: d }, WOOD),
    eased(d, { c: [0, 0.02, z - 0.75], size: [5.2, 0.5, 1.3], radius: 0.18 }, CORAL),
    ...[-1.6, 0, 1.6].map((x) => eased(d, { c: [x, 0.03, z - 0.75], size: [0.5, 0.53, 1.33], radius: 0.18 }, WHITE)),
    ...[-1.3, 1.3].map((x) => eased(d, { c: [x, 0.42, z - 1.05], size: [1.5, 0.3, 0.62], radius: 0.15 }, WHITE)),
  ];
}

/** Two slippers that are rabbits. */
function slippers(d, x, z) {
  return [-1, 1].flatMap((s) => {
    const at = x + s * 0.34;
    return [
      blob({ c: [at, FLOOR + 0.2, z], r: [0.27, 0.2, 0.42], seg: d.big }, PINK),
      blob({ c: [at, FLOOR + 0.3, z + 0.18], r: [0.24, 0.22, 0.2], seg: d.mid }, WHITE),
      ...[-1, 1].flatMap((e) => [
        blob({ c: [at + e * 0.11, FLOOR + 0.65, z + 0.08], r: [0.065, 0.24, 0.05], seg: d.small, rot: [0, 0, -e * 0.3 - s * 0.1] }, WHITE),
        blob({ c: [at + e * 0.09, FLOOR + 0.36, z + 0.37], r: [0.035, 0.045, 0.025], seg: d.tiny }, DARK),
      ]),
      blob({ c: [at, FLOOR + 0.27, z + 0.39], r: [0.05, 0.035, 0.03], seg: d.tiny }, CORAL),
    ];
  });
}

/** A cushion in the shape of a crescent moon, leaning back. */
const moonCushion = (d, x, z) => [
  ring({ c: [x, FLOOR + 0.46, z], radius: 0.32, tube: 0.13, rot: [-0.25, 0, 1.0], arc: Math.PI * 1.25, seg: d.ring }, GOLD),
  ...[1.0, 1.0 + Math.PI * 1.25].map((a) => blob({
    c: [x + Math.cos(a) * 0.32, FLOOR + 0.46 + Math.sin(a) * 0.31, z - Math.sin(a) * 0.08], r: [0.13, 0.13, 0.13], seg: d.small,
  }, GOLD)),
  ...[-1, 1].map((s) => cyl({ c: [x + s * 0.02, FLOOR + 0.46, z - 0.02], r: 0.16, len: 0.05, sides: 3, rot: [Math.PI / 2, s > 0 ? 0 : Math.PI, 0] }, WHITE)),
];

/** A night lamp on a little round table. */
const nightTable = (d, x, z) => [
  cyl({ c: [x, FLOOR + 0.3, z], r: 0.08, len: 0.6, sides: d.sides }, WOOD),
  cyl({ c: [x, FLOOR + 0.04, z], r: 0.3, len: 0.08, sides: d.sides + 4 }, WOOD),
  cyl({ c: [x, FLOOR + 0.62, z], r: 0.44, len: 0.08, sides: d.sides + 8 }, WOOD),
  cyl({ c: [x, FLOOR + 0.8, z], r: 0.12, top: 0.07, len: 0.28, sides: d.sides }, MINT),
  cyl({ c: [x, FLOOR + 1.11, z], r: 0.4, top: 0.2, len: 0.36, sides: d.sides + 6 }, { dark: '#f0b040', light: '#fff1b8' }),
];

/** A sock, its toe turned out. */
function sock(d, x, z, turn, colour) {
  const at = (along) => [x + Math.cos(turn) * along, FLOOR + 0.09, z - Math.sin(turn) * along];
  return [
    cyl({ c: at(0), r: 0.11, len: 0.46, sides: d.sides, rot: [0, turn, -Math.PI / 2] }, colour),
    cyl({ c: at(-0.2), r: 0.116, len: 0.09, sides: d.sides, rot: [0, turn, -Math.PI / 2] }, WHITE),
    blob({ c: [at(0.26)[0] + Math.sin(turn) * 0.09, FLOOR + 0.09, at(0.26)[2] + Math.cos(turn) * 0.09], r: [0.13, 0.11, 0.19], seg: d.small, rot: [0, turn, 0] }, colour),
  ];
}

function hotWaterBottle(d, x, z) {
  return [
    box({ c: [x, FLOOR + 0.12, z], size: [0.52, 0.22, 0.66], radius: 0.11, detail: d }, CORAL),
    cyl({ c: [x, FLOOR + 0.12, z - 0.4], r: 0.11, len: 0.16, axis: 'z', sides: d.sides }, CORAL),
    cyl({ c: [x, FLOOR + 0.12, z - 0.51], r: 0.08, len: 0.08, axis: 'z', sides: d.sides }, GOLD),
    slab({ c: [x, FLOOR + 0.236, z + 0.03], size: [0.24, 0.012, 0.24], rot: [0, 0.79, 0] }, WHITE),
  ];
}

function props(cols, rows, d, visit) {
  const w = cols / 2;
  const h = rows / 2;
  const parts = [
    ...atChest(cols, rows, drawer(d)),
    ...byVisit(visit,
      () => books(d, -w - 0.95, -h + 0.55, [CORAL, MINT]),
      () => candle(d, -w - 0.9, -h + 0.5)),
    ...byVisit(visit,
      () => [...sock(d, -w - 0.85, h - 1.3, 1.9, MINT), ...sock(d, -w - 1.1, h - 1.0, 1.2, MINT)],
      () => hotWaterBottle(d, -w - 0.95, h - 1.2)),
    ...byVisit(visit,
      () => ball(d, w + 0.9, -0.5, 0.33, LILAC),
      () => lamp(d, w + 0.9, -0.5, { dark: '#8d5bd1', light: '#e4d4ff' })),
    // Three things with room around them: beside the mat on a wide screen, above it on a tall one.
    ...surprise('squeak', 'hop', slippers(d, -w - 1.6, 0.3)),
    ...surprise('tune', 'wobble', moonCushion(d, 0.15, -h - 1.2)),
    ...surprise('click', 'wobble', nightTable(d, w + 1.6, -h + 0.9)),
    ...bed(d, -h - 2.05),
  ];
  if (d.level > 0) {
    parts.push(
      ...books(d, w + 2.3, -h - 0.2, [LILAC, GOLD, CORAL]),
      ...ball(d, -w - 2.4, -h - 0.2, 0.4, MINT),
      ...hotWaterBottle(d, w + 2.3, 1.4),
      ...sock(d, w + 2.1, -h + 1.8, 0.4, CORAL),
      ...books(d, -w - 2.3, 1.5, [SKY, PINK]),
      ...books(d, -w - 2.4, h + 1.4, [MINT, CORAL]),
      ...lamp(d, w + 2.3, h + 0.2),
      ...ball(d, w + 1.9, h + 2, 0.36, CORAL),
      ...sock(d, 0.2, h + 3.1, 0.3, PINK),
      ...sock(d, -1.7, h + 3.3, 2.5, PINK),
    );
  }
  return parts;
}

export default createRoom({
  background: 0x34437e,
  mat: ['#fdf8ee', '#dbe3f8'],
  base: '#e09a3a',
  ground,
  props,
});
