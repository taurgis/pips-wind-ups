/**
 * @file A finger on the mat that a child is making: which tile it means. The
 * toys stand up out of their tiles, so a toy is found the way the game finds it
 * (`Board.pick`), and an empty tile by where the board draws it. A tap counts
 * when the finger lifts near where it landed, as on a level.
 */

import { cellsOf } from '../core/rules.js';
import { toyAt } from './make-mat.js';

/** A finger that stays this close to where it landed, in CSS pixels, still means its tile. */
const DRIFT_PX = 24;
/** A second tap on the same tile this soon is the same tap, from a jumpy finger. */
const BOUNCE_MS = 250;
/** This close to the middle of an empty tile, in tiles, the finger means the tile, not a head over it. */
const MIDDLE = 0.35;
/** And this far from the middle of the nearest tile it is still on the mat. */
const EDGE = 0.55;

/**
 * @param {Object} at
 * @param {number} at.x @param {number} at.y where the finger is, in viewport pixels
 * @param {{ cell: [number, number], x: number, y: number }[]} at.spots the middle of every tile
 * @param {{ w: number, h: number }} at.size of a tile on screen
 * @param {import('../contracts-mats.js').Mat} at.mat
 * @param {() => number} at.pick the toy that the board finds under the finger, or -1
 * @returns {[number, number] | null} the tile the finger means
 */
export function cellFor({ x, y, spots, size, mat, pick }) {
  let near = null;
  let off = Infinity;
  let far = Infinity;
  for (const spot of spots) {
    const dx = Math.abs(x - spot.x) / size.w;
    const dy = Math.abs(y - spot.y) / size.h;
    if (Math.hypot(dx, dy) < off) {
      off = Math.hypot(dx, dy);
      far = Math.max(dx, dy);
      near = spot.cell;
    }
  }
  if (near && off < MIDDLE && toyAt(mat, near) < 0) return near;
  const toy = pick();
  if (toy >= 0 && mat.toys[toy]) return cellsOf(mat.toys[toy])[0];
  return near && far <= EDGE ? near : null;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {(x: number, y: number) => void} onTap
 * @returns {() => void} stop listening
 */
export function watchTaps(canvas, onTap) {
  /** The fingers that are down: where each landed. */
  const fingers = new Map();
  let last = { x: 0, y: 0, time: -Infinity };

  const listeners = {
    pointerdown(event) {
      if (event.button > 0) return;
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    },
    pointerup(event) {
      const from = fingers.get(event.pointerId);
      fingers.delete(event.pointerId);
      if (!from || Math.hypot(event.clientX - from.x, event.clientY - from.y) > DRIFT_PX) return;
      const again = Math.hypot(event.clientX - last.x, event.clientY - last.y) <= DRIFT_PX
        && event.timeStamp - last.time < BOUNCE_MS;
      if (again) return;
      last = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      onTap(event.clientX, event.clientY);
    },
    pointercancel(event) {
      fingers.delete(event.pointerId);
    },
  };
  for (const [type, listener] of Object.entries(listeners)) canvas.addEventListener(type, listener);
  return () => {
    for (const [type, listener] of Object.entries(listeners)) canvas.removeEventListener(type, listener);
  };
}
