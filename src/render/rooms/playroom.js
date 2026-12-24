/**
 * @file The playroom: a plank floor with a rug, the play mat, the open toy chest
 * below it and a few toys lying around.
 */

import { blob, box, cyl, ring, slab, soft } from '../engine/geo.js';
import { GOLD as SUN } from '../toys/palette.js';
import { atChest, byVisit, createRoom, FLOOR, plank, walls } from './kit.js';
import { surprise } from './surprise.js';

const PLANKS = ['#f2d9a9', '#eccf9b', '#f5e0b4'];
const WOOD = soft('#c28d5d');
const GOLD = soft(SUN);
const CORAL = soft('#ff6f61');
const BLUE = soft('#3a86ff');
const LILAC = soft('#b79ced');
const TEAL = soft('#2ec4b6');

/** A flat oval on the floor, its top `up` above it. */
function oval(rx, rz, up, colour) {
  return cyl({ c: [0, 0, 0], r: 1, len: 0.02, sides: 40 }, colour).scale(rx, 1, rz).translate(0, FLOOR + up - 0.01, 0.1);
}

/**
 * The round rug under Pip on the start screen. The one under the mat is as warm
 * as the floor and the wall, and with no mat on it the room would be all one colour.
 */
function carpet() {
  const dots = Array.from({ length: 18 }, (_, i) => {
    const turn = (i / 18) * Math.PI * 2;
    return cyl({ c: [Math.cos(turn) * 2.3, FLOOR + 0.05, 0.1 + Math.sin(turn) * 1.95], r: 0.11, len: 0.02, sides: 10 }, '#ffe08a');
  });
  return [oval(2.8, 2.45, 0.02, '#8f7bd0'), oval(2.55, 2.2, 0.03, '#fff3dc'), oval(2.42, 2.08, 0.04, '#b4a2ea'), ...dots];
}

/**
 * Planks of the floor and the rug that peeks out around the mat.
 * @param {import('./around.js').Stage} [stage]
 */
function ground(cols, rows, stage) {
  const parts = [];
  for (let i = -12; i <= 12; i++) {
    parts.push(plank(i * 1.3, 1.27, PLANKS[(i + 12) % PLANKS.length]));
  }
  parts.push(slab({ c: [0, FLOOR - 0.12, 0], size: [32, 0.2, 40] }, '#d9b98a'));
  if (stage) return [...parts, ...carpet()];
  parts.push(box({ c: [0, FLOOR, 0.5], size: [cols + 2.6, 0.06, rows + 3.6], radius: 0.03, detail: { box: 1 } }, '#f7b7a3'));
  parts.push(box({ c: [0, FLOOR + 0.015, 0.5], size: [cols + 2.1, 0.06, rows + 3.1], radius: 0.03, detail: { box: 1 } }, '#fbd3bd'));
  return parts;
}

/** The open toy chest, around its own origin on the floor. */
function chest(d) {
  const inside = soft('#996a3f');
  const trim = (z) => box({ c: [0, 0.59, z], size: [2, 0.1, 0.15], radius: 0.045, detail: d }, GOLD);
  return [
    box({ c: [0, 0.04, 0], size: [1.84, 0.08, 0.94], radius: 0.035, detail: d }, inside),
    ...walls(d, WOOD),
    trim(0.47),
    trim(-0.47),
    box({ c: [0, 0.36, 0.54], size: [0.28, 0.26, 0.08], radius: 0.035, detail: d }, GOLD),
    blob({ c: [-0.46, 0.33, 0.02], r: [0.28, 0.28, 0.28], seg: d.big }, BLUE),
    blob({ c: [0.38, 0.3, -0.05], r: [0.24, 0.24, 0.24], seg: d.big }, CORAL),
    box({ c: [0, 0.22, 0.05], size: [0.34, 0.34, 0.34], radius: 0.06, rot: [0.2, 0.5, 0.15], detail: d }, TEAL),
  ];
}

/** A wooden block with a round sticker on top. */
function block(d, x, z, colour, turn, size = 0.52, y = FLOOR) {
  return [
    box({ c: [x, y + size / 2, z], size: [size, size, size], radius: size * 0.16, rot: null, detail: d }, colour),
    cyl({ c: [x, y + size + 0.004, z], r: size * 0.22, len: 0.02, sides: d.sides, rot: [0, turn, 0] }, '#fff6de'),
  ];
}

