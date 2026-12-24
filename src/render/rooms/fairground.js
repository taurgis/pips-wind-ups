/**
 * @file The fairground: a floor of red and cream rays like the roof of a
 * merry-go-round, a blue cloth with lights under the mat, flags along the far
 * side and a striped stall box where the toys end up. The smile is a dog made of
 * one long balloon.
 */

import { BufferAttribute, BufferGeometry } from 'three';
import { blob, box, cyl, paint, ring, slab, soft } from '../engine/geo.js';
import { ball, candle, disc } from './bits.js';
import { atChest, byVisit, createRoom, FLOOR, flat, walls } from './kit.js';
import { surprise } from './surprise.js';

const RED = soft('#e5433d');
const WHITE = soft('#fdfaf3');
const GOLD = soft('#ffc53d');
const BLUE = soft('#3a86ff');
const TEAL = soft('#2ec4b6');
const PINK = soft('#ff8fb5');
const LILAC = soft('#a98ae8');
const GREEN = soft('#6bbf59');
const WOOD = soft('#b5793f');
const TIN = soft('#b8c6d6');
const DARK = '#27314d';

/** Rays from the middle of the mat, every other one painted, as flat triangles. */
function rays(count) {
  const points = [];
  const up = [];
  for (let i = 0; i < count; i += 2) {
    const corner = (k) => {
      const a = (k / count) * Math.PI * 2 + 0.13;
      points.push(Math.cos(a) * 22, FLOOR + 0.004, 0.5 - Math.sin(a) * 22);
      up.push(0, 1, 0);
    };
    points.push(0, FLOOR + 0.004, 0.5);
    up.push(0, 1, 0);
    corner(i);
    corner(i + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(up), 3));
  geometry.setIndex([...Array(points.length / 3).keys()]);
  return paint(geometry, '#e8605a');
}

/** A blue cloth with a row of lights around it. */
function cloth(cols, rows) {
  const width = cols + 2.3;
  const depth = rows + 3.4;
  const parts = [
    flat(0, 0.5, width + 0.16, depth + 0.16, '#ffc53d', 1),
    flat(0, 0.5, width, depth, '#2c4a93', 2),
    flat(0, 0.5, width - 1.1, depth - 1.1, '#6fa8e8', 3),
    flat(0, 0.5, width - 1.24, depth - 1.24, '#345aa8', 4),
  ];
  const light = (x, z, i) => parts.push(disc(x, z, 0.13, i % 2 ? '#fff6c8' : '#ffc53d', 5, 8));
  const across = Math.round((width - 0.56) / 0.52);
  const along = Math.round((depth - 0.56) / 0.52);
  for (let i = 0; i <= across; i++) {
    const x = (i / across - 0.5) * (width - 0.56);
    light(x, 0.5 - depth / 2 + 0.28, i);
    light(x, 0.5 + depth / 2 - 0.28, i);
  }
  for (let j = 1; j < along; j++) {
    const z = 0.5 + (j / along - 0.5) * (depth - 0.56);
    light(-width / 2 + 0.28, z, j);
    light(width / 2 - 0.28, z, j);
  }
  return parts;
}

/**
 * On the start screen with the screen on its side the name stands over the far
 * rays, too red to read it on. There a pale path runs past.
 */
const path = () => slab({ c: [0, FLOOR - 0.02, -10], size: [32, 0.1, 10.4] }, '#fbe7bd');

/** @param {import('./around.js').Stage} [stage] */
function ground(cols, rows, stage) {
  const w = cols / 2;
  const h = rows / 2;
  // Dropped tickets.
  const tickets = [[w + 1.9, 1.8, 0.4], [-w - 2, -h + 1.8, 1.1], [-2.3, h + 3, 0.2], [2.6, h + 2.9, 2.2], [w + 2.8, -h + 0.9, 1.6]];
  // The top layer first: what it covers is then never painted.
  return [
    slab({ c: [0, FLOOR - 0.13, 0], size: [32, 0.2, 40] }, '#ffe7b4'),
    rays(28),
    ...cloth(cols, rows),
    ...tickets.flatMap(([x, z, turn]) => [flat(x, z, 0.6, 0.32, '#6fd3c4', 2, turn), flat(x, z, 0.38, 0.16, '#fdfaf3', 3, turn)]),
    ...(stage && !stage.tall ? [path()] : []),
  ].reverse();
}

