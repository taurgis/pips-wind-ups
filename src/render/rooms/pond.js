/**
 * @file The pond: blue-green water with lily pads and reeds, a raft of logs
 * under the mat, Pip on a lily pad and a little red rowing boat where the toys
 * end up. The smile is a fish that looks out of the water.
 */

import { blob, box, cyl, ring, slab, soft } from '../engine/geo.js';
import { ball, circle, disc, notched } from './bits.js';
import { atChest, byVisit, createRoom, FLOOR, flat } from './kit.js';
import { surprise } from './surprise.js';

const RED = soft('#e5503f');
const WHITE = soft('#fdfaf3');
const WOOD = soft('#a9713f');
const REED = soft('#5cae4a');
const CATTAIL = soft('#8a4f2c');
const ORANGE = soft('#ff9a3c');
const BLUE = soft('#3a86ff');
const PINK = soft('#ff8fb5');
const SUN = soft('#ffc53d');
const DARK = '#1f3440';

/** A lily pad, with a flower when `bloom`. */
function lily(x, z, r, turn, bloom = false) {
  return [
    notched(x, z, r, turn, 5.6, '#2f8f57', 1),
    notched(x, z, r * 0.72, turn, 5.6, '#4bad66', 2),
    ...(bloom ? [disc(x + r * 0.2, z - r * 0.1, r * 0.34, '#ff9fc4', 3, 8), disc(x + r * 0.2, z - r * 0.1, r * 0.13, '#ffd65c', 4, 6)] : []),
  ];
}

/** The raft the mat floats on: logs side by side, barely larger than the mat. */
function raft(cols, rows) {
  const width = cols + 0.95;
  const depth = rows + 0.95;
  const count = Math.round(depth / 0.5);
  const step = depth / count;
  const parts = [flat(0, 0, width - 0.2, depth, '#6e4526', 1)];
  for (let i = 0; i < count; i++) {
    const z = -depth / 2 + (i + 0.5) * step;
    // Every other log sticks out a little at one end.
    parts.push(flat(i % 2 ? 0.07 : -0.07, z, width, step - 0.07, i % 2 ? '#c8935a' : '#d9a86c', 2));
  }
  return parts;
}

/**
 * The raft round Pip on the start screen is larger than the mat's: it carries him
 * and all his toys, wherever they stand (render/shelf/roomView.js).
 */
function deck(tall) {
  const long = tall ? [-3.1, 1.5] : [-1.7, 2.9];
  return raft(3.9, long[1] - long[0] - 0.95).map((part) => part.translate(0, 0, (long[0] + long[1]) / 2));
}

/**
 * With the screen on its side the name stands where the far water would be, too
 * dark to read it on. There the pond ends in a pale bank.
 */
const bank = () => slab({ c: [0, FLOOR - 0.02, -10], size: [32, 0.2, 10.4] }, '#bbe09c');

/** @param {import('./around.js').Stage} [stage] */
function ground(cols, rows, stage) {
  const w = cols / 2;
  const h = rows / 2;
  const ripples = [
    [-w - 2.3, -h + 0.6, 0.6], [-w - 2.6, 1.6, 0.45], [w + 2.4, -h + 1.8, 0.7], [w + 2.1, h - 0.4, 0.4],
    [-1.2, -h - 2.3, 0.6], [1.9, -h - 2.6, 0.45], [-w - 1.9, h + 1.9, 0.55], [2.7, h + 2.9, 0.6], [-1.6, h + 3.2, 0.4],
  ];
  // The top layer first: what it covers is then never painted.
  return [
    slab({ c: [0, FLOOR - 0.13, 0], size: [32, 0.2, 40] }, '#3c9fbd'),
    ...(stage && !stage.tall ? [bank()] : []),
    ...ripples.flatMap(([x, z, r]) => [circle(x, z, r, 0.07, '#8fd8e6'), circle(x, z, r * 0.55, 0.05, '#7ccadc')]),
    ...lily(-w - 2, -h - 0.5, 0.45, 0.4, true),
    ...lily(w + 2.1, -h - 0.9, 0.4, 2.2),
    ...lily(-w - 2.8, 0.4, 0.38, 4.1),
    ...lily(w + 2.6, 0.8, 0.5, 1.1, true),
    ...lily(-w - 2.1, h + 0.9, 0.36, 2.9),
    ...lily(w + 1.9, h + 2, 0.42, 5.2),
    ...lily(0.2, -h - 2.5, 0.35, 3.3),
    // Pip sits on a lily pad of his own, and the boat floats.
    ...(stage ? deck(stage.tall) : [
      ...lily(-1.3, h + 1.5, 0.92, 4.4),
      circle(0.9, h + 1.3, 1.45, 0.07, '#8fd8e6', 0, 24),
      circle(0.9, h + 1.3, 1.75, 0.05, '#7ccadc', 0, 24),
      ...raft(cols, rows),
    ]),
  ].reverse();
}

