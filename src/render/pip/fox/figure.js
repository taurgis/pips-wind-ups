/**
 * @file Pip in the scene: one skinned mesh on a fox's bones, his ink line, and
 * how the bones follow a sheet (poses.js) and his face. His origin is the floor
 * under his middle.
 */

import { Bone, BufferGeometry, Group, Quaternion, Skeleton, SkinnedMesh, Vector3 } from 'three';
import { actorInk, plainMaterial } from '../../engine/materials.js';
import { BONES, HEAD_SCALE, joint, restJoints } from './rig.js';
import { MORE_BONES, NAMES, pipGeometry, SIZE } from './shape.js';
import { solve } from './solve.js';

/**
 * What his face and neck do, on top of the sheet.
 * @typedef {{ pitch: number, yaw: number, roll: number, twist: number, breathe: number,
 *   earLx: number, earLy: number, earLz: number, earRx: number, earRy: number, earRz: number, gazeX: number, gazeY: number,
 *   lids: number, mouth: number, scarfX: number, scarfZ: number }} Face
 */

const clamp = (/** @type {number} */ v, /** @type {number} */ most) => Math.min(most, Math.max(-most, v));
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;

const REST = restJoints();
/** Which way each bone of the body points at rest. */
const WAYS = BONES.map(([, a, b]) => new Vector3(...joint(REST, b)).sub(new Vector3(...joint(REST, a))).normalize());
/**
 * The bone before each one on its way from the hips. A bone turns as that one does and then as
 * little more as it has to, so that none ever flips over, whichever way his body points.
 */
const BEFORE = BONES.map(([name]) => {
  const side = name.slice(-1);
  const stem = name.slice(0, -1);
  const chain = {
    mid: 'pelvis', ches: 'mid', nec: 'chest', upper: 'chest', fore: `upper${side}`, hand: `fore${side}`, paw: `hand${side}`,
    thigh: 'pelvis', shank: `thigh${side}`, foot: `shank${side}`, toes: `foot${side}`,
  };
  if (stem === 'tail') return side === '1' ? 'pelvis' : `tail${Number(side) - 1}`;
  return chain[name] ?? chain[stem] ?? null;
});
/** The rest length of each bone. */
const LONG = BONES.map(([, a, b]) => Math.hypot(...joint(REST, b).map((v, k) => v - joint(REST, a)[k])));
const carried = new Vector3();
const way = new Vector3();
const about = new Vector3(0, 0, 1);
const turn = new Quaternion();

function buildBones() {
  /** @type {Record<string, Bone>} */
  const bones = {};
  const rest = [...BONES.map(([name, a]) => ({ name, parent: null, at: joint(REST, a) })), ...MORE_BONES];
  for (const { name, parent, at } of rest) {
    const bone = new Bone();
    bone.name = name;
    const from = parent ? rest.find((entry) => entry.name === parent).at : [0, 0, 0];
    bone.position.set((at[0] - from[0]) * SIZE, (at[1] - from[1]) * SIZE, (at[2] - from[2]) * SIZE);
    bone.userData.home = bone.position.clone();
    if (parent) bones[parent].add(bone);
    bones[name] = bone;
  }
  return bones;
}

