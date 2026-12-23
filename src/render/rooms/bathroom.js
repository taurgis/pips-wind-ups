/**
 * @file The bathroom: pale floor tiles with a few puddles, a fluffy bath mat, and
 * a little bathtub full of foam where the toys end up.
 */

import { blob, box, cyl, ring, soft } from '../engine/geo.js';
import { GOLD as SUN } from '../toys/palette.js';
import { atChest, byVisit, createRoom, FLOOR, flat, spot, tiles } from './kit.js';
import { surprise } from './surprise.js';

const CHINA = soft('#fdfdff');
const SEA = soft('#4ea8de');
const SKY = soft('#a9d8f5');
const GOLD = soft(SUN);
/** Grey, so that the tap is not taken for a wind-up key. */
const CHROME = soft('#8fa3bd');
const CORAL = soft('#ff7f7a');
const MINT = soft('#7fd8be');
const LILAC = soft('#b79ced');
const FOAM = { dark: '#cfe6f7', light: '#ffffff' };

function ground(cols, rows) {
  const w = cols / 2;
  const h = rows / 2;
  const parts = tiles(1.5, '#f4fbff', ['#a8d5ea', '#97c9e3']);
  // The bath mat: a fluffy rim, two stripes and a fringe at both ends.
  parts.push(flat(0, 0.5, cols + 2.3, rows + 3.4, '#2f7fc4', 1));
  parts.push(flat(0, 0.5, cols + 1.9, rows + 3, '#e8f6fd', 2));
  parts.push(flat(0, 0.5, cols + 1.3, rows + 2.4, '#3f97d3', 3));
  parts.push(flat(0, 0.5, cols + 1.05, rows + 2.15, '#8cc8ec', 4));
  const long = cols + 2.3;
  const count = Math.round(long / 0.24);
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * long;
    parts.push(flat(x, 0.5 - (rows + 3.4) / 2 - 0.11, 0.09, 0.24, '#f4fbff', 1));
    parts.push(flat(x, 0.5 + (rows + 3.4) / 2 + 0.11, 0.09, 0.24, '#f4fbff', 1));
  }
  // Puddles that splashed over.
  for (const [x, z, r] of [[w + 2.2, 1.4, 0.55], [w + 2.65, 1.75, 0.3], [-w - 2.1, -h + 0.4, 0.42], [2.4, h + 3, 0.4]]) {
    parts.push(spot(x, z, r, '#74bbe0', 1, 14), spot(x - r * 0.3, z - r * 0.3, r * 0.3, '#d8f0fc', 2));
  }
  return parts;
}

/** The little tub, around its own origin on the floor. */
function tub(d) {
  const wall = (c, size) => box({ c, size, radius: 0.065, detail: d }, CHINA);
  const lip = (c, size) => box({ c, size, radius: 0.06, detail: d }, SEA);
  const foam = (x, y, z, r) => blob({ c: [x, y, z], r: [r, r * 0.85, r], seg: d.mid }, FOAM);
  return [
    box({ c: [0, 0.13, 0], size: [1.84, 0.1, 0.92], radius: 0.045, detail: d }, SKY),
    wall([0, 0.34, 0.44], [1.86, 0.48, 0.14]),
    wall([0, 0.34, -0.44], [1.86, 0.48, 0.14]),
    wall([-0.89, 0.34, 0], [0.16, 0.48, 0.94]),
    wall([0.89, 0.34, 0], [0.16, 0.48, 0.94]),
    lip([0, 0.6, 0.46], [2.02, 0.12, 0.17]),
    lip([0, 0.6, -0.46], [2.02, 0.12, 0.17]),
    lip([-0.93, 0.6, 0], [0.17, 0.12, 0.84]),
    lip([0.93, 0.6, 0], [0.17, 0.12, 0.84]),
    ...[[-0.8, 0.36], [0.8, 0.36], [-0.8, -0.36], [0.8, -0.36]].map(
      ([x, z]) => blob({ c: [x, 0.07, z], r: [0.13, 0.09, 0.13], seg: d.small }, GOLD),
    ),
    // The tap at the far end.
    cyl({ c: [1.08, 0.66, 0], r: 0.055, len: 0.3, sides: d.sides }, CHROME),
    cyl({ c: [0.98, 0.8, 0], r: 0.05, len: 0.26, axis: 'x', sides: d.sides }, CHROME),
    ring({ c: [1.08, 0.86, 0], radius: 0.07, tube: 0.024, rot: [Math.PI / 2, 0, 0], seg: d.ring }, CHROME),
    // Foam in the corners, where it hides no toy.
    foam(-0.76, 0.54, -0.3, 0.17), foam(-0.54, 0.5, -0.36, 0.12), foam(0.74, 0.52, -0.31, 0.15),
    foam(0.77, 0.47, 0.28, 0.1), foam(-0.79, 0.48, 0.27, 0.1),
    // And a splash of it on the front, over the rim.
    foam(-0.55, 0.64, 0.47, 0.11), foam(-0.4, 0.63, 0.5, 0.075), foam(-0.69, 0.62, 0.49, 0.065),
  ];
}

