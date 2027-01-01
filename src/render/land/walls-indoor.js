/**
 * @file What stands and hangs behind Pip in the rooms with a wall. The window
 * is to his left, under the name; what is to his right hangs above the name or
 * far enough out that only a wide screen shows it (rooms/anchors of the screen:
 * render/shelf/roomView.js). Tested for every room.
 */

import { dome, lit, post } from 'pips-engine/world/paint.js';
import {
  awning, ball, block, books, C, clock, cube, disc, flags, gear, patch, picture, ringOf, shadowDisc, shelf, TAU, WALL, WIDE, windowOn, Y,
} from './wall-shapes.js';

/** Flags hang above the name; where the name is over Pip, that is higher. */
const flagsAt = (w) => (w.tall ? 3.8 : 3.3);

/** @param {import('./wall-shapes.js').Drawing} w */
function playroom(w, wall) {
  const { made } = w;
  wall(w, ['#f9d0bb', '#fbdccb'], { step: 0.6 });
  w.thing('window', false, () => windowOn(w, -1.6, 0.72, 1.4, 1.25, '#fffbf1', '#ff8f7d'));
  shelf(w, 2.75, 1.5, 2.9, '#d39b66', (x, y, z) => {
    cube(made, x + 0.2, y, z, 0.46, '#3a86ff');
    cube(made, x + 0.72, y, z, 0.46, '#ffc53d');
    cube(made, x + 0.46, y + 0.46, z, 0.42, '#ff6f61');
    ball(made, x + 1.65, y, z + 0.1, 0.3, '#2ec4b6');
    books(made, x + 2.15, y, z, ['#b79ced', '#ff6f61', '#2ec4b6', '#ffc53d', '#3a86ff']);
  });
  flags(made, [-3, 9], flagsAt(w), 0.2, ['#ff6f61', '#ffc53d', '#2ec4b6', '#3a86ff', '#b79ced'], WALL + 0.12, 15);
  picture(w, -3.9, 1.25, 1, 0.85, '#d39b66');
  picture(w, 7.6, 1, 1.5, 1.2, '#d39b66');
}

/** @param {import('./wall-shapes.js').Drawing} w */
function bathroom(w, wall) {
  const { made } = w;
  wall(w, ['#a9d6f2', '#bfe2f7'], { step: 0.55, rows: 20, top: ['#d6ecfd', '#dff1fe'], topAt: 3 });
  w.thing('window', false, () => windowOn(w, -1.55, 0.85, 1.3, 1.2, '#fffbf1', null));
  w.thing('mirror', false, () => ringOf(made, [8.4, 2], WALL, 0.8, 0.14, '#ffc53d', '#eefaff'));
  shelf(w, 2.75, 1.5, 2.5, '#fffbf1', (x, y, z) => {
    block(made, [x + 0.2, y, x + 0.5, y + 0.6], z, 0.2, '#ff8f7d', 0);
    block(made, [x + 0.27, y + 0.6, x + 0.43, y + 0.74], z, 0.12, '#fffbf1', 0);
    block(made, [x + 0.66, y, x + 0.92, y + 0.46], z, 0.2, '#7b9cf0', 0);
    ball(made, x + 1.5, y, z, 0.27, '#ffd76a');
    ball(made, x + 1.72, y + 0.34, z + 0.02, 0.17, '#ffd76a');
    ball(made, x + 2.15, y, z, 0.19, '#c7b5f2');
  });
  w.thing('towels', false, () => {
    block(made, [-4.1, 1.98, -2.65, 2.06], WALL, 0.22, '#ffc53d');
    patch(made, [-4, 0.95, -3.42, 2.02], WALL + 0.24, '#ff9d8c', -0.08, 0.06);
    patch(made, [-3.3, 1.2, -2.75, 2.02], WALL + 0.24, '#fffbf1', -0.08, 0.02);
    patch(made, [-3.3, 1.36, -2.75, 1.47], WALL + 0.25, '#7b9cf0', 0);
  });
  for (const [x, y, r] of [[0.3, 2.55, 0.16], [0.6, 2.9, 0.1], [2.35, 2.75, 0.14], [2.6, 2.4, 0.09]]) disc(made, [x, y], WALL + 0.05, r, '#f4fcff', 16);
}

