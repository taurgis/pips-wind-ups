/**
 * @file The playroom: a plank floor with a rug, the play mat, the open toy chest
 * below it and a few toys lying around. Two meshes: what lies flat (`ground`)
 * and what stands on it (`props`, with shadow and ink line).
 */

import { Group, Mesh } from 'three';
import { blob, box, cyl, DETAIL, merge, ring, slab, soft } from '../engine/geo.js';
import { plainMaterial, sceneInk } from '../engine/materials.js';

const FLOOR = -0.3;
const PLANKS = ['#f2d9a9', '#eccf9b', '#f5e0b4'];
const TILES = ['#a6e0c5', '#86d3b6'];
const WOOD = soft('#c28d5d');
const GOLD = soft('#ffc53d');
const CORAL = soft('#ff6f61');
const BLUE = soft('#3a86ff');
const LILAC = soft('#b79ced');
const TEAL = soft('#2ec4b6');

/** Planks of the floor, a rug and the tiles of the mat. */
function ground(cols, rows) {
  const parts = [];
  for (let i = -12; i <= 12; i++) {
    parts.push(slab({ c: [i * 1.3, FLOOR - 0.1, 0], size: [1.27, 0.2, 40] }, PLANKS[(i + 12) % PLANKS.length]));
  }
  parts.push(slab({ c: [0, FLOOR - 0.12, 0], size: [32, 0.2, 40] }, '#d9b98a'));
  // The rug peeks out around the mat.
  parts.push(box({ c: [0, FLOOR, 0.5], size: [cols + 2.6, 0.06, rows + 3.6], radius: 0.03, detail: { box: 1 } }, '#f7b7a3'));
  parts.push(box({ c: [0, FLOOR + 0.015, 0.5], size: [cols + 2.1, 0.06, rows + 3.1], radius: 0.03, detail: { box: 1 } }, '#fbd3bd'));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c - (cols - 1) / 2;
      const z = r - (rows - 1) / 2;
      parts.push(slab({ c: [x, -0.03, z], size: [0.95, 0.06, 0.95] }, TILES[(r + c) % 2]));
    }
  }
  return merge(parts);
}

/** The open toy chest, around its own origin on the floor. */
function chest(d) {
  const inside = soft('#996a3f');
  const wall = (c, size) => box({ c, size, radius: 0.055, detail: d }, WOOD);
  const trim = (z) => box({ c: [0, 0.59, z], size: [2, 0.1, 0.15], radius: 0.045, detail: d }, GOLD);
  return [
    box({ c: [0, 0.04, 0], size: [1.84, 0.08, 0.94], radius: 0.035, detail: d }, inside),
    wall([0, 0.31, 0.46], [1.9, 0.56, 0.13]),
    wall([0, 0.31, -0.46], [1.9, 0.56, 0.13]),
    wall([-0.9, 0.31, 0], [0.13, 0.56, 0.96]),
    wall([0.9, 0.31, 0], [0.13, 0.56, 0.96]),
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

function props(cols, rows, d) {
  const w = cols / 2;
  const h = rows / 2;
  const toys = chest(d).map((geometry) => geometry.translate(SPOTS.chest[0], FLOOR, h + SPOTS.chest[1]));
  const parts = [
    box({ c: [0, -0.17, 0], size: [cols + 0.5, 0.3, rows + 0.5], radius: 0.14, detail: d }, soft('#2ea79b')),
    ...toys,
    ...block(d, -w - 0.85, -h + 0.3, CORAL, 0.4),
    ...block(d, w + 0.9, -0.8, LILAC, -0.3),
    ...block(d, -w - 0.95, h - 0.9, GOLD, 0.8),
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
  return merge(parts);
}

/** Where the chest and Pip stand: x, and z counted from the lower edge of the mat. */
const SPOTS = { chest: [0.9, 1.3], pip: [-1.3, 1.45] };

/** @type {import('../../contracts.js').Room & { anchors: Function }} */
const playroom = {
  background: 0xf2d9a9,

  build(cols, rows, preset) {
    // The room stands still behind the toys, so High needs no finer room.
    // Its big flat boxes stay true boxes even on Battery saver.
    const d = preset === 'saver' ? { ...DETAIL.saver, box: 1 } : DETAIL.balanced;
    const floor = new Mesh(ground(cols, rows), plainMaterial);
    floor.name = 'ground';
    floor.receiveShadow = true;

    const standing = new Mesh(props(cols, rows, d), plainMaterial);
    standing.name = 'props';
    standing.castShadow = true;
    standing.receiveShadow = true;
    const ink = new Mesh(standing.geometry, sceneInk);
    ink.name = 'props ink';
    ink.userData.ink = true;
    standing.add(ink);

    const group = new Group();
    group.add(floor, standing);
    return group;
  },

  /**
   * Places for the board and the camera. `chest` and `pip` are on the floor,
   * `mouth` is where a toy drops into the chest, and `bounds` is what the camera
   * keeps in view.
   */
  anchors(cols, rows) {
    const h = rows / 2;
    return {
      chest: { x: SPOTS.chest[0], y: FLOOR, z: h + SPOTS.chest[1] },
      mouth: { x: SPOTS.chest[0], y: FLOOR + 0.55, z: h + SPOTS.chest[1] },
      pip: { x: SPOTS.pip[0], y: FLOOR, z: h + SPOTS.pip[1], turn: 0.4 },
      bounds: { minX: -cols / 2 - 0.3, maxX: cols / 2 + 0.3, minZ: -h - 0.25, maxZ: h + 1.95, maxY: 0.9 },
    };
  },
};

export default playroom;
