/**
 * @file The clockmaker's workshop: walnut boards with brass cog wheels, a green
 * felt work cloth marked like a ruler, and a walnut tool case where the toys
 * end up. The smile is a tall clock with a happy face.
 */

import { blob, box, cyl, ring, slab, soft } from '../engine/geo.js';
import { books, candle, cog, lamp } from './bits.js';
import { atChest, byVisit, createRoom, FLOOR, flat, strips, walls } from './kit.js';
import { surprise } from './surprise.js';

const WALNUT = soft('#8a5230');
const PINE = soft('#d29a5c');
const BRASS = soft('#f0b840');
const COPPER = soft('#d9784a');
const STEEL = soft('#9fb3c8');
const CREAM = soft('#fff6de');
const RED = soft('#e5533d');
const BLUE = soft('#3a86ff');
const DARK = '#22333d';
const HOLE = '#33231b';

/** The work cloth: green felt with a brass line, ticks all around and brass corners. */
function cloth(cols, rows) {
  const width = cols + 2.3;
  const depth = rows + 3.4;
  const parts = [
    flat(0, 0.5, width + 0.14, depth + 0.14, '#e0a83a', 1),
    flat(0, 0.5, width, depth, '#1f5a44', 2),
    flat(0, 0.5, width - 0.9, depth - 0.9, '#e6bd63', 3),
    flat(0, 0.5, width - 1, depth - 1, '#2a6e54', 4),
  ];
  const tick = (i, x, z, across) => {
    const long = i % 4 === 0 ? 0.3 : 0.16;
    parts.push(flat(x, z, across ? long : 0.06, across ? 0.06 : long, '#fbeac4', 5));
  };
  for (let i = 0, z = 0.5 - depth / 2 + 0.4; z < 0.5 + depth / 2 - 0.3; i++, z += 0.3) {
    tick(i, -width / 2 + 0.24, z, true);
    tick(i, width / 2 - 0.24, z, true);
  }
  for (let i = 0, x = -width / 2 + 0.55; x < width / 2 - 0.5; i++, x += 0.3) {
    tick(i, x, 0.5 - depth / 2 + 0.24, false);
    tick(i, x, 0.5 + depth / 2 - 0.24, false);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parts.push(flat(sx * (width / 2 - 0.2), 0.5 + sz * (depth / 2 - 0.2), 0.42, 0.42, '#f0b840', 6, Math.PI / 4));
    }
  }
  return parts;
}

function ground(cols, rows) {
  const w = cols / 2;
  const h = rows / 2;
  const cogs = [
    [-w - 2.3, -h + 0.9, 0.55, '#e3ac3c'], [-w - 2.95, -h + 1.55, 0.3, '#c9704a'], [w + 2.4, 0.7, 0.65, '#c9704a'],
    [w + 1.95, 1.55, 0.32, '#e3ac3c'], [-w - 2.1, h + 0.7, 0.34, '#c9704a'], [-2.4, h + 3, 0.5, '#e3ac3c'],
    [2.5, h + 3.2, 0.36, '#c9704a'], [w + 3.6, -h + 1.4, 0.4, '#e3ac3c'], [-w - 4, -0.5, 0.45, '#c9704a'],
    [0.6, -h - 2.9, 0.4, '#e3ac3c'], [w + 2.6, -h - 1.4, 0.45, '#e3ac3c'],
  ];
  // The top layer first: what it covers is then never painted.
  return [
    ...strips(1.15, 0.05, '#2b1b13', ['#6b442c', '#744a30', '#5f3c28']),
    ...cogs.flatMap(([x, z, r, colour], i) => cog(x, z, r, colour, HOLE, 1, i % 2 ? 7 : 9)),
    ...cloth(cols, rows),
  ].reverse();
}

/** An upright cog wheel that faces the child. */
function wheel(d, x, y, z, r, colour, teeth) {
  const tooth = (i) => {
    const a = (i / teeth) * Math.PI * 2;
    // A true box: a rounded one costs nine times the triangles, on 40 teeth.
    return slab({ c: [x + Math.cos(a) * r, y + Math.sin(a) * r, z], size: [r * 0.36, r * 0.34, 0.1], rot: [0, 0, a] }, colour);
  };
  return [
    cyl({ c: [x, y, z], r, len: 0.11, axis: 'z', sides: d.sides + 8 }, colour),
    ...Array.from({ length: teeth }, (_, i) => tooth(i)),
    cyl({ c: [x, y, z + 0.07], r: r * 0.28, len: 0.04, axis: 'z', sides: d.sides }, CREAM),
  ];
}

