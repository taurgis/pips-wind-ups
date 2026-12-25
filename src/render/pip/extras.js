/** @file What only this game's Pip has: his wind-up key, upright in the middle of his back, with
 *  an ink line like the rest of him. */

import { Matrix3, Matrix4, Quaternion, Vector3 } from 'three';
import { key } from '../toys/parts.js';

/** Where it goes into his back, in model units of the standing fox. */
const AT = /** @type {[number, number, number]} */ ([0, 0.35, -0.12]);
/** How far it leans back from upright as he sits, in radians. Sitting, the middle of his back is
 *  tipped up by so much from how the standing fox is built. */
const LEAN = 0.75;
const SAT = 1.2;
/** The way it goes out of him, as he stands: the line it turns about. @internal */
export const STEM = new Vector3(0, Math.cos(LEAN - SAT), -Math.sin(LEAN - SAT));
/** How much longer its shaft is than a toy's, so that it shows past his head, and its size. */
const SHAFT = 0.2;
const LARGE = 1.4;
/** How much further it leans back while he leaps, clear of the head he throws back. */
const LEAPING = 0.18;
const ACROSS = new Vector3(1, 0, 0);
const turned = new Quaternion();

export const extraBones = [{ name: 'key', parent: 'mid', at: AT }];

/** @param {any} d @returns {[string, import('three').BufferGeometry][]} */
export function extraParts(d) {
  const geometry = key(d, SHAFT);
  geometry.scale(LARGE, LARGE, LARGE);
  const turn = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), STEM));
  geometry.applyMatrix4(turn);
  // The way its ink line grows turns with it.
  geometry.getAttribute('inkNormal')?.applyNormalMatrix(new Matrix3().getNormalMatrix(turn));
  geometry.translate(AT[0] * 2, AT[1] * 2, AT[2] * 2);
  return [['key', geometry]];
}

/** How far out to his left each part of his tail goes, from its third, when he throws it up. */
const ASIDE = [0.045, 0.13, 0.22];

/** @type {(bones: Record<string, any>, out: { key: number }, size: number) => void} */
export function moveExtras(bones, out, size) {
  // Up for joy, his head and his tail would come to where the key turns.
  const up = Math.min(1, Math.max(0, (bones.tail5.position.y - bones.pelvis.position.y) / (0.15 * size)));
  bones.key.quaternion.setFromAxisAngle(ACROSS, -LEAPING * up).multiply(turned.setFromAxisAngle(STEM, out.key));
  ASIDE.forEach((far, i) => { bones[`tail${i + 3}`].position.x += far * size * up; });
}
