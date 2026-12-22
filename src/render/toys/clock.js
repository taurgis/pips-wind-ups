/**
 * @file The alarm clock: a round case that leans back so that its face looks up,
 * two bells with a hammer between them, and two little feet. The bells read from
 * every side; the hands stand at ten past ten and smile.
 */

import { blob, cyl, merge, ring, slab, soft, CLAY } from '../engine/geo.js';
import { CREAM, GOLD, INK, STEEL } from './palette.js';

/** How far the case leans back. */
const TILT = 0.42;
const MIDDLE = 0.38;
const SILVER = '#e6eef4';

/** A point given on the face: x across, y up it, z out of it, from the middle of the case. */
const onFace = (x, y, z) => [x, MIDDLE + y * Math.cos(TILT) + z * Math.sin(TILT), z * Math.cos(TILT) - y * Math.sin(TILT)];

/** A half ball with a lip, open side down, leaning out to the side `s`. */
function bell(detail, s) {
  const rot = [-TILT * 0.6, 0, -s * 0.55];
  const dome = (v, u) => {
    if (u.y < 0) v.y *= 0.18;
  };
  const at = [s * 0.2, 0.7, -0.16];
  return [
    blob({ c: at, r: [0.155, 0.16, 0.155], seg: detail.mid, rot, shape: dome }, soft(SILVER)),
    ...(detail.level ? [blob({ c: [at[0] + s * 0.085, at[1] + 0.135, at[2] - 0.02], r: [0.04, 0.04, 0.04], seg: detail.tiny }, soft(GOLD))] : []),
    cyl({ c: [s * 0.16, 0.65, -0.14], r: 0.03, len: 0.14, sides: 5, rot }, soft(STEEL)),
  ];
}

function body(detail) {
  const round = Math.max(10, detail.sides + 4);
  const rot = [Math.PI / 2 - TILT, 0, 0];
  const disc = (z, r, len, colour, tint) => cyl({ c: onFace(0, 0, z), r, len, sides: round, rot }, colour, tint);
  const hand = (turn, long, wide) => slab({
    c: onFace(Math.sin(turn) * long / 2, -0.075 + Math.cos(turn) * long / 2, 0.158),
    size: [wide, long, 0.012], rot: [-TILT, 0, -turn],
  }, INK);
  const parts = [
    disc(0, 0.31, 0.24, CLAY, 1),
    // The face, with a gold rim around it.
    disc(0.125, 0.255, 0.025, soft('#fffdf6'), 0),
    ring({ c: onFace(0, 0, 0.13), radius: 0.27, tube: 0.04, rot: [-TILT, 0, 0], seg: detail.level ? [4, round + 2] : [3, 8] }, soft(GOLD)),
    // Ten past ten.
    hand(-1.05, 0.12, 0.036),
    hand(1.05, 0.165, 0.028),
    ...bell(detail, -1),
    ...bell(detail, 1),
    blob({ c: [0, 0.81, -0.15], r: [0.06, 0.05, 0.05], seg: detail.small }, soft(STEEL)),
    ...[-1, 1].map((s) => cyl({ c: [s * 0.2, 0.08, 0.02], r: 0.065, top: 0.04, len: 0.17, sides: detail.sides, rot: [0, 0, s * 0.45] }, soft(STEEL))),
  ];
  if (detail.level > 0) {
    // A paler plate at the back, around the key, and a mark at three, six and nine o'clock.
    parts.push(disc(-0.125, 0.2, 0.025, soft(CREAM), 0));
    // The stem of the hammer and the pin of the hands.
    parts.push(cyl({ c: [0, 0.73, -0.15], r: 0.02, len: 0.14, sides: 5 }, soft(STEEL)));
    parts.push(blob({ c: onFace(0, -0.075, 0.16), r: [0.032, 0.032, 0.024], seg: detail.tiny, rot: [-TILT, 0, 0] }, soft(STEEL)));
    parts.push(...[[0.2, 0, 0.05, 0.022], [-0.2, 0, 0.05, 0.022], [0, -0.2, 0.022, 0.05]]
      .map(([x, y, w, h]) => slab({ c: onFace(x, y, 0.14), size: [w, h, 0.008], rot: [-TILT, 0, 0] }, STEEL)));
  }
  return merge(parts);
}

export default {
  colour: '#ff6f61',
  body,
  eyes: { at: onFace(0, 0.09, 0.148), gap: 0.095, scale: 0.95, tilt: -TILT },
  key: { at: [0, 0.36, -0.18], tilt: -1.25, scale: 1.2 },
  caps: [
    { at: [-0.1, 0.64, 0], tilt: 0.1, lean: 0.4, scale: 0.72 },
    { at: [0.12, 0.63, -0.01], tilt: 0.05, lean: -0.6, scale: 0.6 },
  ],
  zzz: [0.24, 0.92, -0.1],
};
