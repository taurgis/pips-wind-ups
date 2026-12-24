/**
 * @file How the eye looks at the room behind Pip, and where the room has to stay
 * empty. No Three.js, so that the numbers can be checked by themselves.
 *
 * Screen places here are in Pip's units from his feet, y downwards: they are the
 * same on every canvas, because the room grows and shrinks with him. The eye
 * looks down as far as Pip's camera (`TILT`) and meets it at his feet.
 */

import { TILT } from './fit.js';

/** How far the eye is from Pip's feet, in units of the room. */
export const FAR = 13;
/** A unit of the room is this much of Pip's: more of the room is seen. */
export const SMALL = 0.8;
const [SIN, COS] = [Math.sin(TILT), Math.cos(TILT)];

/**
 * Where a point of the room shows. `height` is above the floor.
 * @internal
 */
export function seen(x, height, z) {
  const depth = FAR - height * SIN - z * COS;
  const k = (SMALL * FAR) / depth;
  return [x * k, -(height * COS - z * SIN) * k];
}

/** The rectangle `[left, top, right, bottom]` that a box of the room covers on screen. */
function covers(low, high) {
  const [x0, h0, z0] = low;
  const [x1, h1, z1] = high;
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const x of [x0, x1]) {
    for (const h of [h0, h1]) {
      for (const z of [z0, z1]) {
        const [px, py] = seen(x, h, z);
        box[0] = Math.min(box[0], px);
        box[1] = Math.min(box[1], py);
        box[2] = Math.max(box[2], px);
        box[3] = Math.max(box[3], py);
      }
    }
  }
  return box;
}

/** @internal */
export const meets = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/**
 * The two ways the start screen lies, as measured on the page: `tall` has the
 * toys beside Pip, the name above him and the buttons below; on a canvas on its
 * side the toys stand before him, and name and buttons are to his right
 * (startLayout.js). `toys` is where nothing of the room may stand, `name` where
 * the name is, `buttons` where the large buttons are. `chest` is the place of
 * the chest behind him, on the floor of the room, as `[x, z]`.
 */
export const LIES = Object.freeze({
  tall: Object.freeze({
    toys: [[0.83, -0.47, 1.53, 0.16], [-1.53, -0.88, -0.79, 0.36]],
    name: [-1.32, -3, 1.32, -2.38],
    buttons: [-1.8, 0.36, 1.8, 9],
    chest: [0.7, -2.6],
  }),
  wide: Object.freeze({
    toys: [[-1.06, -0.02, 1.06, 0.76]],
    name: [1.7, -1.56, 4.3, -0.98],
    buttons: [1.21, -1.1, 4.8, 0.66],
    chest: [0.5, -2.5],
  }),
});

/** Where Pip sits: nothing of the room may look as if he sat on it. */
const SEAT = Object.freeze([-0.7, -0.3, 0.8, 0.3]);
/** A canvas that reaches this far below Pip's feet has a free corner under the buttons, on a tablet on its side. */
export const CORNER_FROM = 1.22;
/** The place in that corner for one thing that had to leave the buttons, as `[x, z]` on the floor. */
export const CORNER = Object.freeze([3.1, 3.2]);

/**
 * @param {'tall'|'wide'} lie
 * @returns {(low: number[], high: number[]) => boolean} whether a thing that stands in this box of the room
 *   is clear of the toys, of Pip's seat and of the large buttons
 */
export function clearIn(lie) {
  const { toys, buttons } = LIES[lie];
  const taken = [...toys, buttons, SEAT];
  return (low, high) => {
    const box = covers(low, high);
    return !taken.some((zone) => meets(box, zone));
  };
}
