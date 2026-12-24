/**
 * @file The land behind Pip where there is no wall: the garden, the pond and the
 * fair. What is far off goes towards the colour of the air. The clouds and the
 * big wheel are drawn over the picture, so nothing that stands nearer may reach
 * into them.
 */

import { Color } from 'three';
import { dome, lit, post, rise, spike } from './paint.js';
import { ball, block, C, disc, flags, WALL, WIDE, Y } from './wall-shapes.js';

/** What is far off goes towards this colour. */
export const AIR = Object.freeze({ 4: '#e4f5ea', 6: '#dcf4f0', 10: '#fff0d4' });

/** The sky, right behind the last hills: the ground would come out above them. */
const SKY = -7.7;
const CLOUD_Z = -7.6;

function sky(w, low, high) {
  const [a, b] = [C(w.night ? '#ffd2b0' : low), C(w.night ? '#c2c2ee' : high)];
  // In strips, so that the evening's lamp can light the middle of it (walls.js).
  for (let x = -22; x < 22; x += 2) {
    w.made.quad([x, Y, SKY], [x + 2, Y, SKY], [x + 2, 1.3, SKY], [x, 1.3, SKY], [a, a, a, a], 0);
    w.made.quad([x, 1.3, SKY], [x + 2, 1.3, SKY], [x + 2, 5, SKY], [x, 5, SKY], [a, a, b, b], 0);
  }
  if (w.night) disc(w.moon, [w.tall ? -3.4 : 6, w.tall ? 2.4 : 2.9], SKY + 0.05, 0.34, '#ffeeb0');
}

const hills = (w, z, base, high, colours, haze, seed) => rise(w.made, {
  z, deep: 0.7, colours, haze, foot: 0.3, wide: 18,
  crest: (x) => base + high * (0.6 + 0.4 * Math.sin(x * 0.42 + seed) + 0.25 * Math.sin(x * 0.95 + seed * 2)),
}, Y, seed);

/** A cloud of its own, which drifts. Its flat side is at `y`. */
function cloud(w, x, y, s) {
  const made = w.moving('cloud', [x, y, CLOUD_Z]);
  for (const [dx, r] of [[-0.8, 0.42], [-0.2, 0.68], [0.5, 0.52], [1.05, 0.3]]) dome(made, [dx * s, 0, r * 0.02], [r * s * 1.1, r * s], '#ffffff', 0.12, 10);
}

/** Half a ball of leaves: a lighter green where the sun is, never grey. */
function leaves(made, [x, y, z], [rx, ry], colour, h, n = 9) {
  const base = new Color(colour);
  const sun = new Color('#d8f58a');
  const rings = 3;
  const at = (i, j) => {
    const a = Math.PI * (1 - i / n);
    const r = 1 - (j / rings) ** 1.6;
    const [px, py] = [Math.cos(a) * r, Math.sin(a) * r];
    const wob = 1 + Math.sin(a * 5 + x) * 0.05;
    const light = Math.max(-0.4, Math.min(0.6, -px * 0.6 + py * 0.7 - 0.2));
    const c = light >= 0 ? base.clone().lerp(sun, light) : base.clone().multiplyScalar(1 + light);
    return { p: [x + px * rx * wob, y + py * ry * wob, z + (1 - r) * 0.3], c };
  };
  for (let j = 0; j < rings; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      made.quad(a.p, d.p, c.p, b.p, [a.c, d.c, c.c, b.c], h);
    }
  }
}

const TREES = ['#5cb04a', '#479a48', '#74c152'];
/** A round tree on its trunk; in the haze by `h`. */
function tree(w, x, y, z, s, h, colours = TREES) {
  w.thing('tree', false, () => {
    post(w.made, [x, y, z], [0.13 * s, 0.9 * s], '#9a6b45', h);
    leaves(w.made, [x - 0.4 * s, y + 0.7 * s, z + 0.02], [0.6 * s, 0.8 * s], colours[1], h);
    leaves(w.made, [x + 0.42 * s, y + 0.66 * s, z + 0.03], [0.58 * s, 0.74 * s], colours[0], h);
    leaves(w.made, [x, y + 0.95 * s, z + 0.05], [0.72 * s, 0.98 * s], colours[2], h);
  });
}

