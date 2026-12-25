/**
 * @file Pip's shape as one geometry: the skin and muzzle made ahead (data.js),
 * his head (head.js) and his scarf, each on its bone. In model units times two,
 * as every Pip is built, standing on the floor under his middle.
 */

import { BufferAttribute, BufferGeometry, Color, Quaternion, SRGBColorSpace, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { blob, merge, paint, PIP_DETAIL } from '../../engine/geo.js';
import { extraBones, extraParts } from '../extras.js';
import { SIZES, STEP } from './data.js';
import { headParts, JOINTS } from './head.js';
import { BONES, HEAD_CENTRE, HEAD_SCALE, restJoints } from './rig.js';

/** The figure is built at twice its numbers, so the ink line is as thin as on everything else. */
export const SIZE = 2;
const SCARF = '#19b8d0';

const REST = restJoints();
const at = (/** @type {number[]} */ p) => /** @type {[number, number, number]} */ ([p[0] * SIZE, p[1] * SIZE, p[2] * SIZE]);
/** A place of the shared head, in model units on his neck. */
const onHead = (/** @type {readonly number[]} */ p) => p.map((v, i) => REST.head[i] + (v - HEAD_CENTRE[i]) * HEAD_SCALE);

/** Where his scarf goes round his neck, and where its end hangs from. */
const COLLAR = REST.neck.map((v, i) => v + (REST.head[i] - v) * 0.34);
const FLAP = [COLLAR[0] + 0.045, COLLAR[1] - 0.04, COLLAR[2] + 0.062];

/**
 * The bones after those of his body (rig.js BONES), each with where it turns at rest and what it
 * hangs on; no parent is the figure itself.
 */
export const MORE_BONES = Object.freeze([
  { name: 'head', parent: null, at: REST.head },
  ...Object.entries(JOINTS).map(([name, p]) => ({ name, parent: 'head', at: onHead(p) })),
  { name: 'scarf', parent: 'neck', at: FLAP },
  ...extraBones,
]);
export const NAMES = Object.freeze([...BONES.map(([name]) => name), ...MORE_BONES.map((bone) => bone.name)]);

const decode = (/** @type {string} */ text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;
const colour = new Color();

/** Hang a whole shape on one bone. */
function tie(/** @type {BufferGeometry} */ geometry, /** @type {string} */ bone) {
  const count = geometry.attributes.position.count;
  const index = new Uint16Array(count * 4);
  const weight = new Float32Array(count * 4);
  const id = NAMES.indexOf(bone);
  for (let i = 0; i < count; i++) {
    index[i * 4] = id;
    weight[i * 4] = 1;
  }
  geometry.setAttribute('skinIndex', new BufferAttribute(index, 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(weight, 4));
  return geometry;
}

/** The skin or muzzle of data.js; `head` puts it in the head's own place. */
function unpack(/** @type {{ position: string, colour: string, index: string, bone?: string, weight?: string }} */ data, head = false) {
  const whole = new Int16Array(decode(data.position));
  const sRGB = new Uint8Array(decode(data.colour));
  const count = whole.length / 3;
  const position = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    for (let a = 0; a < 3; a++) position[i * 3 + a] = (whole[i * 3 + a] * STEP + (head ? REST.head[a] : 0)) * SIZE;
    colour.setRGB(sRGB[i * 3] / 255, sRGB[i * 3 + 1] / 255, sRGB[i * 3 + 2] / 255, SRGBColorSpace).toArray(colors, i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setIndex(new BufferAttribute(new Uint16Array(decode(data.index)), 1));
  geometry.computeVertexNormals();
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(count), 1));
  if (head) return tie(geometry, 'head');
  geometry.setAttribute('skinIndex', new BufferAttribute(Uint16Array.from(new Uint8Array(decode(/** @type {string} */ (data.bone)))), 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(Float32Array.from(new Uint8Array(decode(/** @type {string} */ (data.weight))), (w) => w / 255), 4));
  return geometry;
}

/** The ink line grows inwards where `data` says there is none: in an armpit it would poke through. */
function hideInk(/** @type {BufferGeometry} */ geometry, /** @type {string} */ flags) {
  const ink = new Uint8Array(decode(flags));
  const { normal, inkNormal } = geometry.attributes;
  ink.forEach((on, i) => {
    if (!on) inkNormal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  });
}

/** A shape of the shared head, moved onto his neck. */
function place(/** @type {BufferGeometry} */ geometry, /** @type {string} */ bone) {
  geometry.translate(-HEAD_CENTRE[0], -HEAD_CENTRE[1], -HEAD_CENTRE[2]);
  geometry.scale(HEAD_SCALE * SIZE, HEAD_SCALE * SIZE, HEAD_SCALE * SIZE);
  geometry.translate(...at(REST.head));
  return tie(geometry, bone);
}

/** Round his neck, with one end hanging in front. */
function scarf(/** @type {typeof PIP_DETAIL['high']} */ d) {
  const ring = new TorusGeometry(0.095 * SIZE, 0.034 * SIZE, d.ring[0] + 2, d.ring[1] * 2);
  ring.deleteAttribute('uv');
  const along = new Vector3(...REST.head).sub(new Vector3(...REST.neck)).normalize();
  ring.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), along));
  ring.translate(...at(COLLAR));
  const flap = blob({
    c: at([FLAP[0], FLAP[1] - 0.052, FLAP[2] + 0.016]), r: at([0.042, 0.074, 0.017]), seg: d.small, rot: [-0.35, 0, 0.35],
  }, SCARF);
  return [tie(paint(ring, SCARF), 'neck'), tie(flap, 'scarf')];
}

/**
 * The making of him in parts, for a screen that may not stand still for all of it at once: run
 * every one of `steps`, then `join` gives the geometry. `userData.line` tells how much of its index
 * gets an ink line.
 * @param {import('../../../contracts.js').QualityPreset} preset
 */
export function pipShapes(preset) {
  const d = PIP_DETAIL[preset];
  const { body, muzzle } = SIZES[preset];
  /** @type {BufferGeometry[]} */
  const made = [];
  let head = /** @type {ReturnType<typeof headParts>|null} */ (null);
  return {
    steps: [
      // The scarf is made first: it is small, and whatever runs first is slow.
      () => { made[2] = merge(scarf(d)); },
      () => {
        made[0] = merge([unpack(body)]);
        hideInk(made[0], body.ink);
      },
      () => { head = headParts(d); },
      () => {
        made[1] = merge([...head.inked.flatMap(([bone, list]) => list.map((g) => place(g, bone))), unpack(muzzle, true)]);
      },
      () => {
        made[3] = merge(head.plain.flatMap(([bone, list]) => list.map((g) => place(g, bone))));
      },
      // What one game has him wear besides: nothing, in most.
      () => { made.push(...extraParts(d).map(([bone, part]) => tie(part, bone))); },
    ],
    join() {
      // What gets an ink line comes first: all but the eyes, blush, nose, pupils, lids and mouth.
      const order = [...made.slice(0, 3), ...made.slice(4), made[3]];
      const line = order.slice(0, -1).reduce((sum, { index }) => sum + index.count, 0);
      const geometry = mergeGeometries(order, false);
      for (const part of made) part.dispose();
      geometry.userData.line = line;
      return geometry;
    },
  };
}

/** All of him at once. @param {import('../../../contracts.js').QualityPreset} preset */
export function pipGeometry(preset) {
  const { steps, join } = pipShapes(preset);
  for (const step of steps) step();
  return join();
}
