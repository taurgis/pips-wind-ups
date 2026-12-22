/**
 * @file A thing of a room that answers a tap once the room is tidied
 * (docs/fun-plan.md, F5b). A room marks three of the things it puts down. They
 * are built into the furniture like the rest, so during a level they cost
 * nothing; `thingsOf` notes where each ended up, and the board takes it out at
 * the end of a room (`scene/extras/surprises.js`).
 */

import { Box3 } from 'three';

/** @typedef {'hop'|'wobble'|'spin'|'swell'|'shake'|'fly'} Move */
/**
 * @typedef {{ sound: import('../../contracts.js').SurpriseSound, move: Move,
 *   ranges: [number, number][], box: import('three').Box3 }} Thing
 *   `ranges`: its corners in the furniture, as [first, how many]
 */

/**
 * Mark shapes as one thing that answers a tap.
 * @param {import('../../contracts.js').SurpriseSound} sound
 * @param {Move} move
 * @param {any} parts a shape, or a list of shapes
 * @returns {any[]}
 */
export function surprise(sound, move, parts) {
  const list = [parts].flat(Infinity);
  const tag = { sound, move };
  for (const part of list) part.userData.surprise = tag;
  return list;
}

/**
 * The marked things among the shapes that are about to be merged, in order.
 * @param {import('three').BufferGeometry[]} parts
 * @returns {Thing[]}
 */
export function thingsOf(parts) {
  const found = new Map();
  let first = 0;
  for (const part of parts) {
    const count = part.attributes.position.count;
    const tag = part.userData.surprise;
    if (tag) {
      if (!found.has(tag)) found.set(tag, { sound: tag.sound, move: tag.move, ranges: [], box: new Box3() });
      const thing = found.get(tag);
      thing.ranges.push([first, count]);
      part.computeBoundingBox();
      thing.box.union(part.boundingBox);
    }
    first += count;
  }
  return [...found.values()];
}