/** A white fence of round boards. */
function fence(w, colour, back, z = WALL) {
  const { made } = w;
  block(made, [-WIDE, 0, WIDE, 0.12], z - 0.08, 0.05, back, 0);
  block(made, [-WIDE, 0.34, WIDE, 0.46], z - 0.08, 0.05, back, 0);
  for (let x = -WIDE; x < WIDE; x += 0.45) {
    block(made, [x, Y, x + 0.3, 0.45], z, 0.07, colour, 0);
    dome(made, [x + 0.15, 0.45, z + 0.08], [0.15, 0.15], colour, 0, 8);
  }
}

/** @param {import('./wall-shapes.js').Drawing} w */
function garden(w) {
  const { made } = w;
  sky(w, '#e6f8f2', '#74c8f0');
  for (const [x, s] of [[-3.4, 0.5], [-2.7, 0.42], [2.2, 0.42], [6.9, 0.5], [7.7, 0.42], [11, 0.5]]) tree(w, x, 1.05, -6.9, s, 0.28);
  hills(w, -6.6, 0.95, 0.5, ['#a5dd88', '#94d07a'], 0.24, 1.1);
  cloud(w, 3.6, 2.2, 0.6);
  cloud(w, -1.6, 2.3, 0.5);
  w.thing('house', false, () => {
    block(made, [5.1, 0.7, 6.1, 1.5], -5.9, 0.2, '#ffe2b8', 0);
    made.tri([4.9, 1.5, -5.65], [6.3, 1.5, -5.65], [5.6, 2.1, -5.65], [C('#f08a6b'), C('#d56a52'), C('#ffa588')], 0.06);
    block(made, [5.4, 0.7, 5.72, 1.2], -5.65, 0.05, '#c98a52', 0);
  });
  hills(w, -5.6, 0.45, 0.4, ['#8ed46c', '#7dc65e'], 0.08, 2.6);
  for (const [x, s] of [[-2.7, 0.9], [1.3, 0.77], [8.7, 0.9], [-6, 0.9]]) tree(w, x, 0.25, -5.3, s, 0.12);
  fence(w, '#fffdf4', '#e5dcc3');
  for (let x = -9.2; x < 13; x += 1.35) {
    // None where a toy stands before it, and none behind the name or a button.
    if ((x > -3 && x < -0.6) || (x > 1 && x < 8.2)) continue;
    w.thing('bush', true, () => dome(made, [x + Math.sin(x * 3) * 0.3, Y, WALL + 0.35], [0.55, 0.4 + 0.1 * Math.sin(x * 5)], TREES[Math.abs(Math.round(x * 3)) % 3], 0, 9));
  }
  for (let i = 0; i < 26; i += 1) disc(made, [-9 + i * 0.85 + Math.sin(i * 4) * 0.2, 0.0 + 0.18 * Math.sin(i * 7.7)], WALL + 0.74, 0.085, ['#ffffff', '#ff8fa8', '#ffd24d'][i % 3], 7);
}

/** Reeds with a cattail on every other stalk. */
function reeds(w, x0, n, s) {
  const { made } = w;
  w.thing('reeds', true, () => {
    for (let i = 0; i < n; i += 1) {
      const x = x0 + i * 0.22;
      const high = (1 + 0.45 * Math.sin(i * 3.7 + x0)) * s;
      spike(made, [x, Y, WALL - 0.4 + (i % 3) * 0.1], [0.075, high + 0.4], i % 2 ? '#4fae72' : '#6cc07f', 0, 0.12 * Math.sin(i * 2.2));
      if (i % 2 === 0) {
        post(made, [x + 0.1, Y, WALL - 0.36], [0.025, high + 0.25], '#4b9a62', 0);
        block(made, [x + 0.03, high - 0.05, x + 0.17, high + 0.36], WALL - 0.36, 0.1, '#9a6238', 0);
      }
    }
  });
}