/** A rolled towel lying down, with its spiral showing at the ends. */
function towel(d, x, z, turn, colour, y = 0) {
  const at = (along) => [x + Math.cos(turn) * along, FLOOR + 0.26 + y, z - Math.sin(turn) * along];
  const rot = [0, turn, -Math.PI / 2];
  return [
    cyl({ c: at(0), r: 0.26, len: 1.05, sides: d.sides + 2, rot }, colour),
    cyl({ c: at(0), r: 0.268, len: 0.14, sides: d.sides + 2, rot }, '#ffffff'),
    ...[-1, 1].map((s) => cyl({ c: at(s * 0.535), r: 0.13, len: 0.02, sides: d.sides, rot }, '#ffffff')),
  ];
}

/** A bottle with a shoulder and a cap. */
function bottle(d, x, z, colour, cap, tall = 0.8) {
  return [
    cyl({ c: [x, FLOOR + tall / 2, z], r: 0.24, len: tall, sides: d.sides + 2 }, colour),
    blob({ c: [x, FLOOR + tall, z], r: [0.24, 0.13, 0.24], seg: d.mid }, colour),
    cyl({ c: [x, FLOOR + tall + 0.17, z], r: 0.11, len: 0.16, sides: d.sides }, cap),
    cyl({ c: [x, FLOOR + tall * 0.5, z], r: 0.248, len: tall * 0.4, sides: d.sides + 2 }, '#fff6de'),
  ];
}

/** A rubber duck: it floats no more, and has no key. */
function rubberDuck(d, x, z) {
  const yellow = soft('#ffd23f');
  return [
    blob({ c: [x, FLOOR + 0.22, z], r: [0.3, 0.23, 0.34], seg: d.big }, yellow),
    blob({ c: [x, FLOOR + 0.57, z + 0.12], r: [0.2, 0.19, 0.2], seg: d.mid }, yellow),
    blob({ c: [x, FLOOR + 0.53, z + 0.33], r: [0.11, 0.045, 0.09], seg: d.small }, soft('#ff8a2a')),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.09, FLOOR + 0.63, z + 0.29], r: [0.032, 0.04, 0.025], seg: d.tiny }, '#1f3440')),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.27, FLOOR + 0.25, z - 0.03], r: [0.06, 0.11, 0.19], seg: d.small }, soft('#f5b91f'))),
  ];
}

/** A cup with two toothbrushes. */
function cup(d, x, z) {
  return [
    cyl({ c: [x, FLOOR + 0.24, z], r: 0.2, top: 0.24, len: 0.48, sides: d.sides + 2 }, MINT),
    .../** @type {[number, any][]} */ ([[-1, CORAL], [1, SEA]]).flatMap(([s, colour]) => [
      cyl({ c: [x + s * 0.11, FLOOR + 0.66, z], r: 0.032, len: 0.62, sides: 6, rot: [0, 0, -s * 0.3] }, colour),
      box({ c: [x + s * 0.21, FLOOR + 0.99, z + 0.03], size: [0.1, 0.15, 0.1], radius: 0.03, detail: d }, '#ffffff'),
    ]),
  ];
}

/** A bar of soap in its dish. */
function soap(d, x, z, turn) {
  return [
    box({ c: [x, FLOOR + 0.07, z], size: [0.72, 0.12, 0.52], radius: 0.055, rot: [0, turn, 0], detail: d }, CHINA),
    box({ c: [x, FLOOR + 0.2, z], size: [0.48, 0.19, 0.3], radius: 0.09, rot: [0, turn + 0.15, 0], detail: d }, CORAL),
  ];
}

function sponge(d, x, z, turn) {
  const holes = [[-0.14, -0.05], [0.1, 0.08], [0.17, -0.1], [-0.05, 0.11]];
  return [
    box({ c: [x, FLOOR + 0.14, z], size: [0.6, 0.27, 0.42], radius: 0.09, rot: [0, turn, 0], detail: d }, GOLD),
    ...holes.map(([dx, dz]) => cyl({
      c: [x + dx * Math.cos(turn) + dz * Math.sin(turn), FLOOR + 0.276, z - dx * Math.sin(turn) + dz * Math.cos(turn)],
      r: 0.035, len: 0.012, sides: 6,
    }, '#d99a12')),
  ];
}