/** @param {import('./wall-shapes.js').Drawing} w */
function kitchen(w, wall) {
  const { made } = w;
  wall(w, ['#fff3cf', '#f8d980'], { step: 0.55, rows: 20, top: ['#fbe29c', '#fce7ab'], topAt: 3 });
  w.thing('window', false, () => windowOn(w, -1.6, 0.72, 1.4, 1.25, '#fffbf1', '#fffbf1', { check: '#ff7a63' }));
  shelf(w, 2.7, 1.5, 3.35, '#c98a52', (x, y, z) => {
    for (const [dx, c] of [[0.15, '#ff7a63'], [0.75, '#4c9fd8'], [1.35, '#63b56a']]) {
      block(made, [x + dx, y, x + dx + 0.46, y + 0.5], z, 0.24, c, 0);
      block(made, [x + dx - 0.03, y + 0.5, x + dx + 0.49, y + 0.62], z, 0.28, '#fffbf1', 0);
    }
    for (const dx of [2.25, 2.85]) {
      disc(made, [x + dx, y + 0.36], z, 0.36, '#4c9fd8');
      disc(made, [x + dx, y + 0.36], z + 0.02, 0.27, '#fffdf6');
    }
  });
  w.thing('pans', false, () => {
    block(made, [-4.45, 2.35, -2.65, 2.42], WALL, 0.2, '#7a6a5e');
    for (const [x, r, c] of /** @type {[number, number, string][]} */ ([[-4.05, 0.24, '#e2604f'], [-3.5, 0.29, '#5f7f95'], [-2.95, 0.2, '#e0a43a']])) {
      block(made, [x - 0.04, 1.98, x + 0.04, 2.38], WALL, 0.14, '#5b4a42', 0);
      shadowDisc(made, [x + 0.08, 1.88 - r], WALL, r);
      disc(made, [x, 1.98 - r], WALL + 0.16, r, c);
      disc(made, [x, 1.98 - r], WALL + 0.17, r * 0.76, lit(c, -0.16));
    }
  });
}

/** @param {import('./wall-shapes.js').Drawing} w */
function attic(w, wall) {
  const { made } = w;
  wall(w, ['#dccff5', '#d2c3ef', '#e4d9f8'], { step: 0.95, skirting: '#b98a5e' });
  // The beams of the roof: none where the name can be. Upright, the one across is above the screen's top.
  for (const x of [-6, -2.75, 8, 11]) block(made, [x, Y, x + 0.26, 8], WALL, 0.24, '#c1905f', 0);
  const across = w.tall ? 4.45 : 3.2;
  block(made, [-WIDE, across, WIDE, across + 0.26], WALL, 0.42, '#b98a5e', 0.34);
  w.thing('window', false, () => {
    ringOf(made, [-1.05, 1.5], WALL, 0.75, 0.13, '#fff3dc', w.night ? '#6a6fb4' : '#bfe6fb');
    w.windows.push({ at: [-1.67, 0.88, -0.43, 2.12], night: w.night, round: true });
    if (w.night) disc(w.moon, [-0.8, 1.75], WALL + 0.095, 0.17, '#ffeeb0', 16);
    else {
      disc(made, [-0.8, 1.35], WALL + 0.095, 0.24, '#ffffff', 16);
      disc(made, [-1.08, 1.3], WALL + 0.105, 0.16, '#ffffff', 16);
    }
    block(made, [-1.09, 0.85, -1.01, 2.15], WALL, 0.12, '#fff3dc', 0);
    block(made, [-1.7, 1.46, -0.4, 1.54], WALL, 0.13, '#fff3dc', 0);
  });
  shelf(w, 2.85, 1.5, 3.1, '#b98a5e', (x, y, z) => {
    block(made, [x + 0.15, y, x + 1, y + 0.6], z, 0.3, '#e0b27c', 0);
    patch(made, [x + 0.5, y, x + 0.64, y + 0.6], z + 0.31, '#f3d7a8');
    books(made, x + 1.2, y, z, ['#c96a86', '#5aa79a', '#e0a43a', '#7b86d8']);
    ball(made, x + 2.6, y + 0.14, z, 0.33, '#6fb7e0');
    block(made, [x + 2.35, y, x + 2.85, y + 0.12], z, 0.24, '#b0793f', 0);
  });
  picture(w, -4.2, 1.3, 1.05, 0.95, '#e0a43a');
}

