/**
 * @file A toy as a flat drawing. The shelf shows it where the toy itself cannot
 * be drawn: no WebGL, or the browser took it away. It is part of the program, so
 * it never has to load.
 */

import './toy-picture.css';
import { TOY_COLOURS } from '../../shared/toy-colours.js';

const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** The two wings of the key, on a stem that ends at x, y. */
const key = (x, y) => ['gold', `M${x} ${y}v-5M${x} ${y - 5}c-2-4-9-5-9-1s7 5 9 1zM${x} ${y - 5}c2-4 9-5 9-1s-7 5-9 1z`];
const eyes = (x, y, gap) => ['ink', disc(x, y, 1.7) + disc(x + gap, y, 1.7)];

/**
 * Each kind in a box of 48 by 48, with its feet at the bottom: what it is filled
 * with, and its outline. `marks` are the middles of the spots, and where the stripes go.
 */
const DRAWINGS = {
  robot: {
    parts: [
      key(8, 20), ['steel', 'M13 38h9v7h-9zM26 38h9v7h-9z'], ['steel', 'M7 26h5v8H7zM36 26h5v8h-5z'],
      ['body', 'M11 25h26v14H11z'], ['line', 'M24 9V5'], ['pink', disc(24, 4, 2)],
      ['body', 'M15 9h18a5 5 0 0 1 5 5v8a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-8a5 5 0 0 1 5-5z'],
      ['cream', 'M17 13h17v9H17z'], eyes(22, 17, 7),
    ],
    marks: [[17, 34], [25, 30], [32, 35]],
  },
  mouse: {
    parts: [
      key(11, 24), ['line', 'M9 36c-6 0-6 6-2 7'],
      ['body', 'M9 36c0-10 8-15 17-15 9 0 16 7 16 13 0 4-3 7-8 7H16c-4 0-7-1-7-5z'], ['steel', 'M14 41h8v4h-8zM28 41h8v4h-8z'],
      ['body', disc(21, 17, 7) + disc(36, 17, 6)], ['pink', disc(21, 17, 3.2) + disc(36, 17, 2.8)],
      eyes(29, 28, 8), ['pink', disc(41, 33, 2.6)],
    ],
    marks: [[16, 33], [24, 36], [22, 28]],
  },
  train: {
    parts: [
      key(20, 14), ['body', 'M5 14h13v23H5z'], ['cream', 'M8 18h7v8H8z'], ['body', 'M18 22h18a7 7 0 0 1 7 7v8H18z'],
      ['steel', 'M29 13h8l-2 9h-4z'], ['gold', 'M3 35h42v4H3z'], ['steel', disc(12, 40, 5) + disc(25, 40, 5) + disc(37, 40, 5)], eyes(33, 28, 6),
    ],
    marks: [[11, 31], [22, 27], [28, 32]],
  },
  duck: {
    parts: [
      key(12, 23), ['body', 'M5 27c5 3 9 3 13 1 3-7 24-6 25 5 0 7-6 10-14 10H17C9 43 5 36 5 27z'],
      ['body', disc(31, 17, 10)], ['coral', 'M39 16c5-1 8 1 7 3s-4 4-8 3z'], ['line', 'M17 33c3 4 9 4 12 0'], ['ink', disc(33, 14, 1.9)],
    ],
    marks: [[12, 34], [23, 38], [34, 35]],
  },
  teapot: {
    parts: [
      key(17, 13), ['line', 'M11 24c-9-3-10 12 1 12'], ['body', 'M35 30c3-2 4-9 9-10l2 4c-4 2-5 10-10 13z'],
      ['body', 'M9 31c0-9 6-14 15-14s15 5 15 14-6 11-15 11S9 40 9 31z'], ['steel', 'M15 41h18v4H15z'],
      ['cream', 'M15 19c3-4 15-4 18 0z'], ['gold', disc(24, 13, 2.4)], eyes(23, 28, 8), ['line', 'M25 33c1.5 1.5 3 1.5 4 0'],
    ],
    marks: [[14, 32], [21, 37], [33, 35]],
  },
  ladybird: {
    parts: [
      key(20, 13), ['steel', 'M10 40h6v5h-6zM28 40h6v5h-6z'], ['steel', disc(36, 31, 8)], ['line', 'M36 24c0-4 2-6 4-7M40 25c1-3 3-4 5-4'],
      ['body', 'M5 41C5 26 12 18 21 18s15 8 15 23z'], ['line', 'M21 18v23'], ['ink', disc(13, 32, 2.6) + disc(27, 26, 2.3) + disc(29, 36, 2.6)],
      ['white', disc(37, 29, 2.6) + disc(42, 30, 2.2)], ['ink', disc(37.5, 29, 1.2) + disc(42.3, 30, 1)],
    ],
    marks: [[15, 25], [17, 38], [24, 33]],
  },
  horse: {
    parts: [
      key(16, 18), ['coral', 'M3 38c10 8 32 8 42 0l1 4c-12 7-32 7-44 0z'], ['body', 'M11 30h5l-1 11h-5zM29 30h6l2 11h-5z'],
      ['cream', 'M10 23c-7-2-8 8-5 11 1-4 3-5 6-6z'], ['body', 'M10 23c6-3 12-2 16-1 1-7 4-12 10-13l1-3 3 4c2 3 6 7 5 9-1 3-6 2-9 2-1 5-1 11-5 13H13c-4-1-5-8-3-12z'],
      ['cream', 'M34 9c-6 1-10 7-10 13 4 0 4-3 6-6s4-4 4-7z'], ['ink', disc(38, 13, 1.7)],
    ],
    marks: [[15, 27], [22, 31], [30, 26]],
  },
  frog: {
    parts: [
      key(15, 20), ['body', 'M4 41c-2-9 4-11 9-9l3 10zM44 41c2-9-4-11-9-9l-3 10z'],
      ['body', 'M9 34c0-9 6-14 15-14s16 5 16 14c0 7-6 10-16 10S9 41 9 34z'], ['body', disc(17, 18, 5.5) + disc(33, 18, 5.5)],
      ['white', disc(17.5, 17.5, 3) + disc(33, 17.5, 3)], ['ink', disc(18.5, 17.5, 1.5) + disc(34, 17.5, 1.5)], ['line', 'M16 31c4 5 13 5 17 0'],
    ],
    marks: [[14, 37], [24, 25], [34, 37]],
  },
  clock: {
    parts: [
      ['steel', 'M13 40l-4 5M35 40l4 5'], ['gold', 'M7 17a8 8 0 0 1 13-7zM41 17a8 8 0 0 0-13-7z'], key(24, 10),
      ['body', disc(24, 28, 16)], ['cream', disc(24, 28, 11)], eyes(20, 26, 8), ['line', 'M20 32c2 2.5 6 2.5 8 0'],
    ],
    marks: [[11, 27], [24, 41], [37, 27]],
  },
  music: {
    parts: [
      ['line', 'M24 25V9l9-3v7'], ['ink', disc(21.5, 24, 0.1)], ['pink', disc(21, 21, 3.5) + disc(30.5, 14, 3)],
      ['gold', 'M41 34h4M45 34v-5'], ['body', 'M10 27h28l4 16H6z'], ['cream', 'M8 25h32v5H8z'], eyes(20, 36, 8), ['line', 'M22 39c1 1.5 3 1.5 4 0'],
    ],
    marks: [[12, 36], [34, 34], [35, 40]],
  },
};

function svg(tag, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node;
}

/**
 * @param {{ kind: string, color: number, finish?: import('../../contracts.js').Finish }} toy
 * @returns {SVGElement} without a name: what stands around it says what it is
 */
export function toyPicture({ kind, color, finish }) {
  const { parts, marks } = DRAWINGS[kind] ?? DRAWINGS.robot;
  const node = svg('svg', { class: 'toy-picture', viewBox: '0 0 48 48', 'aria-hidden': 'true', focusable: 'false' });
  for (const [fill, d] of parts) {
    const path = svg('path', { class: `toy-picture-${fill}`, d });
    if (fill === 'body') path.setAttribute('fill', TOY_COLOURS[color] ?? TOY_COLOURS[0]);
    node.append(path);
  }
  if (finish) {
    const d = marks.map(([x, y]) => (finish === 'spots' ? disc(x, y, 2) : `M${x - 2} ${y + 3}l3-6`)).join('');
    node.append(svg('path', { class: `toy-picture-${finish}`, d }));
  }
  return node;
}

/** @internal The kinds that have a drawing; a test holds this to the kinds of the shelf. */
export const DRAWN_KINDS = Object.freeze(Object.keys(DRAWINGS));