/** A rowing boat with a pointed bow and stern, around its own origin. */
function boat(d) {
  const side = (c, size, turn, spec) => box({ c, size, radius: 0.05, rot: [0, turn, 0], detail: d }, spec);
  const ends = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  return [
    box({ c: [0, 0.06, 0], size: [1.6, 0.11, 0.82], radius: 0.05, detail: d }, WOOD),
    ...[0.42, -0.42].flatMap((z) => [
      side([0, 0.33, z], [1.48, 0.5, 0.13], 0, RED),
      side([0, 0.61, z], [1.52, 0.09, 0.16], 0, WHITE),
    ]),
    ...ends.flatMap(([x, z]) => [
      side([x * 0.87, 0.33, z * 0.21], [0.55, 0.5, 0.12], x * z * 0.906, RED),
      side([x * 0.87, 0.61, z * 0.21], [0.58, 0.09, 0.15], x * z * 0.906, WHITE),
    ]),
    ...[-1.05, 1.05].map((x) => box({ c: [x, 0.36, 0], size: [0.13, 0.62, 0.13], radius: 0.05, detail: d }, WHITE)),
    // An oar that rests against the stern.
    cyl({ c: [-1.22, 0.3, 0.3], r: 0.04, len: 0.95, sides: 6, rot: [0.5, 0, -0.55] }, WOOD),
    blob({ c: [-1.49, 0.04, 0.53], r: [0.16, 0.05, 0.09], seg: d.small, rot: [0, 0.7, 0] }, WOOD),
  ];
}

/** Reeds, two of them with a cattail. */
function reeds(d, x, z, tall = 1) {
  const stems = [[0, 0, 1], [0.2, 0.08, 0.75], [-0.18, 0.1, 0.62], [0.08, -0.16, 0.86], [-0.1, -0.08, 0.5]];
  return [
    ...stems.map(([dx, dz, k]) => cyl({
      c: [x + dx, FLOOR + k * tall * 0.5, z + dz], r: 0.035, top: 0.01, len: k * tall, sides: 5, rot: [dz * 0.6, 0, -dx * 0.8],
    }, REED)),
    ...[[0, 0, 1], [0.08, -0.16, 0.86]].map(([dx, dz, k]) => cyl({
      c: [x + dx * 1.3, FLOOR + k * tall * 0.86, z + dz * 1.3], r: 0.07, len: 0.26, sides: d.sides, rot: [dz * 0.6, 0, -dx * 0.8],
    }, CATTAIL)),
  ];
}

/** A fish that sticks its head out of the water and looks at the child. */
function fish(d, x, z) {
  const eye = (s) => [
    blob({ c: [x + s * 0.17, FLOOR + 0.52, z + 0.26], r: [0.13, 0.13, 0.08], seg: d.mid }, '#ffffff'),
    blob({ c: [x + s * 0.15, FLOOR + 0.52, z + 0.33], r: [0.065, 0.07, 0.04], seg: d.small }, DARK),
  ];
  return [
    blob({ c: [x, FLOOR + 0.28, z], r: [0.42, 0.44, 0.3], seg: d.big }, ORANGE),
    ...eye(-1), ...eye(1),
    ring({ c: [x, FLOOR + 0.31, z + 0.3], radius: 0.13, tube: 0.028, rot: [0, 0, Math.PI], arc: Math.PI, seg: d.ring }, DARK),
    blob({ c: [x, FLOOR + 0.74, z - 0.04], r: [0.05, 0.14, 0.2], seg: d.small }, RED),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.44, FLOOR + 0.16, z + 0.04], r: [0.18, 0.04, 0.11], seg: d.small, rot: [0, 0, s * 0.5] }, RED)),
    blob({ c: [x + 0.6, FLOOR + 0.66, z + 0.1], r: [0.08, 0.08, 0.08], seg: d.tiny }, '#d8f4fb'),
    blob({ c: [x + 0.74, FLOOR + 0.9, z + 0.06], r: [0.055, 0.055, 0.055], seg: d.tiny }, '#d8f4fb'),
  ];
}

/** A folded paper boat. */
function paperBoat(x, z) {
  return [
    cyl({ c: [x, FLOOR + 0.14, z], r: 0.24, top: 0.46, len: 0.26, sides: 4, rot: [0, Math.PI / 4, 0] }, WHITE).scale(1, 1, 0.62)
      .translate(0, 0, z * 0.38),
    cyl({ c: [x, FLOOR + 0.52, z], r: 0.24, top: 0, len: 0.52, sides: 4, rot: [0, Math.PI / 4, 0] }, WHITE),
    cyl({ c: [x + 0.04, FLOOR + 0.86, z], r: 0.02, len: 0.2, sides: 5 }, WOOD),
    slab({ c: [x + 0.14, FLOOR + 0.91, z], size: [0.2, 0.11, 0.02] }, RED),
  ];
}

