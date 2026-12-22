/** @file How large a toy is drawn in a box of the second canvas, and how that canvas looks at it. */

/** How far the camera looks down, in radians. */
export const TILT = 0.33;
/** A toy on the shelf shows its face and a bit of its side. */
export const TURN = 0.55;
/** Pixels between the feet of a toy and the bottom of its box. */
const FOOT = 2;

/**
 * @param {import('three').BufferGeometry} body with its bounding box computed
 * @param {import('../../contracts.js').Box} box
 * @returns {{ scale: number, feet: number, across: number }} `feet`: how far down the canvas they show
 */
export function fitBody(body, box) {
  const { min, max } = body.boundingBox;
  const [wide, deep, high] = [max.x - min.x, max.z - min.z, max.y];
  const across = wide * Math.cos(TURN) + deep * Math.sin(TURN);
  const depth = wide * Math.sin(TURN) + deep * Math.cos(TURN);
  const tall = high * Math.cos(TILT) + depth * Math.sin(TILT);
  const scale = Math.min((box.width * 0.9) / across, (box.height * 0.94) / tall);
  return { scale, feet: box.y + box.height - FOOT - (depth / 2) * Math.sin(TILT) * scale, across: across * scale };
}
