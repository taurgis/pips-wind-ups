/**
 * @file The attic: dark old floorboards, a deep red rug, boxes and lamps, and an
 * old travel trunk where the toys end up.
 */

import { blob, box, cyl, ring, slab, soft } from '../engine/geo.js';
import { atChest, byVisit, createRoom, cube, FLOOR, flat, spot, strips, walls } from './kit.js';
import { surprise } from './surprise.js';

const BOARD = soft('#d8a76a');
const TAPE = soft('#f4dfae');
const LEATHER = soft('#2f7d80');
const STRAP = soft('#8a5530');
const BRASS = soft('#f0b840');
const CREAM = soft('#fff1d6');
const PLUM = soft('#8d5bd1');
const CORAL = soft('#ff7a66');
const SKY = soft('#4ea8de');
const MOSS = soft('#6bbf59');
const SHADE = { dark: '#f0b040', light: '#fff1b8' };

/** The hatch to the stairs, shut, with a brass ring to lift it. */
const hatch = (x, z) => [
  flat(x, z, 1.9, 1.9, '#5a3a29', 1),
  ...[-0.56, 0, 0.56].map((dx) => flat(x + dx, z, 0.52, 1.68, '#a87049', 2)),
  ...[-0.55, 0.55].map((dz) => flat(x, z + dz, 1.68, 0.2, '#6e4a32', 3)),
  spot(x, z, 0.2, '#f0b840', 4, 12),
  spot(x, z, 0.12, '#a87049', 5, 12),
];

/** An old painting that was put down here: a hill under the moon. */
const painting = (x, z) => [
  flat(x, z, 1.7, 1.35, '#e3a93a', 1),
  flat(x, z, 1.44, 1.09, '#4a5aa8', 2),
  spot(x + 0.36, z - 0.24, 0.17, '#fff1b8', 3, 12),
  flat(x, z + 0.34, 1.44, 0.41, '#5c9a52', 4),
  spot(x - 0.3, z + 0.14, 0.26, '#5c9a52', 5, 12),
];

/** A paper star lying on the floor. */
const star = (x, z, r, turn) => [0, Math.PI].map((a) => cyl({
  c: [x, FLOOR + 0.02, z], r, len: 0.012, sides: 3, rot: [0, turn + a, 0],
}, '#ffd65c'));

function rug(cols, rows) {
  const width = cols + 2.3;
  const depth = rows + 3.4;
  const parts = [
    flat(0, 0.5, width, depth, '#f0c15c', 2),
    flat(0, 0.5, width - 0.18, depth - 0.18, '#6d1f3d', 3),
    flat(0, 0.5, width - 0.85, depth - 0.85, '#e8b9a0', 4),
    flat(0, 0.5, width - 1.05, depth - 1.05, '#7f2c4d', 5),
  ];
  // Diamonds in the broad band, and a fringe at both ends.
  const diamond = (x, z) => flat(x, z, 0.19, 0.19, '#f4cf74', 6, Math.PI / 4);
  for (let z = 0.5 - depth / 2 + 0.3; z < 0.5 + depth / 2 - 0.2; z += 0.62) {
    parts.push(diamond(-width / 2 + 0.27, z), diamond(width / 2 - 0.27, z));
  }
  for (let x = -width / 2 + 0.9; x < width / 2 - 0.7; x += 0.62) {
    parts.push(diamond(x, 0.5 - depth / 2 + 0.27), diamond(x, 0.5 + depth / 2 - 0.27));
  }
  const count = Math.round(width / 0.2);
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * width;
    for (const end of [-1, 1]) parts.push(flat(x, 0.5 + end * (depth / 2 + 0.11), 0.07, 0.22, '#fbe8c4', 1));
  }
  return parts;
}

function ground(cols, rows) {
  const w = cols / 2;
  const h = rows / 2;
  return [
    ...strips(1.25, 0.05, '#4a3024', ['#8a5d41', '#7f553b', '#956749']),
    ...hatch(-w - 2.9, -h + 1.5),
    ...painting(w + 3.2, h - 0.5),
    ...rug(cols, rows),
    ...[[-w - 1.8, 1.6, 0.17, 0.3], [-w - 2.3, 2.1, 0.11, 1], [w + 1.8, -h + 1.6, 0.14, 0.7], [2.3, h + 3.1, 0.18, 0.2]]
      .flatMap(([x, z, r, turn]) => star(x, z, r, turn)),
    spot(-w - 2.6, h + 0.3, 0.09, '#4a3024', 1, 6),
  ];
}

