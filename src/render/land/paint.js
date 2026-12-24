/**
 * @file Triangles with their light painted in: what stands far off behind Pip.
 * Every shape has a side in the light (left, above) and one in the
 * shade, so that it looks round without a lamp. `haze` says how much air
 * lies in front of a corner: 0 near, 1 gone.
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';

const WHITE = new Color(1, 1, 1);
export const lit = (colour, k) => {
  const c = new Color(colour);
  return k >= 0 ? c.lerp(WHITE, k) : c.multiplyScalar(1 + k);
};

/** A list of triangles that becomes one geometry. */
export function soup() {
  const position = [];
  const colour = [];
  const haze = [];
  const self = {
    tri(a, b, c, colours, h) {
      [a, b, c].forEach((point, i) => {
        const at = Array.isArray(colours) ? colours[i] : colours;
        position.push(point[0], point[1], point[2]);
        colour.push(at.r, at.g, at.b);
        haze.push(typeof h === 'number' ? h : h[i]);
      });
    },
    quad(a, b, c, d, [ca, cb, cc, cd], h) {
      const [ha, hb, hc, hd] = typeof h === 'number' ? [h, h, h, h] : h;
      self.tri(a, b, c, [ca, cb, cc], [ha, hb, hc]);
      self.tri(a, c, d, [ca, cc, cd], [ha, hc, hd]);
    },
    get count() { return position.length / 9; },
    build() {
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
      geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
      geometry.setAttribute('haze', new BufferAttribute(new Float32Array(haze), 1));
      return geometry;
    },
  };
  return self;
}

/** A boulder, a bush or a ball: half a ball, lit from the upper left. */
export function dome(made, [x, y, z], [rx, ry], colour, h, n = 9) {
  const rings = 3;
  const at = (i, j) => {
    const a = Math.PI * (1 - i / n);
    const r = 1 - (j / rings) ** 1.6;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    const wob = 1 + Math.sin(a * 5 + x) * 0.05;
    const light = Math.max(-0.5, Math.min(0.42, (-px * 0.5 + py * 0.62) - 0.16));
    return { p: [x + px * rx * wob, y + py * ry * wob, z + (1 - r) * 0.3], c: lit(colour, light) };
  };
  for (let j = 0; j < rings; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      made.quad(a.p, d.p, c.p, b.p, [a.c, d.c, c.c, b.c], h);
    }
  }
}

/** A point of rock or a reed: a lit and a shaded face. */
export function spike(made, [x, y, z], [wide, high], colour, h, lean = 0) {
  const top = [x + lean, y + high, z];
  const ridge = [x + wide * 0.12, y, z + 0.1];
  const [light, dark, crest] = [lit(colour, 0.2), lit(colour, -0.26), lit(colour, 0.42)];
  made.tri([x - wide, y, z], ridge, top, [light, light, crest], h);
  made.tri(ridge, [x + wide, y, z], top, [dark, lit(colour, -0.4), light], h);
}

/** A post, a mast or a pipe: a strip lit on its left. `glow` makes its top a light. */
export function post(made, [x, y, z], [wide, high], colour, h, lean = 0, glow = null) {
  const [light, dark] = [lit(colour, 0.18), lit(colour, -0.3)];
  const top = [x + lean, y + high];
  made.quad([x - wide, y, z], [x, y, z], [top[0], top[1], z], [top[0] - wide * 0.8, top[1], z], [light, light, light, light], h);
  made.quad([x, y, z], [x + wide, y, z], [top[0] + wide * 0.8, top[1], z], [top[0], top[1], z], [dark, dark, dark, dark], h);
  if (glow) dome(made, [top[0], top[1] - wide * 0.4, z + 0.02], [wide * 1.5, wide * 1.6], glow, h * 0.5, 6);
}

/**
 * One rise of the land: its skin in patches, lit where it faces the light, pale
 * along its crest and gone in the haze at its foot.
 * @param {{ z: number, deep: number, crest: (x: number) => number, colours: string[], haze: number, foot?: number, wide?: number, step?: number }} ridge
 */
export function rise(made, ridge, floor, seed) {
  const { z, deep, crest, colours, haze, foot = 0.4, wide = 24, step = 0.55 } = ridge;
  const rows = 4;
  const count = Math.ceil((2 * wide) / step);
  const X = (i, j) => -wide + i * step + (j % 2) * step * 0.4;
  const point = (i, j) => {
    const x = X(i, j);
    const v = j / rows;
    return [x, floor + (crest(x) - floor) * Math.sin((v * Math.PI) / 2), z - deep * (1 - Math.cos((v * Math.PI) / 2))];
  };
  const shade = (i, j) => {
    const x = X(i, j);
    const slope = (crest(x + 0.4) - crest(x - 0.4)) / 0.8;
    const pick = colours[Math.abs(Math.floor(Math.sin(Math.floor(x / 1.7 + j * 0.6 + seed) * 12.9) * 43.7)) % colours.length];
    const light = Math.max(-0.36, Math.min(0.3, slope * 0.42 + (j / rows) * 0.16 - 0.1));
    return lit(pick, j === rows ? light + 0.16 : light);
  };
  // Haze lies in the hollow, so that one rise stands off the next.
  const thick = (j) => Math.min(1, haze + (1 - j / rows) ** 2 * foot);
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < count; i += 1) {
      made.quad(point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1),
        [shade(i, j), shade(i + 1, j), shade(i + 1, j + 1), shade(i, j + 1)], [thick(j), thick(j), thick(j + 1), thick(j + 1)]);
    }
  }
}
