/**
 * @file The shapes of the wall behind Pip on the start screen, their light
 * painted in: no lamp shines on them. One unit is one of the room's; the floor
 * is at FLOOR and the wall stands at WALL. Layers lie at least a hundredth
 * apart, or the two flicker into stripes.
 */

import { Color } from 'three';
import { FLOOR } from '../rooms/anchors.js';
import { dome, lit, soup } from 'pips-engine/world/paint.js';

export const WALL = -3.1;
export const WIDE = 15;
const HIGH = 8;
export const Y = FLOOR;
export const TAU = Math.PI * 2;

export const C = (colour) => new Color(colour);

/**
 * What a room's drawing works with. `made` is the still picture; `thing` marks
 * a part of it as one thing (for the tests: where it is, and whether it stands
 * on the floor); `moving` starts a part that is drawn over the picture again and
 * again; `moon` is the light that no evening dims.
 *
 * @param {boolean} tall the toys stand beside Pip and the name is above him
 * @param {boolean} night evening is behind the windows
 */
export function drawing(tall, night) {
  const made = soup();
  const moon = soup();
  /** @type {{ name: string, stands: boolean, from: number, to: number }[]} */
  const marks = [];
  /** @type {{ kind: string, made: ReturnType<typeof soup>, at: number[], data?: any }[]} */
  const parts = [];
  /** The windows that let light in: `[x0, y0, x1, y1]` on the wall. A picture that shows a view is none. */
  const windows = [];
  return {
    windows,
    made,
    moon,
    marks,
    parts,
    tall,
    night,
    thing(name, stands, draw) {
      const from = made.count;
      draw();
      marks.push({ name, stands, from, to: made.count });
    },
    /** A part that moves around `at` (world units), drawn around its own origin. */
    moving(kind, at, data) {
      const part = { kind, made: soup(), at, data };
      parts.push(part);
      return part.made;
    },
  };
}

/** @typedef {ReturnType<typeof drawing>} Drawing */

/** The light on the wall: a pool behind Pip and the name, dusk in the corners. */
const glow = (x, y) => {
  const dx = (x - 1.6) / 7;
  const dy = (y - 1.6) / 4.2;
  return Math.max(-0.34, 0.1 - 0.3 * (dx * dx + dy * dy)) - (y < 0.5 ? 0.1 * (0.5 - y) : 0);
};

/** A flat patch, `k` lighter or darker, with the light of the wall in its corners. */
export function patch(made, [x0, y0, x1, y1], z, colour, k = 0, k2 = k) {
  const at = (x, y, add) => lit(colour, glow(x, y) + add);
  made.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [at(x0, y0, k), at(x1, y0, k), at(x1, y1, k2), at(x0, y1, k2)], 0);
}

/** The wall's own colour, for the shade that things cast on it: there is nothing see-through to sort. */
let tone = C('#ffffff');

function shadow(made, [x0, y0, x1, y1], z, dark) {
  const [a, b] = [lit(tone, glow(x0, y0) - dark * 0.35), lit(tone, glow(x0, y1) - dark)];
  made.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [a, a, b, b], 0);
}

/** The longest piece a board is made of. */
const PIECE = 2.5;

/** A board or box on the wall: its front, its lit top, its dark side and the shade under it. */
export function block(made, [x0, y0, x1, y1], z, deep, colour, shade = 0.22) {
  // A board from wall to wall is laid in pieces: colour sits at the corners, and the evening's lamp shines on its middle.
  if (x1 - x0 > PIECE + 0.001) {
    block(made, [x0, y0, x0 + PIECE, y1], z, deep, colour, shade);
    block(made, [x0 + PIECE, y0, x1, y1], z, deep, colour, shade);
    return;
  }
  const f = z + deep;
  if (shade) {
    shadow(made, [x0 + 0.04, y0 - shade, x1 + shade * 0.7, y0], z + 0.014, 0.3);
    shadow(made, [x1, y0 - shade, x1 + shade * 0.6, y1 - shade * 0.3], z + 0.012, 0.22);
  }
  patch(made, [x0, y0, x1, y1], f, colour, -0.02, 0.05);
  const top = lit(colour, 0.3);
  made.quad([x0, y1, f], [x1, y1, f], [x1, y1, z], [x0, y1, z], [top, top, top, top], 0);
  const dark = lit(colour, -0.36);
  made.quad([x1, y0, f], [x1, y0, z], [x1, y1, z], [x1, y1, f], [dark, dark, dark, dark], 0);
  const bright = lit(colour, 0.16);
  made.quad([x0, y0, z], [x0, y0, f], [x0, y1, f], [x0, y1, z], [bright, bright, bright, bright], 0);
}