/** @param {import('./wall-shapes.js').Drawing} w */
function pond(w) {
  sky(w, '#def6f4', '#74c8ea');
  cloud(w, 3.8, 2.2, 0.6);
  cloud(w, -1.4, 2.3, 0.5);
  for (const [x, s] of [[-3.3, 0.46], [-2.6, 0.38], [2.5, 0.38], [6.6, 0.5], [7.4, 0.42]]) tree(w, x, 1.1, -7.1, s, 0.28);
  hills(w, -6.9, 0.95, 0.5, ['#a3dfb0', '#8fd3a0'], 0.26, 0.6);
  hills(w, -6.1, 0.45, 0.22, ['#86d088', '#72c27a'], 0.1, 2.2);
  for (const [x, s] of [[-2.9, 0.86], [1.3, 0.8], [9.2, 0.9], [10.8, 0.85]]) tree(w, x, 0.35, -5.9, s, 0.14, ['#5fb763', '#4ba35a', '#7ccb6c']);
  for (const [x0, n, s] of [[-4, 5, 0.75], [0.7, 4, 0.45], [8, 6, 0.8], [10.6, 6, 0.9], [-6.6, 6, 1]]) reeds(w, x0, n, s);
}

/** A round tent: striped sides, a pointed roof and a flag. */
function tent(w, x, z, r, wallHigh, roof, colours, h) {
  const { made } = w;
  w.thing('tent', false, () => {
    const n = 9;
    const at = (i, k) => x - Math.cos((i / n) * Math.PI) * r * k;
    for (let i = 0; i < n; i += 1) {
      const c = colours[i % 2];
      const light = 0.16 - (i / n) * 0.42;
      const [a, b] = [lit(c, light), lit(c, light - 0.05)];
      made.quad([at(i, 0.86), Y, z], [at(i + 1, 0.86), Y, z], [at(i + 1, 0.86), wallHigh, z], [at(i, 0.86), wallHigh, z], [b, b, a, a], h);
      made.tri([at(i, 1.08), wallHigh - 0.08, z + 0.1], [at(i + 1, 1.08), wallHigh - 0.08, z + 0.1], [x, wallHigh + roof, z + 0.1], [a, a, lit(c, light + 0.12)], h);
      const mid = (at(i, 1.08) + at(i + 1, 1.08)) / 2;
      dome(made, [mid, wallHigh - 0.08, z + 0.11], [(at(i + 1, 1.08) - at(i, 1.08)) / 2, -0.2], lit(c, light - 0.08), h, 6);
    }
    post(made, [x, wallHigh + roof - 0.1, z + 0.12], [0.035, 0.5], '#8a5b38', h);
    made.tri([x, wallHigh + roof + 0.42, z + 0.13], [x, wallHigh + roof + 0.1, z + 0.13], [x + 0.5, wallHigh + roof + 0.27, z + 0.13], [C('#ff6f61'), C('#e2503f'), C('#ff8f7d')], h);
  });
}

/** A strut from one point to another, seen from either side. */
function bar(made, [x0, y0], [x1, y1], z, wide, colour, h) {
  const long = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [(-(y1 - y0) / long) * wide, ((x1 - x0) / long) * wide];
  const c = C(colour);
  made.quad([x0 - nx, y0 - ny, z], [x1 - nx, y1 - ny, z], [x1 + nx, y1 + ny, z], [x0 + nx, y0 + ny, z], [c, c, c, c], h);
}

const CABINS = 10;
const CABIN_COLOURS = ['#4f8ff0', '#ffd24d', '#2ec4b6'];