/** A striped stall box, around its own origin on the floor. */
function stallBox(d) {
  return [
    box({ c: [0, 0.05, 0], size: [1.84, 0.1, 0.94], radius: 0.045, detail: d }, soft('#f6e3bf')),
    ...walls(d, TEAL),
    ...[-0.68, -0.34, 0, 0.34, 0.68].map((x) => slab({ c: [x, 0.31, 0.535], size: [0.17, 0.52, 0.02] }, WHITE)),
    ...[0.46, -0.46].map((z) => box({ c: [0, 0.61, z], size: [2.02, 0.1, 0.18], radius: 0.04, detail: d }, GOLD)),
    ...[-0.92, 0.92].map((x) => box({ c: [x, 0.61, 0], size: [0.18, 0.1, 0.78], radius: 0.04, detail: d }, GOLD)),
    ...[-0.92, 0.92].flatMap((x) => [
      blob({ c: [x, 0.74, 0.46], r: [0.11, 0.11, 0.11], seg: d.small }, RED),
      blob({ c: [x, 0.74, -0.46], r: [0.11, 0.11, 0.11], seg: d.small }, RED),
    ]),
  ];
}

/** A balloon: its knot and its string down to `foot`. */
function balloon(d, x, y, z, colour, foot) {
  const dx = x - foot[0];
  const dy = y - 0.32 - foot[1];
  return [
    blob({ c: [x, y, z], r: [0.27, 0.32, 0.25], seg: d.big }, colour),
    blob({ c: [x, y - 0.33, z], r: [0.06, 0.05, 0.06], seg: d.tiny }, colour),
    slab({
      c: [foot[0] + dx / 2, foot[1] + dy / 2, z], size: [0.018, Math.hypot(dx, dy), 0.018], rot: [0, 0, -Math.atan2(dx, dy)],
    }, DARK),
  ];
}

/** Three balloons tied to a weight. */
function balloons(d, x, z, colours) {
  const foot = [x, FLOOR + 0.18];
  return [
    box({ c: [x, FLOOR + 0.1, z], size: [0.36, 0.2, 0.3], radius: 0.07, detail: d }, GOLD),
    ...balloon(d, x - 0.3, FLOOR + 1.12, z, colours[0], foot),
    ...balloon(d, x + 0.28, FLOOR + 1.22, z - 0.08, colours[1], foot),
    ...balloon(d, x + 0.02, FLOOR + 1.6, z + 0.04, colours[2], foot),
  ];
}

/** A dog of one long balloon, sausage by sausage, facing the child. */
function balloonDog(d, x, z, colour) {
  const sausage = (c, r, rot = null) => blob({ c: [x + c[0], FLOOR + c[1], z + c[2]], r, seg: d.mid, rot }, colour);
  return [
    ...[-1, 1].flatMap((s) => [
      sausage([s * 0.24, 0.24, 0.22], [0.11, 0.25, 0.11], [0, 0, s * 0.2]),
      sausage([s * 0.22, 0.22, -0.34], [0.1, 0.23, 0.1]),
      sausage([s * 0.26, 1.12, 0.14], [0.11, 0.27, 0.1], [0, 0, -s * 0.55]),
    ]),
    sausage([0, 0.5, -0.06], [0.17, 0.16, 0.38]),
    sausage([0, 0.64, 0.24], [0.14, 0.24, 0.14], [0.3, 0, 0]),
    sausage([0, 0.9, 0.3], [0.2, 0.18, 0.2]),
    sausage([0, 0.83, 0.5], [0.12, 0.11, 0.19]),
    sausage([0, 0.72, -0.5], [0.09, 0.24, 0.09], [-0.7, 0, 0]),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.09, FLOOR + 0.98, z + 0.48], r: [0.04, 0.05, 0.03], seg: d.tiny }, DARK)),
    blob({ c: [x, FLOOR + 0.86, z + 0.69], r: [0.05, 0.045, 0.035], seg: d.tiny }, DARK),
  ];
}