/** The tool case, around its own origin on the floor, with a cog on its front. */
function toolCase(d) {
  const trim = (c, size) => box({ c, size, radius: 0.035, detail: d }, PINE);
  return [
    box({ c: [0, 0.05, 0], size: [1.84, 0.1, 0.94], radius: 0.045, detail: d }, soft('#2f7d68')),
    ...walls(d, WALNUT),
    trim([0, 0.61, 0.46], [2, 0.09, 0.17]),
    trim([0, 0.61, -0.46], [2, 0.09, 0.17]),
    trim([-0.91, 0.61, 0], [0.17, 0.09, 0.8]),
    trim([0.91, 0.61, 0], [0.17, 0.09, 0.8]),
    ...wheel(d, -0.1, 0.31, 0.53, 0.2, BRASS, 8),
    ...wheel(d, 0.27, 0.22, 0.53, 0.11, COPPER, 6),
    ...[-0.93, 0.93].map((x) => box({ c: [x, 0.31, 0.47], size: [0.13, 0.62, 0.13], radius: 0.04, detail: d }, BRASS)),
  ];
}

/** The tall clock. Its hands stand at ten past ten and its mouth smiles. */
function tallClock(d, x, z) {
  const face = z + 0.3;
  const hand = (a, len) => slab({
    c: [x + Math.sin(a) * len / 2, FLOOR + 1.43 + Math.cos(a) * len / 2, face + 0.05], size: [0.05, len, 0.02], rot: [0, 0, -a],
  }, DARK);
  return [
    box({ c: [x, FLOOR + 0.14, z], size: [0.86, 0.28, 0.6], radius: 0.07, detail: d }, WALNUT),
    box({ c: [x, FLOOR + 0.6, z], size: [0.62, 0.68, 0.42], radius: 0.06, detail: d }, WALNUT),
    cyl({ c: [x, FLOOR + 0.58, z + 0.22], r: 0.15, len: 0.03, axis: 'z', sides: d.sides + 4 }, BRASS),
    box({ c: [x, FLOOR + 1.36, z], size: [0.94, 0.94, 0.54], radius: 0.12, detail: d }, WALNUT),
    cyl({ c: [x, FLOOR + 1.9, z], r: 0.3, top: 0, len: 0.3, sides: d.sides }, BRASS),
    cyl({ c: [x, FLOOR + 1.43, face - 0.02], r: 0.39, len: 0.06, axis: 'z', sides: d.sides + 10 }, CREAM),
    ring({ c: [x, FLOOR + 1.43, face + 0.02], radius: 0.39, tube: 0.04, seg: d.ring }, BRASS),
    hand(-1.05, 0.25), hand(1.05, 0.3),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.13, FLOOR + 1.37, face + 0.04], r: [0.05, 0.065, 0.03], seg: d.small }, DARK)),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.24, FLOOR + 1.27, face + 0.02], r: [0.06, 0.04, 0.02], seg: d.tiny }, '#ff9d8a')),
    ring({ c: [x, FLOOR + 1.27, face + 0.04], radius: 0.13, tube: 0.025, rot: [0, 0, Math.PI], arc: Math.PI, seg: d.ring }, DARK),
  ];
}

/** Two cog wheels on a stand. */
const wheelStand = (d, x, z) => [
  box({ c: [x, FLOOR + 0.09, z], size: [1.1, 0.18, 0.42], radius: 0.05, detail: d }, WALNUT),
  ...wheel(d, x - 0.22, FLOOR + 0.55, z, 0.34, BRASS, 10),
  ...wheel(d, x + 0.32, FLOOR + 0.4, z + 0.02, 0.2, COPPER, 7),
];

function oilCan(d, x, z) {
  return [
    cyl({ c: [x, FLOOR + 0.22, z], r: 0.32, len: 0.44, sides: d.sides + 4 }, RED),
    cyl({ c: [x, FLOOR + 0.52, z], r: 0.32, top: 0.1, len: 0.16, sides: d.sides + 4 }, RED),
    cyl({ c: [x - 0.3, FLOOR + 0.76, z], r: 0.055, top: 0.02, len: 0.66, sides: 7, rot: [0, 0, 0.75] }, STEEL),
    ring({ c: [x + 0.33, FLOOR + 0.3, z], radius: 0.17, tube: 0.04, seg: d.ring }, STEEL),
  ];
}

/** An hourglass between two wooden plates. */
function hourglass(d, x, z) {
  const sand = soft('#ffd27a');
  const glass = { dark: '#bfe4f2', light: '#f2fbff' };
  return [
    cyl({ c: [x, FLOOR + 0.04, z], r: 0.27, len: 0.08, sides: d.sides + 2 }, WALNUT),
    cyl({ c: [x, FLOOR + 0.23, z], r: 0.21, top: 0.04, len: 0.3, sides: d.sides }, sand),
    cyl({ c: [x, FLOOR + 0.53, z], r: 0.04, top: 0.21, len: 0.3, sides: d.sides }, glass),
    cyl({ c: [x, FLOOR + 0.72, z], r: 0.27, len: 0.08, sides: d.sides + 2 }, WALNUT),
    ...[-1, 1].map((s) => cyl({ c: [x + s * 0.22, FLOOR + 0.38, z], r: 0.025, len: 0.62, sides: 5 }, BRASS)),
  ];
}