/** A dragonfly over its reeds: only the insect answers a tap. */
function dragonfly(d, x, z) {
  const wing = (s, back) => blob({
    c: [x + s * 0.27, FLOOR + 1.05, z + back], r: [0.26, 0.015, 0.08], seg: d.small, rot: [0, s * back * 1.5, s * 0.2],
  }, '#e6f8ff');
  const insect = [
    blob({ c: [x, FLOOR + 1.02, z + 0.06], r: [0.055, 0.055, 0.3], seg: d.small }, BLUE),
    blob({ c: [x, FLOOR + 1.04, z + 0.36], r: [0.09, 0.09, 0.09], seg: d.small }, BLUE),
    wing(-1, -0.04), wing(1, -0.04), wing(-1, 0.14), wing(1, 0.14),
  ];
  return [...reeds(d, x, z, 0.85), ...surprise('flutter', 'fly', insect)];
}

/** A life ring lying down. */
const lifeRing = (d, x, z) => [
  ring({ c: [x, FLOOR + 0.1, z], radius: 0.3, tube: 0.1, rot: [Math.PI / 2, 0, 0], seg: d.ring }, RED),
  ...[0, 1, 2, 3].map((i) => box({
    c: [x + Math.cos(i * Math.PI / 2) * 0.3, FLOOR + 0.1, z + Math.sin(i * Math.PI / 2) * 0.3], size: [0.22, 0.22, 0.22], radius: 0.09, detail: d,
  }, WHITE)),
];

/** A lantern on a post, lit for the evening. */
const lantern = (d, x, z) => [
  cyl({ c: [x, FLOOR + 0.3, z], r: 0.06, len: 0.6, sides: 6 }, WOOD),
  cyl({ c: [x, FLOOR + 0.76, z], r: 0.17, top: 0.2, len: 0.32, sides: d.sides }, { dark: '#ffb52e', light: '#fff6c0' }),
  cyl({ c: [x, FLOOR + 0.99, z], r: 0.25, top: 0.05, len: 0.18, sides: d.sides }, RED),
];

function bucket(d, x, z, colour) {
  return [
    cyl({ c: [x, FLOOR + 0.22, z], r: 0.22, top: 0.3, len: 0.44, sides: d.sides + 2 }, colour),
    cyl({ c: [x, FLOOR + 0.43, z], r: 0.25, len: 0.02, sides: d.sides + 2 }, '#5fb8e8'),
    ring({ c: [x, FLOOR + 0.44, z], radius: 0.3, tube: 0.03, arc: Math.PI, seg: d.ring }, DARK),
  ];
}

/** A stack of flat stones. */
const stones = (d, x, z) => [[0.3, 0.08], [0.23, 0.23], [0.15, 0.35]].map(([r, y], i) => blob({
  c: [x + i * 0.03, FLOOR + y, z], r: [r, 0.09, r * 0.85], seg: d.mid,
}, soft(i % 2 ? '#d5d2c8' : '#aeb3b5')));

function props(cols, rows, d, visit) {
  const w = cols / 2;
  const h = rows / 2;
  const parts = [
    ...atChest(cols, rows, boat(d)),
    ...byVisit(visit,
      () => lifeRing(d, -w - 0.82, -h + 0.45),
      () => lantern(d, -w - 0.82, -h + 0.45)),
    ...byVisit(visit,
      () => bucket(d, w + 0.82, -0.6, SUN),
      () => stones(d, w + 0.85, -0.6)),
    // Three things with room around them: beside the mat on a wide screen, above it on a tall one.
    ...surprise('blub', 'hop', fish(d, -w - 1.6, 0.35)),
    ...byVisit(visit,
      () => surprise('rustle', 'wobble', paperBoat(0.15, -h - 1.45)),
      () => [...surprise('click', 'wobble', lantern(d, 0.15, -h - 1.45)), notched(0.15, -h - 1.45, 0.5, 0.6, 5.6, '#2f8f57', 1)]),
    ...dragonfly(d, w + 1.6, -h + 0.9),
    ...reeds(d, -1.75, -h - 1.55, 0.8),
    ...reeds(d, 1.8, -h - 1.6, 0.7),
  ];
  if (d.level > 0) {
    parts.push(
      ...reeds(d, -w - 1.7, -h - 1),
      ...reeds(d, w + 1.8, -h - 0.2, 1.1),
      ...reeds(d, -w - 1.9, 1.4, 0.9),
      ...reeds(d, w + 2.1, h - 1.2, 0.8),
      ...reeds(d, -w - 2.3, h + 1.7, 0.9),
      ...reeds(d, 2.9, -h - 1.9, 1.2),
      ...reeds(d, -3.2, -h - 2.2),
      ...ball(d, w + 2.7, -h + 0.9, 0.3, PINK),
      ...paperBoat(-w - 2.7, -h + 1.6),
      stones(d, w + 2.6, h + 1.3),
      stones(d, -w - 3.3, -0.8),
    );
  }
  return parts.flat();
}

export default createRoom({
  background: 0x3c9fbd,
  mat: ['#fff6df', '#cdeee4'],
  base: '#1f7488',
  ground,
  props,
  outdoor: true,
  life: 'pond',
});