/** Candy floss on its stick, in a holder. */
function floss(d, x, z, colour) {
  return [
    cyl({ c: [x, FLOOR + 0.16, z], r: 0.3, top: 0.22, len: 0.32, sides: d.sides + 4 }, BLUE),
    cyl({ c: [x, FLOOR + 0.6, z], r: 0.035, len: 0.66, sides: 6 }, WHITE),
    blob({ c: [x, FLOOR + 1.08, z], r: [0.36, 0.32, 0.32], seg: d.big }, colour),
    ...[[-0.24, 0.92, 0.08], [0.26, 1.0, 0.04], [0.04, 1.36, 0], [-0.18, 1.26, 0.1]].map(
      ([dx, y, dz]) => blob({ c: [x + dx, FLOOR + y, z + dz], r: [0.18, 0.17, 0.17], seg: d.small }, colour),
    ),
  ];
}

function popcorn(d, x, z) {
  const puffs = [[-0.14, 0.66, 0.08], [0.1, 0.7, 0.1], [0, 0.78, -0.06], [0.17, 0.62, -0.1], [-0.17, 0.66, -0.1]];
  return [
    cyl({ c: [x, FLOOR + 0.3, z], r: 0.21, top: 0.34, len: 0.6, sides: 4, rot: [0, Math.PI / 4, 0] }, RED),
    ...[-0.12, 0.12].map((dx) => slab({ c: [x + dx, FLOOR + 0.3, z + 0.205], size: [0.09, 0.56, 0.02], rot: [0.15, 0, 0] }, WHITE)),
    ...puffs.map(([dx, y, dz]) => blob({ c: [x + dx, FLOOR + y, z + dz], r: [0.13, 0.11, 0.13], seg: d.small }, soft('#ffedb0'))),
  ];
}

/** Tins to throw at, stacked. */
const tins = (d, x, z) => [[-0.2, 0.16], [0.2, 0.16], [0, 0.48]].flatMap(([dx, y]) => [
  cyl({ c: [x + dx, FLOOR + y, z], r: 0.17, len: 0.3, sides: d.sides + 2 }, TIN),
  cyl({ c: [x + dx, FLOOR + y, z], r: 0.175, len: 0.12, sides: d.sides + 2 }, RED),
]);

/** A paper lantern on a stick. */
const lantern = (d, x, z, colour) => [
  cyl({ c: [x, FLOOR + 0.3, z], r: 0.035, len: 0.6, sides: 6 }, WOOD),
  blob({ c: [x, FLOOR + 0.82, z], r: [0.27, 0.25, 0.27], seg: d.big }, colour),
  ...[0.58, 1.06].map((y) => cyl({ c: [x, FLOOR + y, z], r: 0.13, len: 0.07, sides: d.sides }, DARK)),
];

