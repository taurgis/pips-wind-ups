/**
 * @file The light through the window of the room behind Pip: a soft beam in the air and its patch on the
 * floor, both drawn once with the room (backdrop.js), and dust that drifts in it. By day it is warm, in the
 * morning rosy, and at night it is the blue of the moon. A room without a window has none.
 */

import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial } from 'three';
import { createMotes } from 'pips-engine/look/motes.js';
import { createShafts } from 'pips-engine/look/shafts.js';
import { FLOOR } from '../rooms/anchors.js';
import { WALL } from '../land/wall-shapes.js';

/** @typedef {{ x: number, z: number, wide: number, aside: number, deep: number }} Spot */

/** The colour of the light and how much of it there is: on the floor, in the air and on the dust.
 *  @internal */
export const LIGHT = Object.freeze({
  day: Object.freeze({ colour: '#ffdf9a', patch: 0.38, beam: 0.15, dust: '#fff6d8' }),
  morning: Object.freeze({ colour: '#ffc4a4', patch: 0.3, beam: 0.13, dust: '#ffe6da' }),
  night: Object.freeze({ colour: '#8fb0ff', patch: 0.3, beam: 0.11, dust: '#cfe0ff' }),
});
/** The round window is the attic's, over a dark red rug: there light turns pink, so its patch is fainter and
 *  warmer by day and a weak blue by night. */
const ROUND = Object.freeze({
  day: Object.freeze({ colour: '#ffc400', patch: 0.2 }),
  morning: Object.freeze({ colour: '#ffb414', patch: 0.17 }),
  night: Object.freeze({ colour: '#48a8e0', patch: 0.17 }),
});

/**
 * Where the patch lies, in the room's units: the near left corner, how wide the window is thrown, and how
 * far its top lands to the right and to the front. Pip sits at 0, so this is beside and before him, where
 * he hides none of it. On a wide canvas there is floor to spare, and it runs on over the edge of the rug.
 * @internal
 * @type {Readonly<{ tall: Spot, wide: Spot }>}
 */
export const SPOT = Object.freeze({
  tall: Object.freeze({ x: 0.05, z: 0.55, wide: 0.85, aside: 0.45, deep: 1.5 }),
  wide: Object.freeze({ x: 0.15, z: 0.5, wide: 1.15, aside: 0.6, deep: 2.4 }),
});
/** By day the beam shows a little more on a wide canvas, where there is wall between the window and Pip. */
const WIDE_BEAM = 1.35;
/** Just over the floor and the rug. */
const LIES = FLOOR + 0.08;
/** Where the window has its bars, as a part of its width and height, and how thick they are. */
const BARS = Object.freeze({ x: 0.5, y: 0.59, wide: 0.07 });
/** The soft rim of a pane, as a part of its size. */
const SOFT = 0.16;

/** Where the light of a point of the window lands on the floor: its bottom nearest the wall.
 *  @param {{ at: number[] }} window @param {number} x @param {number} y @param {Spot} [spot]
 *  @internal */
export function lands(window, x, y, spot = SPOT.tall) {
  const [x0, y0, x1, y1] = window.at;
  const [across, up] = [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)];
  return [spot.x + spot.wide * across + spot.aside * up, LIES, spot.z + spot.deep * up];
}

/** The panes of a window as `[x0, y0, x1, y1]`; a round one is one disc.
 *  @param {{ at: number[], round: boolean }} window @returns {any[]} */
function panes({ at: [x0, y0, x1, y1], round }) {
  if (round) return [[x0, y0, x1, y1]];
  const columns = [[x0, x0 + (x1 - x0) * BARS.x - BARS.wide / 2], [x0 + (x1 - x0) * BARS.x + BARS.wide / 2, x1]];
  const rows = [[y0, y0 + (y1 - y0) * BARS.y - BARS.wide / 2], [y0 + (y1 - y0) * BARS.y + BARS.wide / 2, y1]];
  return columns.flatMap(([a, b]) => rows.map(([c, d]) => [a, c, b, d]));
}