/** Rings stacked on a peg. */
function stacker(d, x, z) {
  const colours = [CORAL, GOLD, TEAL, LILAC];
  return [
    cyl({ c: [x, FLOOR + 0.45, z], r: 0.07, len: 0.9, sides: d.sides }, WOOD),
    ...colours.map((colour, i) => ring({
      c: [x, FLOOR + 0.12 + i * 0.19, z], radius: 0.34 - i * 0.055, tube: 0.11, rot: [Math.PI / 2, 0, 0], seg: d.ring,
    }, colour)),
    blob({ c: [x, FLOOR + 0.94, z], r: [0.13, 0.13, 0.13], seg: d.mid }, BLUE),
  ];
}

/** A crayon lying on the floor. */
function crayon(d, x, z, turn, colour) {
  const along = (distance) => [x + Math.cos(turn) * distance, FLOOR + 0.09, z - Math.sin(turn) * distance];
  const rot = [0, turn, -Math.PI / 2];
  return [
    cyl({ c: along(0), r: 0.09, len: 0.9, sides: d.sides, rot }, colour),
    cyl({ c: along(0.55), r: 0.09, top: 0.012, len: 0.2, sides: d.sides, rot }, '#fff1d6'),
    cyl({ c: along(0), r: 0.096, len: 0.34, sides: d.sides, rot }, '#fff1d6'),
  ];
}

function ball(d, x, z, radius) {
  return [
    blob({ c: [x, FLOOR + radius, z], r: [radius, radius, radius], seg: d.big }, CORAL),
    ring({ c: [x, FLOOR + radius, z], radius, tube: radius * 0.1, rot: [Math.PI / 2, 0.3, 0], seg: d.ring }, '#fff6de'),
  ];
}

function props(cols, rows, d, visit) {
  const w = cols / 2;
  const h = rows / 2;
  const parts = [
    ...atChest(cols, rows, chest(d)),
    // Three places beside the mat, with other things when the child comes back.
    ...byVisit(visit,
      () => surprise('knock', 'hop', block(d, -w - 0.85, -h + 0.3, CORAL, 0.4)),
      () => surprise('boing', 'hop', ball(d, -w - 0.9, -h + 0.4, 0.34)),
      () => surprise('ding', 'wobble', stacker(d, -w - 0.95, -h + 0.4))),
    ...byVisit(visit,
      () => surprise('squeak', 'spin', block(d, w + 0.9, -0.8, LILAC, -0.3)),
      () => surprise('ding', 'wobble', stacker(d, w + 0.95, -0.7)),
      () => surprise('boing', 'hop', ball(d, w + 0.9, -0.8, 0.36))),
    ...byVisit(visit,
      () => surprise('click', 'shake', block(d, -w - 0.95, h - 0.9, GOLD, 0.8)),
      () => surprise('rustle', 'shake', [crayon(d, -w - 0.8, h - 1.2, 1.9, BLUE), crayon(d, -w - 1.05, h - 1, 1.5, CORAL)]),
      () => surprise('boing', 'hop', ball(d, -w - 0.9, h - 1, 0.3))),
  ];
  if (d.level > 0) {
    // Further out: seen mostly when the screen is wide.
    parts.push(
      ...stacker(d, -w - 2.1, -0.6),
      ...stacker(d, w + 1.9, h - 0.2),
      ...ball(d, w + 1.5, -h - 0.2, 0.42),
      ...ball(d, -w - 2.5, h + 1.1, 0.34),
      ...block(d, -w - 1.9, -h - 0.9, TEAL, 0.2, 0.62),
      ...block(d, -w - 1.9, -h - 0.9, BLUE, 1.1, 0.44, FLOOR + 0.62),
      ...block(d, w + 2.8, 0.9, TEAL, 0.5),
      ...crayon(d, w + 2.4, -h + 1.2, 1.9, BLUE),
      ...crayon(d, w + 2.85, -h + 1.4, 1.6, CORAL),
      ...crayon(d, -w - 1.6, h - 2.4, -1.2, TEAL),
      ...crayon(d, -w - 0.5, -h - 1.2, 0.25, LILAC),
    );
  }
  return parts;
}

export default createRoom({
  background: 0xf2d9a9,
  mat: ['#fbeed3', '#f4e0b9'],
  base: '#2ea79b',
  ground,
  props,
});
