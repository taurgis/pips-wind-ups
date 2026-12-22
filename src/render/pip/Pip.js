/**
 * @file Pip in the scene: the skinned fox and the bones that follow motion.js.
 * Place and turn `group`; its origin is the floor under him.
 */

import { Bone, BufferGeometry, Group, Matrix4, Quaternion, Skeleton, SkinnedMesh, Vector3 } from 'three';
import { PIP_DETAIL } from '../engine/geo.js';
import { actorInk, plainMaterial } from '../engine/materials.js';
import { moveExtras } from './extras.js';
import { createMotion } from './motion.js';
import { BONES, pipGeometry, SIZE } from './pipModel.js';

/** Chin up, so his face shows to a camera that looks down. */
const CHIN = -0.2;
/** An arm may grow this much before it lets go of what it reaches for. */
const REACH = 1.14;

/** A neck turns only so far. */
const clamp = (value, most) => Math.min(most, Math.max(-most, value));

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

const inside = new Matrix4();
const [target, line, bend, way, elbow, middle] = Array.from({ length: 6 }, () => new Vector3());
const [level, upper, lower, spare] = Array.from({ length: 4 }, () => new Quaternion());

/** An arm of two bones that brings its paw to a place, with the elbow back or out. */
function createArm(bones, side) {
  const s = side === 'L' ? 1 : -1;
  const [arm, fore, paw] = [bones[`arm${side}`], bones[`fore${side}`], bones[`paw${side}`]];
  const upperRest = fore.userData.home.clone().normalize();
  const lowerRest = paw.userData.home.clone().normalize();
  const [long1, long2] = [fore.userData.home.length(), paw.userData.home.length()];
  return (at, hop, face, guard) => {
    const free = Math.min(1, Math.max(0, at[`paw${side}free`]));
    const y = at[`paw${side}y`] + hop * free + Math.max(0, hop - 0.02) * (1 - free);
    target.set(at[`paw${side}x`], y, at[`paw${side}z`]).multiplyScalar(SIZE).applyMatrix4(inside);
    // Something round his head: a paw stops at the glass.
    if (guard > 0 && target.distanceTo(face) < guard) target.sub(face).setLength(guard).add(face);
    line.copy(target).sub(arm.position);
    const reach = Math.max(0.09 * SIZE, line.length());
    const grow = Math.min(REACH, Math.max(1, reach / (long1 + long2 - 1e-4)));
    const [a, b] = [long1 * grow, long2 * grow];
    const far = Math.min(reach, (a + b) * 0.9999);
    way.copy(line).normalize();
    // The elbow lies on a circle around the line from shoulder to paw.
    const along = (a * a - b * b + far * far) / (2 * far);
    const off = Math.sqrt(Math.max(0, a * a - along * along));
    bend.set(s * 0.85 * free, -0.75 * free, -1 + 0.55 * free);
    bend.addScaledVector(way, -bend.dot(way)).normalize();
    elbow.copy(way).multiplyScalar(along).addScaledVector(bend, off);

    line.copy(elbow).normalize();
    upper.setFromUnitVectors(upperRest, line);
    arm.quaternion.copy(upper);
    fore.position.copy(fore.userData.home).multiplyScalar(grow);
    elbow.multiplyScalar(-1).addScaledVector(way, far).normalize();
    spare.copy(upper).invert();
    elbow.applyQuaternion(spare);
    lower.setFromUnitVectors(lowerRest, elbow);
    fore.quaternion.copy(lower);
    paw.position.copy(paw.userData.home).multiplyScalar(grow);
    // Flat on the floor, or in line with the arm.
    spare.multiplyQuaternions(upper, lower).invert().multiply(level);
    paw.quaternion.copy(spare).slerp(lower.identity(), free);
  };
}

/**
 * `geometry`: his shape, if it was made ahead (`pipShapes`). He disposes of it.
 * @param {{ preset?: import('../../contracts.js').QualityPreset, chin?: number, seed?: number,
 *           geometry?: BufferGeometry }} [options]
 */