/** A disc with a lit upper left. */
export function disc(made, [x, y], z, r, colour, n = 24, ry = r) {
  const at = (a) => [x + Math.cos(a) * r, y + Math.sin(a) * ry, z];
  const shade = (a) => lit(colour, 0.16 * Math.cos(a - 2.2));
  const mid = lit(colour, 0.03);
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    made.tri([x, y, z], at(a), at(b), [mid, shade(a), shade(b)], 0);
  }
}

export function shadowDisc(made, [x, y], z, r) {
  const c = lit(tone, glow(x, y) - 0.26);
  for (let i = 0; i < 24; i += 1) {
    const [a, b] = [(i / 24) * TAU, ((i + 1) / 24) * TAU];
    made.tri([x, y, z + 0.02], [x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.02], [x + Math.cos(b) * r, y + Math.sin(b) * r, z + 0.02], c, 0);
  }
}

/** A round frame on the wall with its middle. */
export function ringOf(made, at, z, r, thick, colour, inner, n = 28) {
  shadowDisc(made, [at[0] + 0.07, at[1] - 0.12], z, r);
  disc(made, at, z + 0.06, r, colour, n);
  disc(made, at, z + 0.08, r - thick, inner, n);
}

/** The view through a window: sky, a cloud and two hills, or evening and the moon. */
function view(w, [x0, y0, x1, y1], z) {
  const { made, night } = w;
  const [high, low] = night ? ['#4a57a8', '#c3a6c8'] : ['#8fd0f5', '#e8f8ff'];
  const [a, b] = [C(low), C(high)];
  made.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [a, a, b, b], 0);
  const wide = x1 - x0;
  const hill = (base, bump, colour, seed, up) => {
    for (let i = 0; i < 12; i += 1) {
      const X = (k) => x0 + (wide * k) / 12;
      const top = (k) => y0 + base + bump * Math.sin((k / 12) * 3.4 + seed);
      const [c, d] = [lit(colour, 0.12), lit(colour, -0.12)];
      made.quad([X(i), y0, z + up], [X(i + 1), y0, z + up], [X(i + 1), top(i + 1), z + up], [X(i), top(i), z + up], [d, d, c, c], 0);
    }
  };
  hill(0.62, 0.16, night ? '#4a5a9a' : '#a9dcb4', 0.4, 0.015);
  hill(0.36, 0.12, night ? '#36457f' : '#7fc98a', 2.4, 0.03);
  const [cx, cy] = [x0 + wide * 0.66, y0 + (y1 - y0) * 0.72];
  if (night) disc(w.moon, [cx, cy], z + 0.045, 0.2, '#ffeeb0');
  else for (const [dx, r] of [[-0.22, 0.13], [0, 0.2], [0.24, 0.14]]) disc(made, [cx + dx, cy + r * 0.4], z + 0.045, r, '#ffffff', 14);
}