/** A soap bubble that has landed. */
const bubble = (d, x, z, r) => [
  blob({ c: [x, FLOOR + r, z], r: [r, r, r], seg: d.mid }, { dark: '#a9d6f5', light: '#f2fbff' }),
  blob({ c: [x - r * 0.4, FLOOR + r * 1.75, z + r * 0.25], r: [r * 0.22, r * 0.1, r * 0.16], seg: d.tiny }, '#ffffff'),
];

/** A round basket with towels in it. */
function basket(d, x, z) {
  const wicker = soft('#c99a62');
  return [
    cyl({ c: [x, FLOOR + 0.36, z], r: 0.5, top: 0.6, len: 0.72, sides: d.sides + 4 }, wicker),
    ...[0.2, 0.46].map((y) => ring({
      c: [x, FLOOR + y, z], radius: 0.52 + y * 0.13, tube: 0.035, rot: [Math.PI / 2, 0, 0], seg: d.ring,
    }, soft('#a9793f'))),
    ring({ c: [x, FLOOR + 0.72, z], radius: 0.6, tube: 0.07, rot: [Math.PI / 2, 0, 0], seg: d.ring }, wicker),
    blob({ c: [x - 0.18, FLOOR + 0.7, z + 0.05], r: [0.33, 0.2, 0.33], seg: d.big }, LILAC),
    blob({ c: [x + 0.2, FLOOR + 0.72, z - 0.1], r: [0.32, 0.22, 0.3], seg: d.big }, MINT),
  ];
}

function props(cols, rows, d, visit) {
  const w = cols / 2;
  const h = rows / 2;
  const parts = [
    ...atChest(cols, rows, tub(d)),
    ...byVisit(visit,
      () => soap(d, -w - 0.95, -h + 0.5, 0.35),
      () => bottle(d, -w - 0.95, -h + 0.55, CORAL, CHINA),
      () => sponge(d, -w - 0.95, -h + 0.5, 0.5)),
    ...byVisit(visit,
      () => sponge(d, w + 0.95, -0.5, -0.45),
      () => towel(d, w + 0.95, -0.5, 1.45, CORAL),
      () => soap(d, w + 0.95, -0.5, -1.2)),
    ...byVisit(visit,
      () => cup(d, -w - 0.92, h - 1.1),
      () => [...bubble(d, -w - 0.9, h - 1.2, 0.22), ...bubble(d, -w - 1.05, h - 0.75, 0.14)],
      () => bottle(d, -w - 0.95, h - 1.1, LILAC, GOLD, 0.55)),
    ...bubble(d, w + 0.85, -h + 0.3, 0.2),
    ...bubble(d, w + 1.15, -h + 0.7, 0.12),
    // Along the far side: what a tall phone sees above the mat.
    ...surprise('rustle', 'shake', towel(d, -0.9, -h - 1.25, 0.12, SEA)),
    ...surprise('blub', 'hop', bottle(d, 0.7, -h - 1.35, MINT, CORAL)),
    ...surprise('quack', 'wobble', rubberDuck(d, 1.7, -h - 1.1)),
    ...bubble(d, 0.3, -h - 0.85, 0.14),
  ];
  if (d.level > 0) {
    parts.push(
      ...basket(d, -w - 2.2, -h - 0.4),
      ...towel(d, w + 2.3, -h - 0.2, 1.4, CORAL),
      ...towel(d, w + 2.85, -h - 0.1, 1.4, MINT),
      ...towel(d, w + 2.57, -h - 0.15, 1.4, LILAC, 0.42),
      ...bottle(d, -w - 2.4, 1.3, CORAL, CHINA),
      ...bottle(d, -w - 1.85, 1.75, SKY, SEA, 0.55),
      ...soap(d, w + 2.3, h - 0.4, -0.6),
      ...sponge(d, -w - 2, h + 1.2, 0.7),
      ...basket(d, w + 2.6, h + 1.7),
      ...bubble(d, -w - 1.6, -0.3, 0.16),
      ...bubble(d, -w - 1.9, 0.05, 0.1),
      ...bubble(d, w + 1.7, 0.6, 0.11),
      ...bubble(d, -2, h + 3.1, 0.2),
      ...bubble(d, -1.55, h + 3.35, 0.11),
      // A toilet roll that rolled off.
      cyl({ c: [0.2, FLOOR + 0.24, h + 3.2], r: 0.24, len: 0.42, sides: d.sides + 4, rot: [0, 0.4, -Math.PI / 2] }, '#ffffff'),
      flat(0.95, h + 3.35, 1.2, 0.4, '#ffffff', 2, 0.1),
    );
  }
  return parts;
}

export default createRoom({
  background: 0x97c9e3,
  mat: ['#eef7fb', '#b4d9ee'],
  base: '#2a6fb0',
  ground,
  props,
});