/** Flags on a string between two poles. */
function bunting(d, z) {
  const reach = 3.4;
  const count = 13;
  const sag = (x) => FLOOR + 1.12 + 0.28 * (x / reach) ** 2;
  const colours = [RED, GOLD, TEAL, BLUE, PINK, GREEN];
  const flags = Array.from({ length: count }, (_, i) => {
    const x = ((i + 0.5) / count - 0.5) * reach * 2;
    return [
      slab({ c: [x, sag(x) + 0.01, z], size: [0.53, 0.03, 0.03] }, DARK),
      cyl({ c: [x, sag(x) - 0.19, z], r: 0.2, top: 0, len: 0.36, sides: 3, rot: [Math.PI, 0, 0] }, colours[i % colours.length]),
    ];
  });
  return [
    ...[-reach, reach].flatMap((x) => [
      cyl({ c: [x, FLOOR + 0.74, z], r: 0.075, len: 1.48, sides: d.sides }, WHITE),
      blob({ c: [x, FLOOR + 1.55, z], r: [0.13, 0.13, 0.13], seg: d.small }, GOLD),
    ]),
    ...flags.flat(),
  ];
}

/** A striped tent, seen beyond the flags on a wide screen. */
function tent(d, x, z, colour) {
  return [
    cyl({ c: [x, FLOOR + 0.35, z], r: 0.75, len: 0.7, sides: 10 }, WHITE),
    cyl({ c: [x, FLOOR + 1.1, z], r: 0.95, top: 0, len: 0.8, sides: 10 }, colour),
    slab({ c: [x, FLOOR + 0.28, z + 0.72], size: [0.38, 0.56, 0.1] }, DARK),
    blob({ c: [x, FLOOR + 1.53, z], r: [0.09, 0.09, 0.09], seg: d.tiny }, GOLD),
  ];
}

function props(cols, rows, d, visit) {
  const w = cols / 2;
  const h = rows / 2;
  const parts = [
    ...atChest(cols, rows, stallBox(d)),
    ...byVisit(visit,
      () => popcorn(d, -w - 0.9, -h + 0.55),
      () => lantern(d, -w - 0.9, -h + 0.55, RED)),
    ...byVisit(visit,
      () => tins(d, w + 0.9, -0.5),
      () => lantern(d, w + 0.9, -0.5, GOLD)),
    ...byVisit(visit,
      () => ball(d, -w - 0.9, h - 1.2, 0.3, GREEN),
      () => popcorn(d, -w - 0.95, h - 1.2)),
    // Three things with room around them: beside the mat on a wide screen, above it on a tall one.
    ...surprise('squeak', 'wobble', balloonDog(d, -w - 1.55, 0.3, byVisit(visit, () => LILAC, () => GREEN))),
    ...surprise('rustle', 'swell', floss(d, 0.15, -h - 1.25, byVisit(visit, () => PINK, () => soft('#8fd8ff')))),
    ...surprise('boing', 'wobble', balloons(d, w + 1.65, -h + 0.9, byVisit(visit, () => [RED, BLUE, GOLD], () => [LILAC, PINK, TEAL]))),
    ...bunting(d, -h - 2.1),
  ];
  if (d.level > 0) {
    parts.push(
      ...tent(d, -w - 2.9, -h - 0.7, RED),
      ...tent(d, w + 2.9, -h - 0.5, BLUE),
      ...ball(d, w + 2.4, 1.1, 0.34, PINK),
      ...tins(d, -w - 2.85, 1.1),
      ...popcorn(d, w + 2.2, h - 0.3),
      ...floss(d, -w - 2.3, h + 1.3, LILAC),
      ...ball(d, w + 2.1, h + 2, 0.4, BLUE),
      ring({ c: [-w - 1.9, FLOOR + 0.05, -h + 0.4], radius: 0.28, tube: 0.05, rot: [Math.PI / 2, 0, 0], seg: d.ring }, TEAL),
      ring({ c: [-w - 2.3, FLOOR + 0.07, -h + 0.7], radius: 0.28, tube: 0.05, rot: [Math.PI / 2, 0.2, 0], seg: d.ring }, GOLD),
      ...candle(d, 0.2, h + 3.3),
    );
  }
  return parts;
}

export default createRoom({
  background: 0xf8b98a,
  mat: ['#fffaf0', '#fce6b4'],
  base: '#d6433c',
  ground,
  props,
  outdoor: true,
});