/** Bring every bone to a sheet and a face. */
function apply(bones, /** @type {import('./poses.js').Sheet} */ sheet, /** @type {Face} */ face) {
  const J = solve(sheet);
  BONES.forEach(([name, a, b], i) => {
    const [from, to] = [joint(J, a), joint(J, b)];
    const bone = bones[name];
    bone.position.set(from[0] * SIZE, from[1] * SIZE, from[2] * SIZE);
    way.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    carried.copy(WAYS[i]);
    // Curled short behind him his tail is drawn thinner, and as short as the sheet has it.
    if (name.startsWith('tail')) {
      bone.scale.set(sheet.tr, sheet.tr, Math.min(1.2, way.length() / LONG[i]));
      carried.multiply(bone.scale).normalize();
    }
    way.normalize();
    const before = BEFORE[i] ? bones[BEFORE[i]].quaternion : null;
    if (before) carried.applyQuaternion(before);
    bone.quaternion.setFromUnitVectors(carried, way);
    if (before) bone.quaternion.multiply(before);
  });
  // A shake runs from his nose back.
  for (const name of ['chest', 'neck', 'mid']) {
    bones[name].quaternion.premultiply(turn.setFromAxisAngle(about, face.twist * (name === 'mid' ? 0.4 : 1)));
  }
  const air = 1 + 0.02 * face.breathe;
  bones.chest.scale.set(air, air, 1);

  const { head, earL, earR, gaze, lids, mouth, scarf } = bones;
  head.position.set(J.head[0] * SIZE, J.head[1] * SIZE, J.head[2] * SIZE);
  head.rotation.order = 'YXZ';
  head.rotation.set(clamp(sheet.hp + face.pitch, 0.75), clamp(sheet.hw + face.yaw, 1.15), clamp(sheet.hr + face.roll, 0.6));
  // Flattened: back, and out to the sides.
  for (const [ear, x, y, z, side] of /** @type {const} */ ([[earL, face.earLx, face.earLy, face.earLz, 1], [earR, face.earRx, face.earRy, face.earRz, -1]])) {
    ear.rotation.set(mix(x, -1.15, sheet.ear), y, mix(z, -0.5 * side, sheet.ear));
  }
  const unit = HEAD_SCALE * SIZE;
  const { home } = gaze.userData;
  gaze.position.set(home.x + face.gazeX * 0.0125 * unit, home.y + face.gazeY * 0.01 * unit, home.z - Math.abs(face.gazeX) * 0.002 * unit);
  const shut = Math.min(1, Math.max(0, face.lids, sheet.lids));
  // Less than this would look like a brow, not like a lid.
  if (shut < 0.3) lids.scale.setScalar(0.001);
  else lids.scale.set(1, shut, 1);
  const open = Math.min(1.35, Math.max(0, face.mouth, sheet.mouth));
  if (open < 0.04) mouth.scale.setScalar(0.001);
  else mouth.scale.set(0.75 + 0.25 * open, open, 1);
  scarf.rotation.set(Math.max(-1.1, Math.min(0.12, face.scarfX)), 0, clamp(face.scarfZ, 0.7));
}

/**
 * `geometry`: his shape, if it was made ahead (shape.js `pipShapes`). He disposes of it.
 * @param {{ preset?: import('../../../contracts.js').QualityPreset, geometry?: BufferGeometry }} [options]
 */
export function createFigure({ preset = 'balanced', geometry = pipGeometry(preset) } = {}) {
  const bones = buildBones();
  const skin = new SkinnedMesh(geometry, plainMaterial);
  skin.name = 'pip';
  skin.castShadow = true;
  const group = new Group();
  group.add(skin);
  for (const bone of Object.values(bones)) if (!bone.parent) skin.add(bone);
  group.updateMatrixWorld(true);
  const skeleton = new Skeleton(NAMES.map((name) => bones[name]));
  skin.bind(skeleton);

  // The same points, up to where the ink line stops.
  const outline = new BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) outline.setAttribute(name, attribute);
  outline.setIndex(geometry.index);
  outline.setDrawRange(0, geometry.userData.line);
  const ink = new SkinnedMesh(outline, actorInk);
  ink.name = 'pip ink';
  ink.userData.ink = true;
  ink.bind(skeleton, skin.bindMatrix);
  group.add(ink);
  // His eyes, blush and mouth cast no shadow that anybody could see: the shadow is drawn up to
  // where the ink line stops.
  skin.onBeforeShadow = () => geometry.setDrawRange(0, geometry.userData.line);
  skin.onAfterShadow = () => geometry.setDrawRange(0, Infinity);
  // A pose reaches outside the resting bounds, and Pip is always in view anyway.
  skin.frustumCulled = false;
  ink.frustumCulled = false;

  return {
    group,
    bones,
    /** @param {import('./poses.js').Sheet} sheet @param {Face} face */
    apply: (sheet, face) => apply(bones, sheet, face),
    dispose() {
      geometry.dispose();
      outline.dispose();
      skeleton.dispose();
    },
  };
}