export function createPip({ preset = 'balanced', chin = CHIN, seed = 7, geometry = pipGeometry(PIP_DETAIL[preset]) } = {}) {
  const bones = buildBones();
  const list = BONES.map(({ name }) => bones[name]);
  const motion = createMotion({ seed });

  const fox = new SkinnedMesh(geometry, plainMaterial);
  fox.name = 'pip';
  fox.castShadow = true;
  for (const { name, parent } of BONES) if (!parent) fox.add(bones[name]);
  fox.updateMatrixWorld(true);
  const skeleton = new Skeleton(list);
  fox.bind(skeleton);

  // The same points, up to where the ink line stops.
  const outline = new BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) outline.setAttribute(name, attribute);
  outline.setIndex(geometry.index);
  outline.setDrawRange(0, geometry.userData.line);
  const ink = new SkinnedMesh(outline, actorInk);
  ink.name = 'pip ink';
  ink.userData.ink = true;
  ink.bind(skeleton, fox.bindMatrix);
  // A pose reaches outside the resting bounds, and Pip is always in view anyway.
  fox.frustumCulled = false;
  ink.frustumCulled = false;

  const group = new Group();
  group.add(fox, ink);

  const arms = [createArm(bones, 'L'), createArm(bones, 'R')];
  const tail = [bones.tail1, bones.tail2, bones.tail3, bones.tail4];
  const move = (bone, x, y, z) => {
    const { home } = bone.userData;
    bone.position.set(home.x + x * SIZE, home.y + y * SIZE, home.z + z * SIZE);
  };

  let guard = 0;

  function apply() {
    const { at, out } = motion;
    const { hips, chest, head, earL, earR, gaze, lids, mouth, scarf, footL, footR } = bones;
    const thin = 1 / Math.sqrt(out.stretch);
    move(hips, at.hipsX, at.hipsY + out.hop, at.hipsZ);
    hips.rotation.set(at.hipsTip, 0, at.hipsLean);
    hips.scale.set(thin, out.stretch, thin);

    const air = 1 + 0.014 * out.breathe;
    move(chest, 0, 0.0035 * out.breathe, 0);
    chest.rotation.set(at.chestX - 0.012 * out.breathe, at.chestY + at.chestTwist, at.chestLean);
    chest.scale.set(air, 1, air);

    // The head keeps its shape while the body gives.
    head.rotation.set(
      clamp(at.headX - at.chestX * 0.45 + 0.012 * out.breathe, 0.6) + chin,
      clamp(at.headY + at.headTwist, 0.95),
      clamp(at.headZ + at.headTwist * 0.4, 0.5),
    );
    const keep = 0.75;
    head.scale.set((1 + (1 / thin - 1) * keep) / air, 1 + (1 / out.stretch - 1) * keep, (1 + (1 / thin - 1) * keep) / air);

    earL.rotation.set(at.earLx, 0, at.earLz);
    earR.rotation.set(at.earRx, 0, at.earRz);
    move(gaze, at.gazeX * 0.0125, at.gazeY * 0.01, -Math.abs(at.gazeX) * 0.002);
    const shut = Math.min(1, Math.max(0, at.lids));
    // Less than this would look like a brow, not like a lid.
    lids.scale.setScalar(shut < 0.3 ? 0.001 : 1);
    if (shut >= 0.3) lids.scale.y = shut;
    const open = Math.min(1.35, Math.max(0, at.mouth));
    mouth.scale.set(open < 0.04 ? 0.001 : 0.75 + 0.25 * open, Math.max(0.001, open), open < 0.04 ? 0.001 : 1);
    scarf.rotation.set(Math.max(-1.5, Math.min(0.12, at.scarfX)), 0, clamp(at.scarfZ, 0.7));

    // His tail lies on the floor, also when he ducks.
    move(tail[0], 0, Math.max(0, -at.hipsY - out.hop) / out.stretch, 0);
    tail.forEach((bone, i) => {
      const part = i === 0 ? 0.55 : 0.4;
      bone.rotation.set(-out.lift[i] * part * 0.5, out.tail[i] * part + at.tailTwist * 0.3, out.lift[i] * part);
    });

    const lift = Math.max(0, Math.min(at.feet, out.hop));
    for (const foot of [footL, footR]) {
      const side = foot === footL ? 1 : -1;
      move(foot, at.hipsX * (lift > 0 ? 1 : 0) - side * Math.min(0.03, lift * 0.3), lift, -Math.min(0.05, lift * 0.4));
      // No toes through the floor.
      foot.rotation.x = Math.min(Math.max(0, at.feetTip), lift * 7);
    }

    hips.updateMatrix();
    chest.updateMatrix();
    inside.multiplyMatrices(hips.matrix, chest.matrix).invert();
    level.setFromEuler(hips.rotation).multiply(chest.quaternion).invert();
    middle.set(0, 0.16 * SIZE, 0.03 * SIZE).applyQuaternion(head.quaternion).add(head.position);
    for (const arm of arms) arm(at, out.hop, middle, guard);
    moveExtras(bones, out, SIZE);
  }
  apply();

  const spot = new Vector3();
  /** From his own eyes: how far left (+) and how far down (+) a place in the world is. */
  function angles(place) {
    group.updateWorldMatrix(true, false);
    group.worldToLocal(spot.set(place.x, place.y, place.z));
    spot.y -= 0.62 * SIZE;
    return [Math.atan2(spot.x, Math.max(0.2, spot.z)), -Math.atan2(spot.y, Math.hypot(spot.x, spot.z))];
  }

  return {
    group,
    /** To hang something on him, such as a helmet on `head`. */
    bones,
    get pose() { return motion.pose; },
    /** Worth every frame the screen has: see motion.js. */
    get busy() { return motion.busy; },
    get landed() { return motion.landed; },
    /** @param {keyof typeof import('./gestures.js').POSES} next */
    setPose(next) { motion.setPose(next); },
    /** Prick up both ears, once per thing in a chain. */
    perk() { motion.perk(); },
    /** One hop on the spot, on top of any pose. */
    hop(height) { motion.hop(height); },
    /** Move his mouth for so many seconds. */
    say(seconds) { motion.say(seconds); },
    /** Look at a place in the world, and point there; null lets him look round again. */
    look(place) {
      if (!place) {
        motion.look(null);
        motion.aim(null);
        return;
      }
      motion.look(...angles(place));
      spot.y += (0.62 - 0.36) * SIZE;
      const { x, y, z } = spot.normalize();
      motion.aim([x, y, z]);
    },
    /** 0 on land, 1 under water: he falls slower, and what hangs loose floats. */
    setWet(next) { motion.setWet(next); },
    /** How far his paws stay from the middle of his head, for a helmet; 0 for none. */
    setGuard(radius) { guard = radius; },
    setCalm(next) {
      motion.setCalm(next);
      apply();
    },
    update(dt) {
      motion.step(dt);
      apply();
    },
    dispose() {
      geometry.dispose();
      outline.dispose();
      skeleton.dispose();
    },
  };
}