/** A window with its frame, its bars, a sill and two curtains. */
export function windowOn(w, x, y, wide, high, frame, curtain, { check = null } = {}) {
  const { made } = w;
  const z = WALL;
  view(w, [x, y, x + wide, y + high], z + 0.02);
  w.windows.push({ at: [x, y, x + wide, y + high], night: w.night, round: false });
  const t = 0.12;
  block(made, [x - t, y + high, x + wide + t, y + high + t], z, 0.12, frame, 0);
  block(made, [x - t, y, x, y + high], z, 0.12, frame, 0);
  block(made, [x + wide, y, x + wide + t, y + high], z, 0.12, frame, 0);
  block(made, [x + wide / 2 - 0.045, y, x + wide / 2 + 0.045, y + high], z, 0.09, frame, 0);
  block(made, [x, y + high * 0.56, x + wide, y + high * 0.56 + 0.08], z, 0.1, frame, 0);
  block(made, [x - 0.28, y - 0.14, x + wide + 0.28, y], z, 0.34, frame);
  if (!curtain) return;
  const folds = 5;
  const cloth = wide * 0.3;
  for (const side of [-1, 1]) {
    const edge = side < 0 ? x - 0.3 : x + wide + 0.3;
    for (let i = 0; i < folds; i += 1) {
      const at = (k, v) => edge - side * cloth * (k / folds) * (v < 0.4 ? 0.55 + v * 0.3 : 0.67 + (v - 0.4) * 0.8);
      const steps = 6;
      for (let j = 0; j < steps; j += 1) {
        const [v0, v1] = [j / steps, (j + 1) / steps];
        const yOf = (v) => y - 0.3 + (high + 0.52) * v;
        const colour = check && (i + j) % 2 ? check : curtain;
        const [light, dark] = [lit(colour, 0.14), lit(colour, -0.22)];
        const [l, r] = side < 0 ? [light, dark] : [dark, light];
        const [ka, kb] = [i, i + 1];
        const quad = [[at(ka, v0), yOf(v0), z + 0.2], [at(kb, v0), yOf(v0), z + 0.2], [at(kb, v1), yOf(v1), z + 0.2], [at(ka, v1), yOf(v1), z + 0.2]];
        if (side < 0) made.quad(quad[0], quad[1], quad[2], quad[3], [l, r, r, l], 0);
        else made.quad(quad[1], quad[0], quad[3], quad[2], [l, r, r, l], 0);
      }
    }
  }
  block(made, [x - 0.5, y + high + 0.2, x + wide + 0.5, y + high + 0.3], z, 0.26, frame);
}

/** The wall itself, in strips or tiles, and the skirting at its foot. */
export function wall(w, colours, { step = 0.75, rows = 9, skirting = '#fffbf1', top = null, topAt = 2 } = {}) {
  const { made } = w;
  tone = C(colours[0]);
  const count = Math.ceil(WIDE / step);
  for (let i = -count; i < count; i += 1) {
    for (let j = 0; j < rows; j += 1) {
      const [y0, y1] = [Y + (HIGH * j) / rows, Y + (HIGH * (j + 1)) / rows];
      const list = top && j >= topAt ? top : colours;
      patch(made, [i * step, y0, (i + 1) * step, y1], WALL, list[Math.abs(top && j < topAt ? i + j : i) % list.length]);
    }
  }
  if (top) {
    tone = C(top[0]);
    // No shade under the rail: the name can be right below it.
    block(made, [-WIDE, Y + (HIGH * topAt) / rows - 0.04, WIDE, Y + (HIGH * topAt) / rows + 0.1], WALL, 0.09, skirting, 0);
  }
  if (skirting) block(made, [-WIDE, Y, WIDE, Y + 0.3], WALL, 0.1, skirting, 0);
}

/** A shelf on the wall; `put` sets things on it. */
export function shelf(w, x, y, wide, colour, put) {
  w.thing('shelf', false, () => {
    block(w.made, [x, y, x + wide, y + 0.12], WALL, 0.62, colour, 0.34);
    put(x, y + 0.12, WALL + 0.3);
  });
}

export const cube = (made, x, y, z, s, colour) => block(made, [x, y, x + s, y + s], z, s * 0.7, colour, 0);

/** A ball, a shine on its upper left. */
export function ball(made, x, y, z, r, colour) {
  const n = 18;
  const [cx, cy] = [x, y + r];
  const at = (a, k) => [cx - r * 0.3 * (1 - k) + Math.cos(a) * r * k, cy + r * 0.34 * (1 - k) + Math.sin(a) * r * k, z + 0.1];
  const shade = (a, k) => lit(colour, 0.3 - k * (0.2 + 0.26 * (0.5 - 0.5 * Math.cos(a - 2.2))));
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    made.tri(at(0, 0), at(a, 0.6), at(b, 0.6), [lit(colour, 0.34), shade(a, 0.5), shade(b, 0.5)], 0);
    made.quad(at(a, 0.6), at(a, 1), at(b, 1), at(b, 0.6), [shade(a, 0.5), shade(a, 1), shade(b, 1), shade(b, 0.5)], 0);
  }
}

export function books(made, x, y, z, colours) {
  let at = x;
  colours.forEach((colour, i) => {
    const wide = 0.13 + (i % 3) * 0.035;
    block(made, [at, y, at + wide, y + 0.5 + ((i * 7) % 4) * 0.06], z, 0.2, colour, 0);
    at += wide + 0.012;
  });
}

