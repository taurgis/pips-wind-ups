/**
 * @file The soft shade under Pip and under each toy of the start screen: the engine's contact shade
 * (pips-engine), darkest where they stand, so that it shows on a pale floor and on the dark red, green and
 * blue rugs alike. One shape and one paint for all, kept by the engine.
 */

import { contactShade } from 'pips-engine/look/contact.js';

export function createShades() {
  // Nameless, but for Pip's: the names under the start screen are those of the toys.
  const disc = () => Object.assign(contactShade({ lean: [0.18, -0.05], dark: 0.8 }), { name: '' });
  const pip = disc();
  pip.name = 'shade';
  pip.visible = false;

  return {
    disc,
    /** Pip's own shade, on the floor that he stands on. */
    pip,
    /**
     * @param {number[]} at where his feet are
     * @param {number} unit pixels to one of his
     */
    under([x, y, z], unit) {
      pip.position.set(x, y - 0.5, z + unit * 0.04);
      pip.scale.set(unit * 0.84, 1, unit * 0.6);
    },
    show(visible) { pip.visible = visible; },
  };
}