function screwdriver(d, x, z, turn, colour) {
  const at = (along) => [x + Math.cos(turn) * along, FLOOR + 0.1, z - Math.sin(turn) * along];
  const rot = [0, turn, -Math.PI / 2];
  return [
    cyl({ c: at(-0.24), r: 0.1, len: 0.42, sides: d.sides, rot }, colour),
    cyl({ c: at(0.2), r: 0.035, len: 0.48, sides: 6, rot }, STEEL),
  ];
}

function magnifier(d, x, z) {
  return [
    ring({ c: [x, FLOOR + 0.07, z], radius: 0.27, tube: 0.055, rot: [Math.PI / 2, 0, 0], seg: d.ring }, BRASS),
    cyl({ c: [x, FLOOR + 0.04, z], r: 0.26, len: 0.02, sides: d.sides + 6 }, '#d4eef8'),
    cyl({ c: [x + 0.3, FLOOR + 0.08, z + 0.32], r: 0.07, len: 0.4, sides: 7, rot: [Math.PI / 2, 0.76, 0] }, WALNUT),
  ];
}

/** A dish of little cog wheels. */
const dish = (d, x, z) => [
  cyl({ c: [x, FLOOR + 0.08, z], r: 0.3, top: 0.4, len: 0.16, sides: d.sides + 6 }, BLUE),
  ...[[-0.14, 0.06, BRASS], [0.12, -0.1, COPPER], [0.1, 0.16, STEEL]].map(([dx, dz, colour]) => cyl({
    c: [x + dx, FLOOR + 0.19, z + dz], r: 0.12, len: 0.06, sides: 7, rot: [0.25, dx, 0.2],
  }, colour)),
];

/** A clock that lies flat, waiting to be mended. */
const openClock = (d, x, z) => [
  cyl({ c: [x, FLOOR + 0.08, z], r: 0.6, len: 0.16, sides: d.sides + 10 }, COPPER),
  cyl({ c: [x, FLOOR + 0.17, z], r: 0.47, len: 0.02, sides: d.sides + 10 }, CREAM),
  slab({ c: [x + 0.1, FLOOR + 0.19, z], size: [0.3, 0.02, 0.05] }, DARK),
  slab({ c: [x, FLOOR + 0.19, z - 0.16], size: [0.05, 0.02, 0.36] }, DARK),
];

function props(cols, rows, d, visit) {
  const w = cols / 2;
  const h = rows / 2;
  const parts = [
    ...atChest(cols, rows, toolCase(d)),
    ...byVisit(visit,
      () => [...screwdriver(d, -w - 0.82, -h + 0.55, 1.4, RED), ...screwdriver(d, -w - 1.05, -h + 0.75, 1.7, BLUE)],
      () => candle(d, -w - 0.85, -h + 0.5)),
    ...byVisit(visit,
      () => magnifier(d, -w - 0.9, h - 1.3),
      () => hourglass(d, -w - 0.9, h - 1.2)),
    ...byVisit(visit,
      () => dish(d, w + 0.88, -0.5),
      () => lamp(d, w + 0.9, -0.5, { dark: '#3f9a7c', light: '#c4f2dc' })),
    // Three things with room around them: beside the mat on a wide screen, above it on a tall one.
    ...surprise('ding', 'wobble', tallClock(d, -w - 1.6, 0.25)),
    ...surprise('knock', 'shake', wheelStand(d, 0.15, -h - 1.2)),
    ...byVisit(visit,
      () => surprise('squeak', 'hop', oilCan(d, w + 1.6, -h + 0.9)),
      () => surprise('click', 'spin', hourglass(d, w + 1.55, -h + 0.9))),
    ...books(d, -1.7, -h - 1.3, [BLUE, RED]),
    ...dish(d, 1.8, -h - 1.3),
  ];
  if (d.level > 0) {
    parts.push(
      // A work bench along the far side.
      box({ c: [0, -0.12, -h - 2.5], size: [13, 0.36, 0.7], radius: 0.07, detail: d }, PINE),
      ...wheelStand(d, -w - 2.3, -h - 0.4),
      ...openClock(d, w + 2.4, -h - 0.1),
      ...books(d, w + 2.3, 1.9, [BLUE, RED]),
      ...hourglass(d, -w - 2.8, 1.2),
      ...screwdriver(d, w + 2, -h + 1.5, 1.2, BLUE),
      ...openClock(d, -w - 2.6, h + 1.4),
      ...oilCan(d, w + 2.2, h + 1.5),
      ...dish(d, -w - 1.8, h - 0.3),
      ...magnifier(d, 0.3, h + 3.1),
      ...screwdriver(d, -1.8, h + 3.2, 0.3, RED),
    );
  }
  return parts;
}

export default createRoom({
  background: 0x6b442c,
  mat: ['#fbf4e2', '#dcead8'],
  base: '#d9982f',
  ground,
  props,
});