/** The big wheel: its legs stand still, its rim turns, and its cabins hang level. */
function wheel(w, x, y, z, r) {
  const haze = 0.24;
  const p = /** @returns {[number, number]} */ (k, l) => [Math.cos((k / CABINS) * Math.PI * 2) * l, Math.sin((k / CABINS) * Math.PI * 2) * l];
  w.thing('wheel legs', false, () => {
    // Behind the hills, which hide their feet.
    bar(w.made, [x, y], [x - 0.8, 0.4], z - 0.5, 0.09, '#e0705a', haze);
    bar(w.made, [x, y], [x + 0.8, 0.4], z - 0.51, 0.09, '#c85a48', haze);
  });
  const rim = w.moving('wheel', [x, y, z]);
  for (let i = 0; i < CABINS; i += 1) {
    bar(rim, [0, 0], p(i, r), 0, 0.03, '#fff6e2', haze);
    bar(rim, p(i, r), p(i + 1, r), 0.01, 0.055, '#ff8a70', haze);
    bar(rim, p(i, r * 0.6), p(i + 1, r * 0.6), 0.02, 0.03, '#ffb49e', haze);
  }
  dome(rim, [0, 0, 0.06], [0.2, 0.2], '#ffd24d', haze, 10);
  dome(rim, [0, 0, 0.06], [0.2, -0.2], '#f0b52e', haze, 10);
  // Each cabin around the pin it hangs from, so that it stays upright.
  const cabins = w.moving('cabins', [x, y, z + 0.1], { r, count: CABINS });
  for (let i = 0; i < CABINS; i += 1) {
    dome(cabins, [0, -0.1, 0], [0.22, 0.2], CABIN_COLOURS[i % 3], haze, 8);
    dome(cabins, [0, -0.14, 0.01], [0.19, -0.2], '#fff6e2', haze, 8);
  }
}

/** @param {import('./wall-shapes.js').Drawing} w */
function fair(w) {
  sky(w, '#fff0cf', '#7cc8ee');
  cloud(w, 3.4, 2.2, 0.55);
  cloud(w, -1.6, 2.3, 0.5);
  wheel(w, w.tall ? -4 : 5.3, 2.2, -6.6, 1.2);
  hills(w, -6.9, 0.45, 0.3, ['#ffd9a0', '#ffcf8c'], 0.34, 1.4);
  // No tent behind the name.
  tent(w, -2.6, -5.6, 1, 0.75, 0.85, ['#ff7a5c', '#fff6e2'], 0.1);
  tent(w, 0.6, -5.9, 0.95, 0.7, 0.82, ['#4f8ff0', '#fff6e2'], 0.16);
  tent(w, 10.2, -5.6, 1.1, 0.75, 0.85, ['#2ec4b6', '#fff6e2'], 0.1);
  tent(w, -5, -6.2, 0.8, 0.6, 0.7, ['#ffb52e', '#fff6e2'], 0.22);
  const top = w.tall ? 3.8 : 3.3;
  for (const x of [-4.4, 7.8, 12]) {
    post(w.made, [x, Y, WALL - 0.2], [0.05, top + 0.45], '#fffbf1', 0);
    ball(w.made, x, Y + top + 0.4, WALL - 0.18, 0.11, '#ffd24d');
  }
  // The flags hang in front of the wheel, so they are drawn after it.
  const line = w.moving('flags', [0, 0, 0]);
  const colours = ['#ff6f61', '#ffd24d', '#2ec4b6', '#4f8ff0'];
  flags(line, [-4.4, 7.8], top, 0.2, colours, WALL - 0.15, 24);
  flags(line, [7.8, 12], top, 0.2, colours, WALL - 0.15, 9);
  fence(w, '#fff6e2', '#ffb08f', WALL - 0.3);
}

export const OUTDOORS = { 4: garden, 6: pond, 10: fair };
