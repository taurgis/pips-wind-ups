/** @file What only this game's Pip has: his wind-up key, close on the lower half of his back, with
 *  an ink line like the rest of him. */

import { Matrix3, Matrix4, Quaternion, Vector3 } from 'three';
import { key } from '../toys/parts.js';

/** Where it goes into his back, in model units of the standing fox. @internal */
export const AT = /** @type {[number, number, number]} */ ([0, 0.35, -0.22]);
/** How far it leans back from upright as he sits, in radians. Sitting, the middle of his back is
 *  tipped up by so much from how the standing fox is built. */
const LEAN = 0.95;
const SAT = 1.2;
/** The way it goes out of him, as he stands: the line it turns about. @internal */
export const STEM = new Vector3(0, Math.cos(LEAN - SAT), -Math.sin(LEAN - SAT));
/** How much longer its shaft is than a toy's, so that the bows stand clear of his back, and its size. */
const SHAFT = 0.08;
const LARGE = 1.1;
/** How the middle of his back is tipped while he sits, in radians. */
const SITTING = -1.18;
/** On his four legs the key stands up out of his back, this much further back than when he sits; it is there a
 *  little before he is. */
const BACK = 0.9;
const SOON = 1.15;
/** So much further back again while his head goes down first. */
const DIVING = 0.05;
/** As he stretches, front paws down, his head goes back towards the key and his tail up to it:
 *  from this tilt of his back on, his ears turn and his tail is held so much further out of its way. */
const BOWED = 0.25;
const BOW_EARS = 0.3;
const BOW_TAIL = -0.6;
/** And so far back goes its foot then, or his neck would come over it as he sits down from a leap. */
const ROOM = 0.015;
/** On his four legs his ears turn so far out of its way, the one that comes round to it a little further. */
const EARS = 0.7;
const ROUND = 0.1;
/** As he looks round there, it tips this far away from the ear that comes back. */
const ASIDE_OF_EAR = 0.2;
/** When he throws his tail up, the key stands so much more upright; both start so much sooner on his four legs. */
const UPRIGHT = 0.2;
const EARLY = 0.25;
/** And his tail, which comes as high as the key then, is held so much lower and further round, all of it from its root. */
const LOWER = -0.6;
const AROUND = -0.6;
const ACROSS = new Vector3(1, 0, 0);
const ALONG = new Vector3(0, 0, 1);
const UPWARD = new Vector3(0, 1, 0);
const lowered = new Quaternion();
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

/** @type {(bones: Record<string, any>, out: { key: number }, size: number) => void} */
function move(bones, out, size) {
  const { x, w } = bones.mid.quaternion;
  const pitch = 2 * Math.atan2(x, w);
  const tipped = Math.min(1, Math.max(0, SOON * (1 - pitch / SITTING)));
  const dives = Math.min(1, Math.max(0, pitch / 0.4));
  const round = bones.head.rotation.y;
  const bow = Math.min(1, Math.max(0, pitch / BOWED));
  // Up for joy, his tail would come to where the key turns: it stays low, and the key makes room.
  const height = bones.tail5.position.y - bones.pelvis.position.y + EARLY * tipped * size;
  const up = Math.min(1, Math.max(0, height / (0.15 * size)));
  bones.key.quaternion.setFromAxisAngle(ACROSS, -BACK * tipped - DIVING * dives + UPRIGHT * up * tipped)
    .multiply(turned.setFromAxisAngle(STEM, out.key));
  bones.key.quaternion.premultiply(turned.setFromAxisAngle(ALONG, ASIDE_OF_EAR * round * tipped));
  bones.key.position.copy(bones.key.userData.home);
  bones.key.position.z -= ROOM * size * dives;
  // As he looks round, one ear comes back towards the key: that one turns further.
  for (const [ear, near] of [[bones.earL, round], [bones.earR, -round]]) {
    ear.quaternion.multiply(turned.setFromAxisAngle(ACROSS, (EARS + ROUND * Math.max(0, near)) * tipped + BOW_EARS * bow));
  }
  // The bones of his tail each stand by themselves: turn them together, about the first.
  turned.setFromAxisAngle(UPWARD, AROUND * up * tipped).multiply(lowered.setFromAxisAngle(ACROSS, LOWER * up * tipped + BOW_TAIL * bow));
  const root = bones.tail1.position;
  for (let i = 2; i <= 5; i++) {
    const bone = bones[`tail${i}`];
    bone.position.sub(root).applyQuaternion(turned).add(root);
    bone.quaternion.premultiply(turned);
  }
}

/** The key as the fox takes it (`extras` in pips-engine/fox/shape.js). */
export const KEY = Object.freeze({ bones: [{ name: 'key', parent: 'mid', at: AT }], parts, move });