/** The travel trunk, open, around its own origin on the floor. */
function trunk(d) {
  const trim = (c, size) => box({ c, size, radius: 0.035, detail: d }, STRAP);
  return [
    box({ c: [0, 0.05, 0], size: [1.84, 0.1, 0.94], radius: 0.045, detail: d }, soft('#e6c79a')),
    ...walls(d, LEATHER),
    trim([0, 0.6, 0.46], [2, 0.08, 0.16]),
    trim([0, 0.6, -0.46], [2, 0.08, 0.16]),
    trim([-0.91, 0.6, 0], [0.16, 0.08, 0.8]),
    trim([0.91, 0.6, 0], [0.16, 0.08, 0.8]),
    ...[-0.55, 0.55].map((x) => trim([x, 0.31, 0.535], [0.14, 0.58, 0.035])),
    ...[-0.91, 0.91].flatMap((x) => [0.1, 0.52].map(
      (y) => box({ c: [x, y, 0.49], size: [0.2, 0.17, 0.13], radius: 0.045, detail: d }, BRASS),
    )),
    box({ c: [0, 0.47, 0.545], size: [0.26, 0.2, 0.06], radius: 0.025, detail: d }, BRASS),
    cyl({ c: [0, 0.45, 0.58], r: 0.035, len: 0.02, axis: 'z', sides: 6 }, '#5a3b2e'),
  ];
}

/** A closed cardboard box with tape over the lid. */
function carton(d, x, z, w, h, depth, turn, y = FLOOR) {
  return [
    box({ c: [x, y + h / 2, z], size: [w, h, depth], radius: 0.04, rot: [0, turn, 0], detail: d }, BOARD),
    slab({ c: [x, y + h + 0.004, z], size: [w * 0.2, 0.012, depth * 0.98], rot: [0, turn, 0] }, TAPE),
  ];
}

/** Books on a pile, each a little askew. */
function books(d, x, z, colours) {
  return colours.flatMap((colour, i) => {
    const turn = [0.2, -0.25, 0.45, -0.05][i % 4];
    const y = FLOOR + 0.09 + i * 0.17;
    return [
      box({ c: [x, y, z], size: [0.82, 0.16, 0.6], radius: 0.03, rot: [0, turn, 0], detail: d }, colour),
      slab({ c: [x + Math.cos(turn) * 0.02, y, z - Math.sin(turn) * 0.02], size: [0.84, 0.1, 0.54], rot: [0, turn, 0] }, '#fff8e8'),
      slab({ c: [x, y + 0.078, z], size: [0.8, 0.014, 0.58], rot: [0, turn, 0] }, colour),
    ];
  });
}

function lamp(d, x, z) {
  return [
    cyl({ c: [x, FLOOR + 0.07, z], r: 0.3, top: 0.24, len: 0.14, sides: d.sides + 2 }, BRASS),
    cyl({ c: [x, FLOOR + 0.46, z], r: 0.045, len: 0.7, sides: 6 }, BRASS),
    cyl({ c: [x, FLOOR + 1.02, z], r: 0.48, top: 0.24, len: 0.5, sides: d.sides + 6 }, SHADE),
    cyl({ c: [x, FLOOR + 1.28, z], r: 0.19, len: 0.02, sides: d.sides + 2 }, '#fffbe0'),
  ];
}

function globe(d, x, z) {
  return [
    cyl({ c: [x, FLOOR + 0.06, z], r: 0.28, top: 0.2, len: 0.12, sides: d.sides + 2 }, STRAP),
    cyl({ c: [x, FLOOR + 0.24, z], r: 0.045, len: 0.26, sides: 6 }, BRASS),
    blob({ c: [x, FLOOR + 0.72, z], r: [0.4, 0.4, 0.4], seg: d.big }, SKY),
    ...[[-0.2, 0.93, 0.25, 0.2], [0.24, 0.72, 0.29, 0.15], [0.05, 1.08, -0.02, 0.18]].map(([dx, y, dz, r]) => blob({
      c: [x + dx, FLOOR + y, z + dz], r: [r, r * 0.55, r * 0.6], seg: d.small, rot: [0.3, dx, 0],
    }, MOSS)),
  ];
}

