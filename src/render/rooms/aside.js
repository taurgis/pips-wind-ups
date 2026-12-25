/**
 * @file A room for a phone on its side: the chest goes beside the mat, and what
 * stood where it or Pip now stand makes way. A thing is what touches: it moves
 * whole.
 */

import { anchors } from './anchors.js';
import { gather } from './gather.js';

/** Half the width of the chest and of Pip, and what each takes before and behind. */
const CHEST = { half: 1.1, back: 0.65, front: 1.1 };
/** Pip's cheer turns sideways, away from the mat: more room on that side. */
const PIP = { half: 0.75, back: 0.75, front: 0.8, cheer: 0.6 };
/** The mat's edge reaches this far past its tiles. */
const RIM = 0.3;
/** How far a thing may go to find room, in steps of this size. */
const STEP = 0.2;
const STEPS = 18;

const overlap = (a, b) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
const footprint = ({ min, max }, x = 0, z = 0) => ({ minX: min.x + x, maxX: max.x + x, minZ: min.z + z, maxZ: max.z + z });

/** The ground that must stay free. */
function taken(cols, rows, beside) {
  const { chest, pip } = anchors(cols, rows, beside);
  const w = cols / 2 + RIM;
  const h = rows / 2 + RIM;
  return [
    { minX: -w, maxX: w, minZ: -h, maxZ: h },
    { minX: chest.x - CHEST.half, maxX: chest.x + CHEST.half, minZ: chest.z - CHEST.back, maxZ: chest.z + CHEST.front },
    {
      minX: pip.x - PIP.half - (beside < 0 ? PIP.cheer : 0),
      maxX: pip.x + PIP.half + (beside > 0 ? PIP.cheer : 0),
      minZ: pip.z - PIP.back,
      maxZ: pip.z + PIP.front,
    },
  ];
}

/** The shortest way, away from the mat or along it, to where `box` is free. Null when there is none. */
function wayOut(box, full) {
  const out = (box.min.x + box.max.x) / 2 < 0 ? -1 : 1;
  const ways = [];
  for (let i = 0; i <= STEPS; i++) {
    for (let j = -STEPS; j <= STEPS; j++) ways.push([out * i * STEP, j * STEP]);
  }
  ways.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  return ways.find(([x, z]) => {
    const there = footprint(box, x, z);
    return !full.some((other) => overlap(there, other));
  }) ?? null;
}

/**
 * What answers a tap is a thing of its own, also where it touches another, so
 * that it can always get away.
 */
function thingsIn(shapes) {
  const tapped = new Map();
  for (const shape of shapes) {
    const tag = shape.userData.surprise;
    if (tag) tapped.set(tag, [...(tapped.get(tag) ?? []), shape]);
  }
  const alone = [...tapped.values()].map((group) => {
    for (const shape of group) shape.computeBoundingBox();
    return { box: group.reduce((box, shape) => box.union(shape.boundingBox), group[0].boundingBox.clone()), shapes: group };
  });
  return [...alone, ...gather(shapes.filter((shape) => !shape.userData.surprise))];
}

/**
 * The standing things of a room, with the chest beside the mat and the rest out
 * of its way and Pip's. A thing for which there is no room is left out, unless
 * it answers a tap at the end of a room.
 *
 * @param {any[]} parts shapes; those of the chest say so in `userData.chest`
 * @param {number} cols
 * @param {number} rows
 * @param {-1|1} beside see `anchors`
 * @returns {any[]} the same shapes, in their order, some of them moved
 */
export function makeWay(parts, cols, rows, beside) {
  const below = anchors(cols, rows).chest;
  const there = anchors(cols, rows, beside).chest;
  const chest = parts.filter((shape) => shape.userData.chest);
  for (const shape of chest) shape.translate(there.x - below.x, 0, there.z - below.z);
  const things = thingsIn(parts.filter((shape) => !shape.userData.chest));
  const keep = taken(cols, rows, beside);
  const inTheWay = things.filter(({ box }) => keep.some((place) => overlap(footprint(box), place)));
  const full = [...keep, ...things.filter((thing) => !inTheWay.includes(thing)).map(({ box }) => footprint(box))];
  const gone = new Set();
  // What answers a tap comes first in `things`, and so finds room first.
  for (const thing of inTheWay) {
    const way = wayOut(thing.box, full);
    if (!way) {
      if (!thing.shapes.some((shape) => shape.userData.surprise)) for (const shape of thing.shapes) gone.add(shape);
      continue;
    }
    for (const shape of thing.shapes) shape.translate(way[0], 0, way[1]);
    full.push(footprint(thing.box, way[0], way[1]));
  }
  return parts.filter((shape) => !gone.has(shape));
}
