/**
 * @file A mat in small, as a child chooses it (docs/fun-plan.md, F4): a flat
 * drawing from the level data, not a render. Tiles, dark squares for toys, round
 * purple ones for sleepers, long ones for trains; a missing tile stays away, so
 * the shape of the mat shows. Beside it one to three dots, for how far a child
 * has to look ahead.
 */

import './mini-mat.css';
import { t } from '../../i18n/index.js';

/** @internal Kinds that cover two tiles. A test holds this to `lengthOf` of core/toys.js. */
export const LONG_KINDS = Object.freeze(['train']);

const STEP = { R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1] };
/** One tile is 10 units; a toy leaves this much of its tile free on each side. */
const TILE = 10;
const GAP = 1.5;

function svg(tag, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node;
}

/** A toy as one shape over its tiles: `at` is the rear one. */
function toyShape({ kind, at, dir, sleep }) {
  const [dx, dy] = LONG_KINDS.includes(kind) ? STEP[dir] : [0, 0];
  const [x, y] = [Math.min(at[0], at[0] + dx), Math.min(at[1], at[1] + dy)];
  return svg('rect', {
    class: sleep ? 'mini-mat-sleeper' : 'mini-mat-toy',
    x: x * TILE + GAP,
    y: y * TILE + GAP,
    width: (1 + Math.abs(dx)) * TILE - 2 * GAP,
    height: (1 + Math.abs(dy)) * TILE - 2 * GAP,
    rx: sleep ? TILE / 2 - GAP : 1.5,
  });
}

/** The picture of the mat, without the dots. @param {import('../../contracts.js').Level} level */
export function drawMat({ cols, rows, toys, holes = [] }) {
  const picture = svg('svg', { class: 'mini-mat-picture', viewBox: `0 0 ${cols * TILE} ${rows * TILE}`, 'aria-hidden': 'true', focusable: 'false' });
  const missing = new Set(holes.map(String));
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (missing.has(String([col, row]))) continue;
      picture.append(svg('rect', { class: 'mini-mat-tile', x: col * TILE + 0.3, y: row * TILE + 0.3, width: TILE - 0.6, height: TILE - 0.6 }));
    }
  }
  picture.append(...toys.map(toyShape));
  return picture;
}

/** One to three filled dots out of three. */
function drawDots(filled) {
  const dots = svg('svg', { class: 'mini-mat-dots', viewBox: '0 0 8 28', 'aria-hidden': 'true', focusable: 'false' });
  dots.append(...[0, 1, 2].map((i) => svg('circle', { class: i < filled ? 'is-filled' : '', cx: 4, cy: 24 - i * 10, r: 3 })));
  return dots;
}

/**
 * The picture with its dots beside it. It says nothing to a screen reader: the
 * button around it gets `matName`.
 *
 * @param {import('../../contracts.js').Level} level
 * @returns {HTMLElement}
 */
export function miniMat(level) {
  const node = document.createElement('span');
  node.className = 'mini-mat';
  node.append(drawMat(level), drawDots(level.dots));
  return node;
}

/** "Easy", "Thinking" or "Tricky". @param {import('../../contracts.js').Level} level */
export const dotsWord = (level) => t(`base.dots.${level.dots}`);

/** The name of a mat for a screen reader. @param {import('../../contracts.js').Level} level */
export const matName = (level) => t('base.mat', { n: level.id, dots: dotsWord(level) });
