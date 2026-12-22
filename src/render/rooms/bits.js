/**
 * @file Small things that more than one room puts down, and flat shapes that
 * `kit.js` has no name for. Nothing here may look like a wind-up toy: no key, no
 * twin bells, no drum with a dancer, no box with a spring.
 */

import { CircleGeometry, RingGeometry } from 'three';
import { blob, box, cyl, paint, slab, soft } from '../engine/geo.js';
import { FLOOR } from './anchors.js';
import { flat } from './kit.js';

/** A flat ring or part of a disc just above the floor. */
function onFloor(geometry, x, z, level, colour) {
  geometry.deleteAttribute('uv');
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(x, FLOOR + 0.004 + level * 0.008, z);
  return paint(geometry, colour);
}

/** A thin flat circle, like a ripple in water. */
export const circle = (x, z, radius, width, colour, level = 0, sides = 14) => onFloor(
  new RingGeometry(radius - width, radius, sides, 1), x, z, level, colour,
);

/** A flat disc with a notch: from `from` over `over`, in radians. */
export const notched = (x, z, radius, from, over, colour, level = 0, sides = 10) => onFloor(
  new CircleGeometry(radius, sides, from, over), x, z, level, colour,
);

/** A flat cog wheel seen from above, with its hole. */
export function cog(x, z, r, colour, hole, level = 1, teeth = 8) {
  const parts = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    parts.push(flat(x + Math.cos(a) * r, z - Math.sin(a) * r, r * 0.42, r * 0.36, colour, level, a));
  }
  parts.push(onFloor(new CircleGeometry(r, 16), x, z, level + 0.2, colour));
  parts.push(onFloor(new CircleGeometry(r * 0.34, 10), x, z, level + 0.6, hole));
  return parts;
}

/** A full flat disc: a fraction of the triangles of `spot`, which has sides. */
export const disc = (x, z, radius, colour, level = 0, sides = 9) => notched(x, z, radius, 0, Math.PI * 2, colour, level, sides);

/** A box that is rounded, but sharp on Battery saver, where a round corner costs nine times as much. */
export const eased = (d, { c, size, radius, rot = null }, spec) => (d.level > 0
  ? box({ c, size, radius, rot, detail: d }, spec)
  : slab({ c, size, rot }, spec));

/** A candle on its dish. */
export function candle(d, x, z) {
  return [
    cyl({ c: [x, FLOOR + 0.04, z], r: 0.26, len: 0.07, sides: d.sides + 2 }, soft('#f0b840')),
    cyl({ c: [x, FLOOR + 0.32, z], r: 0.11, len: 0.5, sides: d.sides }, soft('#fff1d6')),
    blob({ c: [x, FLOOR + 0.7, z], r: [0.08, 0.14, 0.08], seg: d.small }, { dark: '#f0a020', light: '#fff1b8' }),
  ];
}

/** A table lamp with a cloth shade. */
export function lamp(d, x, z, shade = { dark: '#f0b040', light: '#fff1b8' }) {
  return [
    cyl({ c: [x, FLOOR + 0.06, z], r: 0.24, top: 0.18, len: 0.12, sides: d.sides + 2 }, soft('#8a5530')),
    cyl({ c: [x, FLOOR + 0.4, z], r: 0.04, len: 0.6, sides: 6 }, soft('#8a5530')),
    cyl({ c: [x, FLOOR + 0.86, z], r: 0.42, top: 0.22, len: 0.44, sides: d.sides + 6 }, shade),
  ];
}

/** A play ball with a white middle. */
export function ball(d, x, z, radius, colour) {
  return [
    blob({ c: [x, FLOOR + radius, z], r: [radius, radius, radius], seg: d.big }, colour),
    cyl({ c: [x, FLOOR + radius, z], r: radius * 1.01, len: radius * 0.34, sides: d.sides + 4 }, '#fff6de'),
  ];
}

/** Books on a pile, each a little askew. */
export function books(d, x, z, colours) {
  return colours.flatMap((colour, i) => {
    const turn = [0.2, -0.25, 0.45][i % 3];
    const y = FLOOR + 0.09 + i * 0.17;
    const part = (c, size, spec) => eased(d, { c, size, radius: 0.03, rot: [0, turn, 0] }, spec);
    return [part([x, y, z], [0.72, 0.16, 0.52], colour), part([x + 0.02, y, z + 0.02], [0.73, 0.09, 0.5], '#fff8e8')];
  });
}
