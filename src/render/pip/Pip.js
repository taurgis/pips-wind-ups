/**
 * @file Pip in the scene: the skinned fox, his poses and the ear flick that
 * follows a chain. Place and turn `group`; its origin is the floor under him.
 */

import { Bone, Group, Skeleton, SkinnedMesh, Vector3 } from 'three';
import { DETAIL, PIP_DETAIL } from '../engine/geo.js';
import { actorInk, plainMaterial } from '../engine/materials.js';
import { BONES, KEY_LEAN, pipGeometry, SIZE } from './pipModel.js';
import { POSES } from './poses.js';

/** Seconds it takes to move from one pose into the next. */
const BLEND = 0.18;
/** Chin up, so his face shows to a camera that looks down. */
const CHIN = -0.2;
const STEM = new Vector3(0, Math.cos(KEY_LEAN), -Math.sin(KEY_LEAN));

function buildBones() {
  const bones = {};
  for (const { name, parent, at } of BONES) {
    const bone = new Bone();
    bone.name = name;
    const from = parent ? BONES.find((entry) => entry.name === parent).at : [0, 0, 0];
    bone.position.set((at[0] - from[0]) * SIZE, (at[1] - from[1]) * SIZE, (at[2] - from[2]) * SIZE);
    bone.userData.home = bone.position.clone();
    if (parent) bones[parent].add(bone);
    bones[name] = bone;
  }
  return bones;
}

/** @param {{ preset?: import('../../contracts.js').QualityPreset }} [options] */
export function createPip({ preset = 'balanced' } = {}) {
  const geometry = pipGeometry(preset === 'saver' ? DETAIL.saver : PIP_DETAIL);
  const bones = buildBones();
  const list = BONES.map(({ name }) => bones[name]);

  const fox = new SkinnedMesh(geometry, plainMaterial);
  fox.name = 'pip';
  fox.castShadow = true;
  fox.add(bones.body);
  fox.updateMatrixWorld(true);
  const skeleton = new Skeleton(list);
  fox.bind(skeleton);

  const ink = new SkinnedMesh(geometry, actorInk);
  ink.name = 'pip ink';
  ink.userData.ink = true;
  ink.bind(skeleton, fox.bindMatrix);
  // A pose reaches outside the resting bounds, and Pip is always in view anyway.
  fox.frustumCulled = false;
  ink.frustumCulled = false;

  const group = new Group();
  group.add(fox, ink);

  let pose = 'idle';
  let time = 0;
  let flick = 0;
  let calm = false;

  /** Ease every joint towards what the pose wants; `part` 1 jumps straight there. */
  function apply(part) {
    // Calm: the pose is held still at a settled moment, without hops or sway.
    const joints = POSES[pose](calm ? 0.5 : time);
    for (const { name } of BONES) {
      const bone = bones[name];
      const { rot = [0, 0, 0], scale = [1, 1, 1], lift = 0 } = joints[name] ?? {};
      const flicked = flick > 0 && (name === 'earL' || name === 'earR') ? Math.sin(flick * Math.PI * 4) * 0.3 : 0;
      const instant = name === 'eyes' || name === 'lids' || name === 'key';
      const k = instant ? 1 : part;
      if (name === 'key') {
        // The key turns about its own stem, which leans out of his back.
        bone.quaternion.setFromAxisAngle(STEM, calm ? 0 : rot[2]);
      } else {
        bone.rotation.x += (rot[0] + flicked + (name === 'head' ? CHIN : 0) - bone.rotation.x) * k;
        bone.rotation.y += (rot[1] - bone.rotation.y) * k;
        bone.rotation.z += (rot[2] - bone.rotation.z) * k;
      }
      bone.scale.set(
        bone.scale.x + (scale[0] - bone.scale.x) * k,
        bone.scale.y + (scale[1] - bone.scale.y) * k,
        bone.scale.z + (scale[2] - bone.scale.z) * k,
      );
      bone.position.y = bone.userData.home.y + (calm ? 0 : lift * SIZE);
    }
  }
  apply(1);

  return {
    group,
    get pose() { return pose; },
    /** @param {keyof typeof POSES} next */
    setPose(next) {
      if (!POSES[next] || next === pose) return;
      pose = next;
      time = 0;
    },
    /** Flick both ears, once per toy in a chain. */
    perk() {
      if (!calm) flick = 0.4;
    },
    setCalm(next) {
      calm = Boolean(next);
      flick = 0;
      apply(1);
    },
    update(dt) {
      time += dt;
      flick = Math.max(0, flick - dt);
      apply(calm ? 1 : Math.min(1, dt / BLEND));
    },
    dispose() {
      geometry.dispose();
      skeleton.dispose();
    },
  };
}
