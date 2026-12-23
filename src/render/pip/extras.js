/** @file What only this game's Pip has: his wind-up key, leaning out of his back. */

import { Vector3 } from 'three';
import { key } from '../toys/parts.js';

/** How far the key leans back out of him, in radians. */
const LEAN = 1.05;
const AT = /** @type {[number, number, number]} */ ([0, 0.34, -0.13]);
/** The key turns about its own stem. */
const STEM = new Vector3(0, Math.cos(LEAN), -Math.sin(LEAN));

export const extraBones = [{ name: 'key', parent: 'chest', at: AT }];

export function extraParts(d) {
  const geometry = key(d);
  geometry.scale(0.95, 0.95, 0.95);
  geometry.rotateX(-LEAN);
  geometry.translate(...AT);
  return [['key', [geometry]]];
}

/** @type {(bones: Record<string, any>, out: { key: number }, size?: number) => void} */
export function moveExtras(bones, out) {
  bones.key.quaternion.setFromAxisAngle(STEM, out.key);
}