/** @param {import('./wall-shapes.js').Drawing} w */
function clockmaker(w, wall) {
  const { made } = w;
  wall(w, ['#e9d3b2', '#eedcc0'], { step: 0.85, rows: 12, skirting: '#8a5b38' });
  // A low wainscot: higher and it is dark wood behind the name.
  block(made, [-WIDE, Y + 0.3, WIDE, 0.17], WALL, 0.08, '#b07c4e', 0.08);
  for (let x = -14.6; x < 15; x += 1.2) block(made, [x, Y + 0.34, x + 1, 0.11], WALL + 0.085, 0.04, '#bd8a5a', 0);
  clock(w, -1.2, 1.6, 0.55, '#c98a3a');
  clock(w, -3.3, 2.05, 0.42, '#5aa79a');
  clock(w, 7.6, 2, 0.6, '#d1604f');
  gear(w, 2.75, 1.95, 0.5, '#eabf58', 11);
  gear(w, 3.55, 1.7, 0.38, '#d99a52', 9);
  gear(w, 4.2, 1.95, 0.34, '#8fb3a6', 8);
  // The long clock behind Pip, and its weight that swings.
  w.thing('long clock', true, () => {
    block(made, [0.72, Y, 1.46, 1.88], WALL, 0.46, '#9c6537');
    made.tri([0.6, 1.88, WALL + 0.48], [1.58, 1.88, WALL + 0.48], [1.09, 2.2, WALL + 0.48], [C('#b67a45'), C('#8a5530'), C('#cf9358')], 0);
    disc(made, [1.09, 1.48], WALL + 0.48, 0.28, '#e6b24a');
    disc(made, [1.09, 1.48], WALL + 0.49, 0.22, '#fffaf0');
    patch(made, [0.89, 0.1, 1.29, 1.1], WALL + 0.48, '#5f3a20');
  });
  const pendulum = w.moving('pendulum', [1.09, 1.08, WALL + 0.5]);
  post(pendulum, [0, -0.7, 0], [0.03, 0.7], '#f1c765', 0);
  disc(pendulum, [0, -0.74], 0.02, 0.14, '#f1c765');
  w.thing('weights', false, () => {
    for (const [x, long, c] of /** @type {[number, number, string][]} */ ([[8.7, 0.9, '#c98a3a'], [9.2, 0.7, '#5aa79a']])) block(made, [x, 2.6 - long, x + 0.16, 2.6], WALL, 0.1, c);
  });
}

/** @param {import('./wall-shapes.js').Drawing} w */
function toyshop(w, wall) {
  const { made } = w;
  wall(w, ['#f8c9dd', '#fde4ee'], { step: 0.5 });
  w.thing('window', false, () => {
    windowOn(w, -1.6, 0.7, 1.35, 1.05, '#fffbf1', null);
    awning(made, -1.95, 0.1, 2.2, ['#ff7f9f', '#fffbf1']);
  });
  const gift = (x, y, z, wide, high, c, r) => {
    block(made, [x, y, x + wide, y + high], z, 0.3, c, 0);
    patch(made, [x + wide / 2 - 0.05, y, x + wide / 2 + 0.05, y + high], z + 0.31, r);
    disc(made, [x + wide / 2 - 0.1, y + high + 0.06], z + 0.2, 0.11, r, 10, 0.07);
    disc(made, [x + wide / 2 + 0.1, y + high + 0.06], z + 0.2, 0.11, r, 10, 0.07);
  };
  shelf(w, 2.7, 1.5, 3.95, '#c793d6', (x, y, z) => {
    gift(x + 0.15, y, z, 0.6, 0.5, '#4c9fd8', '#ffd24d');
    ball(made, x + 1.15, y, z, 0.27, '#ffd24d');
    gift(x + 1.6, y, z, 0.5, 0.66, '#2ec4b6', '#fffbf1');
    cube(made, x + 2.3, y, z, 0.42, '#ff7f73');
    ball(made, x + 3.05, y, z, 0.24, '#b79ced');
    gift(x + 3.35, y, z, 0.5, 0.46, '#ff9f45', '#fffbf1');
  });
  shelf(w, -4.6, 1.2, 1.9, '#c793d6', (x, y, z) => {
    gift(x + 0.2, y, z, 0.7, 0.6, '#b79ced', '#ffd24d');
    gift(x + 1.15, y, z, 0.5, 0.76, '#ff7f73', '#fffbf1');
  });
  flags(made, [-3, 9], flagsAt(w), 0.2, ['#ff7f9f', '#fffbf1', '#4c9fd8', '#ffd24d'], WALL + 0.12, 16);
}

