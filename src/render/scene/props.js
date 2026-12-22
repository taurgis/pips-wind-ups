/**
 * @file What a level has on the mat besides its toys: turning plates, the
 * ribbons between friends and the jacks-in-the-box.
 */

import { createBoxes } from './boxes.js';
import { buildPlates } from './extras/plates.js';
import { createRibbons } from './extras/ribbons.js';
import { discard } from './scenery.js';

/** @param {any} parent the group of the board */
export function createProps(parent) {
  const boxes = createBoxes();
  let added = [];
  let plates = null;
  let ribbons = null;

  function clear() {
    for (const object of added) parent.remove(object);
    if (plates) discard(plates);
    ribbons?.dispose();
    boxes.clear();
    plates = null;
    ribbons = null;
    added = [];
  }

  return {
    boxes,
    clear,
    /**
     * @param {import('../../contracts.js').Level} level
     * @param {import('../../contracts.js').QualityPreset} preset
     */
    load(level, preset) {
      clear();
      plates = buildPlates(level);
      ribbons = createRibbons(level);
      added = [plates, ribbons?.mesh, boxes.load(level, preset)].filter(Boolean);
      for (const object of added) parent.add(object);
    },
    /** The ribbons hang from where the toys are now. */
    tie(toys) {
      ribbons?.update(toys);
    },
  };
}
