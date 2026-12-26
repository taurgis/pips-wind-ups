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
const SHAFT = 0.24;
const LARGE = 1.4;
/** How the middle of his back is tipped while he sits, in radians. */
const SITTING = -1.18;
/** On his four legs the key stands straight up out of his back, this much further back than when he sits; it is there a
 *  little before he is. */
const BACK = 0.98;
const SOON = 1.15;
/** So much further back again while his head goes down first, and so far out of its way his ears turn. */
const DIVING = 0.05;
/** And so far back goes its foot then, or his neck would come over it as he sits down from a leap. */
const ROOM = 0.015;
const EARS = -0.15;
const ROUND = -0.35;
const ACROSS = new Vector3(1, 0, 0);
const turned = new Quaternion();

/** @param {any} d @returns {[string, import('three').BufferGeometry][]} */
function parts(d) {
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
function move(bones, out, size) {
  const { x, w } = bones.mid.quaternion;
  const pitch = 2 * Math.atan2(x, w);
  const tipped = Math.min(1, Math.max(0, SOON * (1 - pitch / SITTING)));
  const dives = Math.min(1, Math.max(0, pitch / 0.4));
  bones.key.quaternion.setFromAxisAngle(ACROSS, -BACK * tipped - DIVING * dives).multiply(turned.setFromAxisAngle(STEM, out.key));
  bones.key.position.copy(bones.key.userData.home);
  bones.key.position.z -= ROOM * size * dives;
  // As he looks round, one ear comes back towards the key: that one turns further.
  const round = bones.head.rotation.y;
  for (const [ear, near] of [[bones.earL, round], [bones.earR, -round]]) {
    ear.quaternion.multiply(turned.setFromAxisAngle(ACROSS, (EARS + ROUND * Math.max(0, near)) * tipped));
  }
  // Up for joy, his tail would come to where the key turns.
  const up = Math.min(1, Math.max(0, (bones.tail5.position.y - bones.pelvis.position.y) / (0.15 * size)));
  ASIDE.forEach((far, i) => { bones[`tail${i + 3}`].position.x += far * size * up; });
}

/** The key as the fox takes it (`extras` in pips-engine/fox/shape.js). */
export const KEY = Object.freeze({ bones: [{ name: 'key', parent: 'mid', at: AT }], parts, move });