/** A round hat box with a lid and a ribbon. */
function hatbox(d, x, z, colour, size) {
  return [
    cyl({ c: [x, FLOOR + 0.24 * size, z], r: 0.48 * size, len: 0.48 * size, sides: d.sides + 8 }, colour),
    cyl({ c: [x, FLOOR + 0.52 * size, z], r: 0.52 * size, len: 0.12 * size, sides: d.sides + 8 }, CREAM),
    slab({ c: [x, FLOOR + 0.586 * size, z], size: [0.95 * size, 0.014, 0.13 * size], rot: [0, 0.6, 0] }, colour),
  ];
}

function yarn(d, x, z, colour) {
  return [
    blob({ c: [x, FLOOR + 0.24, z], r: [0.25, 0.24, 0.25], seg: d.big }, colour),
    ring({ c: [x, FLOOR + 0.24, z], radius: 0.245, tube: 0.022, rot: [0.8, 0.4, 0], seg: d.ring }, CREAM),
    ...[-1, 1].map((s) => cyl({ c: [x + s * 0.05, FLOOR + 0.45, z], r: 0.022, len: 0.66, sides: 5, rot: [0, 0, s * 0.75] }, BRASS)),
  ];
}

function candle(d, x, z) {
  return [
    cyl({ c: [x, FLOOR + 0.04, z], r: 0.26, len: 0.07, sides: d.sides + 2 }, BRASS),
    cyl({ c: [x, FLOOR + 0.3, z], r: 0.11, len: 0.46, sides: d.sides }, CREAM),
    blob({ c: [x, FLOOR + 0.66, z], r: [0.07, 0.13, 0.07], seg: d.small }, SHADE),
  ];
}

function props(cols, rows, d, visit) {
  const w = cols / 2;
  const h = rows / 2;
  const parts = [
    ...atChest(cols, rows, trunk(d)),
    ...byVisit(visit,
      () => candle(d, -w - 0.85, -h + 0.5),
      () => lamp(d, -w - 1, -h + 0.55),
      () => globe(d, -w - 0.95, -h + 0.55)),
    ...byVisit(visit,
      () => books(d, -w - 0.98, h - 1.3, [CORAL, LEATHER]),
      () => hatbox(d, -w - 0.95, h - 1.3, PLUM, 0.9),
      () => carton(d, -w - 1, h - 1.3, 0.8, 0.5, 0.65, 0.35)),
    ...byVisit(visit,
      () => yarn(d, w + 0.9, -0.5, PLUM),
      () => globe(d, w + 0.95, -0.5),
      () => candle(d, w + 0.9, -0.5)),
    cube(d, w + 0.85, -h + 0.3, 0.42, CORAL, 0.5),
    // Along the far side: what a tall phone sees above the mat.
    ...surprise('knock', 'hop', books(d, -1.5, -h - 1.3, [PLUM, MOSS, CORAL])),
    ...surprise('click', 'wobble', lamp(d, 0.35, -h - 1.45)),
    // Something is in it.
    ...surprise('boing', 'shake', carton(d, 1.75, -h - 1.4, 1.15, 0.7, 0.85, -0.2)),
    // A beam of the roof.
    box({ c: [0, -0.1, -h - 2.45], size: [13, 0.4, 0.5], radius: 0.08, detail: d }, soft('#7d5234')),
  ];
  if (d.level > 0) {
    parts.push(
      ...carton(d, -w - 2.4, -h - 0.5, 1.5, 0.9, 1.1, 0.25),
      ...carton(d, -w - 2.3, -h - 0.55, 0.85, 0.55, 0.75, -0.3, FLOOR + 0.9),
      ...hatbox(d, w + 2.3, -h - 0.2, PLUM, 1.15),
      ...hatbox(d, w + 2.25, -h - 0.25, CORAL, 0.75),
      ...globe(d, -w - 2.2, 0.8),
      ...lamp(d, w + 2.2, 0.2),
      ...books(d, w + 2.6, 1.6, [LEATHER, CORAL, PLUM, MOSS]),
      ...carton(d, -w - 2.2, h + 1.3, 1.2, 0.6, 0.9, 0.6),
      ...hatbox(d, w + 2, h + 1.7, LEATHER, 0.95),
      ...candle(d, -w - 1.5, h - 0.2),
      ...yarn(d, 0.2, h + 3.15, CORAL),
      ...books(d, -1.9, h + 3.3, [MOSS, PLUM]),
    );
  }
  return parts;
}

export default createRoom({
  background: 0x8a5d41,
  mat: ['#fbf2df', '#e2d2f0'],
  base: '#6b4479',
  ground,
  props,
});