/** Flags on a line from post to post, hanging through. */
export function flags(made, [x0, x1], y, sag, colours, z = WALL + 0.12, n = 12) {
  const size = 0.34;
  const at = (k) => [x0 + (x1 - x0) * k, y - sag * 4 * k * (1 - k)];
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [at((i + 0.1) / n), at((i + 0.9) / n)];
    const colour = colours[i % colours.length];
    made.tri([a[0], a[1], z], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - size, z], [b[0], b[1], z], [lit(colour, 0.18), lit(colour, -0.14), lit(colour, 0.02)], 0);
    const line = C('#fffbf1');
    const [c, d] = [at(i / n), at((i + 1) / n)];
    made.quad([c[0], c[1], z + 0.01], [d[0], d[1], z + 0.01], [d[0], d[1] + 0.035, z + 0.01], [c[0], c[1] + 0.035, z + 0.01], [line, line, line, line], 0);
  }
}

/** A picture of the land outside, in a frame. */
export function picture(w, x, y, wide, high, frame) {
  w.thing('picture', false, () => {
    block(w.made, [x, y, x + wide, y + high], WALL, 0.08, frame);
    view(w, [x + 0.1, y + 0.1, x + wide - 0.1, y + high - 0.1], WALL + 0.09);
  });
}

/** A clock with its hands. */
export function clock(w, x, y, r, rim, face = '#fffaf0') {
  const { made } = w;
  w.thing('clock', false, () => {
    ringOf(made, [x, y], WALL, r, r * 0.16, rim, face);
    const z = WALL + 0.1;
    const ink = C('#2f4858');
    const hand = (a, long, wide) => {
      const [dx, dy] = [Math.sin(a), Math.cos(a)];
      made.quad([x - dy * wide, y + dx * wide, z], [x + dy * wide, y - dx * wide, z], [x + dy * wide + dx * long, y - dx * wide + dy * long, z], [x - dy * wide + dx * long, y + dx * wide + dy * long, z], [ink, ink, ink, ink], 0);
    };
    hand(-1.05, r * 0.45, r * 0.05);
    hand(1.05, r * 0.65, r * 0.035);
    for (let i = 0; i < 12; i += 1) disc(made, [x + Math.sin((i / 12) * TAU) * r * 0.7, y + Math.cos((i / 12) * TAU) * r * 0.7], z, r * 0.04, ink, 6);
  });
}

/** A cog, flat against the wall. */
export function gear(w, x, y, r, colour, teeth = 10) {
  const { made } = w;
  w.thing('gear', false, () => {
    const z = WALL + 0.05;
    shadowDisc(made, [x + 0.08, y - 0.12], WALL, r);
    const n = teeth * 4;
    const at = (i) => {
      const long = i % 4 < 2 ? r : r * 0.8;
      const a = (i / n) * TAU;
      return [x + Math.cos(a) * long, y + Math.sin(a) * long, z];
    };
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU;
      const c = lit(colour, 0.2 * Math.cos(a - 2.2));
      made.tri([x, y, z], at(i), at(i + 1), [lit(colour, 0), c, c], 0);
    }
    disc(made, [x, y], z + 0.012, r * 0.5, lit(colour, -0.2), 18);
    disc(made, [x, y], z + 0.024, r * 0.2, lit(colour, 0.25), 12);
  });
}

/** A striped roof over a shop window, with a scalloped edge. */
export function awning(made, x0, x1, y, colours) {
  const n = 9;
  const wide = (x1 - x0) / n;
  for (let i = 0; i < n; i += 1) {
    const c = colours[i % 2];
    const [a, b] = [x0 + i * wide, x0 + (i + 1) * wide];
    made.quad([a, y - 0.42, WALL + 0.75], [b, y - 0.42, WALL + 0.75], [b, y, WALL + 0.02], [a, y, WALL + 0.02], [lit(c, -0.02), lit(c, -0.02), lit(c, 0.16), lit(c, 0.16)], 0);
    dome(made, [(a + b) / 2, y - 0.42, WALL + 0.75], [wide / 2, -0.17], lit(c, -0.1), 0, 8);
  }
}