/** A pane thrown on the floor: a grid of 4 by 4 corners, or a fan for a round one, faint at its rim. */
function patch(into, window, pane, alpha, spot) {
  const [x0, y0, x1, y1] = pane;
  const { round } = window;
  const first = into.position.length / 3;
  const put = (u, v, a) => {
    into.position.push(...lands(window, x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, spot));
    into.alpha.push(a * alpha);
  };
  if (round) {
    // The four quarters between the bars of its cross, each faint at its rim and at the bars.
    const steps = 6;
    const gap = BARS.wide;
    for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const base = into.position.length / 3;
      const at = (r, k) => [0.5 + sx * (gap + Math.cos((k / steps) * Math.PI / 2) * r), 0.5 + sy * (gap + Math.sin((k / steps) * Math.PI / 2) * r)];
      put(...at(0.13, 3), 1);
      for (const [r, a] of [[0.36 - gap, 1], [0.5 - gap, 0]]) for (let k = 0; k <= steps; k++) put(...at(r, k), a);
      put(...at(0, 0), 0.6);
      const corner = base + 1 + 2 * (steps + 1);
      for (let k = 0; k < steps; k++) {
        const [a, b, c, d] = [base + 1 + k, base + 2 + k, base + 1 + steps + 1 + k, base + steps + 3 + k];
        into.index.push(base, a, b, a, c, d, a, d, b);
      }
      into.index.push(corner, base + 1, base, corner, base, base + 1 + steps);
    }
    return;
  }
  const stops = [0, SOFT, 1 - SOFT, 1];
  for (const v of stops) for (const u of stops) put(u, v, u % 1 && v % 1 ? 1 : 0);
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      const a = first + row * 4 + column;
      into.index.push(a, a + 1, a + 5, a, a + 5, a + 4);
    }
  }
}

/** The beam from the window to its patch: the engine's shafts, laid over from upright to aslant. */
function beam(into, window, alpha, spot) {
  const { at: [x0, y0, x1, y1], round } = window;
  const wide = x1 - x0;
  const middles = round ? [(x0 + x1) / 2] : [x0 + wide * 0.25, x0 + wide * 0.75];
  const top = y1 - 0.08;
  const list = middles.map((x) => [x, wide * (round ? 0.7 : 0.4), 0, 1]);
  const made = createShafts({ list, top: 1, low: 0, spread: 1.4, alpha });
  const { position, color } = /** @type {any} */ (made.mesh.geometry.attributes);
  const first = into.position.length / 3;
  const [footX, footY, footZ] = lands(window, (x0 + x1) / 2, (y0 + y1) / 2, spot);
  const across = footX - (x0 + x1) / 2;
  for (let i = 0; i < position.count; i++) {
    const up = position.getY(i);
    // Upright the shaft runs from 0 at its foot to 1 at its top.
    into.position.push(position.getX(i) + across * (1 - up), footY + (top - footY) * up, footZ + (WALL + 0.14 - footZ) * up);
    into.alpha.push(color.getW(i));
  }
  for (const i of made.mesh.geometry.index.array) into.index.push(first + i);
  made.dispose();
}

/** Patch and beam as one geometry, in the room's units.
 *  @param {any} window @param {{ colour: string, patch: number, beam: number }} light @param {Spot} [spot]
 *  @internal */
export function lightGeometry(window, { colour, patch: on, beam: air }, spot = SPOT.tall) {
  const into = { position: [], alpha: [], index: [] };
  for (const pane of panes(window)) patch(into, window, pane, on, spot);
  beam(into, window, air, spot);
  const tint = new Color(colour);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(into.position), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(into.alpha.flatMap((a) => [tint.r, tint.g, tint.b, a])), 4));
  geometry.setIndex(into.index);
  return geometry;
}

/**
 * @param {import('../land/wall-shapes.js').Drawing['windows'][number]} window
 * @param {'day'|'evening'|'morning'} hour
 * @param {boolean} tall how the canvas lies
 */
export function createWindowLight(window, hour, tall) {
  const when = window.night ? 'night' : hour === 'morning' ? 'morning' : 'day';
  const own = window.round ? { ...LIGHT[when], ...ROUND[when] } : LIGHT[when];
  const light = tall || window.night ? own : { ...own, beam: own.beam * WIDE_BEAM };
  const material = new MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide, blending: AdditiveBlending,
  });
  const still = new Mesh(lightGeometry(window, light, tall ? SPOT.tall : SPOT.wide), material);
  still.name = 'window light';
  const [x0, , x1, y1] = window.at;
  const motes = createMotes({
    count: 30, box: [[x0, x1 + 1], [FLOOR + 0.25, y1], [WALL + 0.4, -0.5]], size: 0.017, colour: light.dust, alpha: 0.95,
    add: true, blink: 0.7, drift: 0.3, seed: 7,
  });
  return {
    /** Drawn once, with the room. */
    still,
    /** Drawn in every picture. */
    air: motes.mesh,
    /** @param {number} time seconds @param {boolean} calm */
    update: (time, calm) => motes.update(time, { calm }),
    dispose() {
      still.removeFromParent();
      still.geometry.dispose();
      material.dispose();
      motes.dispose();
    },
  };
}