/** A five-pointed star stuck to the wall. */
function star(made, x, y, r, c) {
  for (let i = 0; i < 5; i += 1) {
    const a = Math.PI / 2 + (i / 5) * TAU;
    const p = (b, l) => [x + Math.cos(b) * l, y + Math.sin(b) * l, WALL + 0.05];
    made.tri([x, y, WALL + 0.06], p(a - TAU / 10, r * 0.5), p(a, r), [C(c), lit(c, -0.05), lit(c, 0.25)], 0);
    made.tri([x, y, WALL + 0.06], p(a, r), p(a + TAU / 10, r * 0.5), [C(c), lit(c, 0.1), lit(c, -0.12)], 0);
  }
}

/** @param {import('./wall-shapes.js').Drawing} w */
function bedroom(w, wall) {
  const { made } = w;
  wall(w, ['#c9d0f7', '#d3d9fa'], { step: 0.7 });
  // Always evening behind this window.
  w.thing('window', false, () => windowOn({ ...w, night: true }, -1.6, 0.72, 1.4, 1.25, '#fffbf1', '#8d97e6'));
  for (const [x, y, r] of [[-3.3, 2.2, 0.17], [-2.8, 2.7, 0.12], [-2.9, 1.3, 0.1], [2.5, 2.9, 0.12], [5.7, 2.6, 0.16], [6.6, 1.9, 0.1], [0.4, 2.75, 0.14], [1.6, 3.6, 0.1]]) star(made, x, y, r, '#fff0b8');
  shelf(w, 2.75, 1.5, 2.5, '#fffbf1', (x, y, z) => {
    books(made, x + 0.2, y, z, ['#ff9d8c', '#7b86d8', '#ffd24d', '#2ec4b6', '#c793d6', '#ff9d8c']);
    ball(made, x + 1.75, y, z, 0.28, '#e8c9a0');
    ball(made, x + 1.55, y + 0.42, z - 0.02, 0.1, '#e8c9a0');
    ball(made, x + 1.95, y + 0.42, z - 0.02, 0.1, '#e8c9a0');
    ball(made, x + 1.75, y + 0.3, z + 0.02, 0.2, '#f0d6b2');
  });
  // The bed, for a wide screen: its head, a pillow and the blanket.
  w.thing('bed', true, () => {
    block(made, [7.8, Y, 11.6, 1.4], WALL, 0.2, '#b98a5e');
    disc(made, [9.7, 1.4], WALL + 0.19, 1.9, '#b98a5e', 26, 0.4);
    dome(made, [8.9, 0.85, WALL + 0.5], [0.85, 0.5], '#fffdf6', 0, 14);
    dome(made, [10.5, 0.85, WALL + 0.5], [0.85, 0.5], '#fffdf6', 0, 14);
    block(made, [7.7, Y, 11.7, 0.9], WALL + 0.2, 1.1, '#7b86d8', 0);
    for (let i = 0; i < 6; i += 1) patch(made, [7.85 + i * 0.64, 0.02, 8.2 + i * 0.64, 0.7], WALL + 1.31, ['#9aa4ee', '#ffd9a0'][i % 2]);
  });
}

export const INDOORS = { 1: playroom, 2: bathroom, 3: kitchen, 5: attic, 7: clockmaker, 8: toyshop, 9: bedroom };
