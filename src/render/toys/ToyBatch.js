/**
 * @file All toys of one view, drawn as instances: one mesh per kind for the
 * bodies and one per shared part, whatever the number of toys.
 *
 * Set the fields of `batch.toys[i]`, then call `update(time)`; nothing moves by
 * itself. The fields, with their rest values:
 *   x, y, z    where the toy stands (y = 0 on the mat)
 *   turn       rotation.y, see TURN in palette.js
 *   roll       wobble around its own length
 *   squash     0.1 is 10% flatter and a bit wider; below 0 stretches
 *   scale      size, for the hop into the chest
 *   visible    false takes the toy and its cushion away
 *   eyesOpen   false shows closed lids
 *   zzz        true shows the three letters
 *   caps       nightcaps on the head, 0 to 2
 *   loose      0..1 while the cap just taken off (number `caps`) flies away
 *   keyTurn    angle of the key on its stem
 *   cushion    null, or { x, z, turn } on the mat; it does not move with the toy
 */

import {
  Color, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3,
} from 'three';
import { DETAIL } from '../engine/geo.js';
import { actorInk, plainMaterial, tintedMaterial } from '../engine/materials.js';
import { KINDS } from './kinds.js';
import { TOY_COLOURS } from './palette.js';
import { cushion, EYE, eyeOpen, eyeShut, key, letterZ, nightcap } from './parts.js';

const CAP_COLOURS = ['#8f6fe0', '#ffc2d1'].map((hex) => new Color(hex));

const matrix = new Matrix4();
const local = new Matrix4();
const turning = new Matrix4();
const position = new Vector3();
const scaling = new Vector3();
const rotation = new Quaternion();
const euler = new Euler();

/** A matrix from a place, a turn [x, y, z] and a size (one number or three). */
function compose(out, [x, y, z], [rx, ry, rz], size) {
  rotation.setFromEuler(euler.set(rx, ry, rz, 'YXZ'));
  if (typeof size === 'number') scaling.setScalar(size);
  else scaling.set(...size);
  return out.compose(position.set(x, y, z), rotation, scaling);
}

/**
 * @param {Object} [options]
 * @param {import('../../contracts.js').QualityPreset} [options.preset]
 * @param {number} [options.capacity] most toys it can show
 */
export function createToyBatch({ preset = 'balanced', capacity = 16 } = {}) {
  const root = new Group();
  const meshes = new Map(); // name -> { mesh, hull, tint }
  let detail = DETAIL[preset];
  let toys = [];

  /** An instanced mesh with its ink line, made when first needed. */
  function pool(name, build, { max, material, shadow = true, ink = true }) {
    let entry = meshes.get(name);
    if (entry) return entry;
    const geometry = build(detail);
    const tint = material === tintedMaterial
      ? new InstancedBufferAttribute(new Float32Array(max * 3), 3)
      : null;
    if (tint) geometry.setAttribute('instanceTint', tint);
    const mesh = new InstancedMesh(geometry, material, max);
    mesh.name = name;
    mesh.castShadow = shadow;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.count = 0;
    root.add(mesh);
    let hull = null;
    if (ink) {
      hull = new InstancedMesh(geometry, actorInk, max);
      hull.instanceMatrix = mesh.instanceMatrix;
      hull.name = `${name} ink`;
      hull.userData.ink = true;
      hull.frustumCulled = false;
      hull.count = 0;
      root.add(hull);
    }
    entry = { mesh, hull, tint };
    meshes.set(name, entry);
    return entry;
  }

  function add(entry, instance, colour) {
    const i = entry.mesh.count++;
    entry.mesh.setMatrixAt(i, instance);
    if (colour) colour.toArray(entry.tint.array, i * 3);
  }

  const bodies = (kind) => pool(kind, KINDS[kind].body, { max: capacity, material: tintedMaterial });
  const parts = () => ({
    open: pool('eyes-open', eyeOpen, { max: capacity * 2, material: plainMaterial, shadow: false, ink: false }),
    shut: pool('eyes-shut', eyeShut, { max: capacity * 2, material: plainMaterial, shadow: false, ink: false }),
    key: pool('keys', key, { max: capacity, material: plainMaterial }),
    cap: pool('caps', nightcap, { max: capacity * 2, material: tintedMaterial }),
    cushion: pool('cushions', cushion, { max: capacity, material: plainMaterial, shadow: false }),
    z: pool('zzz', letterZ, { max: capacity * 3, material: plainMaterial, shadow: false, ink: false }),
  });

  function addCap(cap, toy, index, spec) {
    const flying = index >= toy.caps;
    const k = flying ? toy.loose : 0;
    if (flying && !(k > 0 && k < 1)) return;
    // On the head, or in an arc away from it, spinning and shrinking.
    const [x, y, z] = spec.at;
    const at = [x + k * 0.55, y + Math.sin(k * Math.PI) * 0.7 - k * 0.2, z - k * 0.25];
    compose(local, at, [spec.tilt, 0, spec.lean - k * 5], spec.scale * (1 - 0.7 * k * k));
    add(cap, local.premultiply(matrix), CAP_COLOURS[index]);
  }

  function addToy(part, toy, time, index) {
    const shape = KINDS[toy.kind];
    if (toy.cushion) {
      const long = shape.length ?? 1;
      const { x, z, turn = 0 } = toy.cushion;
      compose(local, [x, 0, z], [0, turn, 0], [1, 1, long === 1 ? 1 : long * 1.04]);
      add(part.cushion, local);
    }
    const wide = toy.scale * (1 + toy.squash / 2);
    compose(matrix, [toy.x, toy.y, toy.z], [0, toy.turn, toy.roll], [wide, toy.scale * (1 - toy.squash), wide]);
    add(bodies(toy.kind), matrix, toy.tintColour);

    const { eyes } = shape;
    const lids = toy.eyesOpen ? part.open : part.shut;
    for (const side of [-1, 1]) {
      const [x, y, z] = eyes.at;
      compose(local, [x + side * eyes.gap, y, z], [eyes.tilt, 0, 0], eyes.scale * (0.068 / EYE));
      add(lids, local.premultiply(matrix));
    }

    compose(local, shape.key.at, [shape.key.tilt, 0, 0], shape.key.scale);
    local.multiply(turning.makeRotationY(toy.keyTurn));
    add(part.key, local.premultiply(matrix));

    shape.caps.forEach((spec, n) => {
      if (n < toy.caps || (n === toy.caps && toy.loose > 0)) addCap(part.cap, toy, n, spec);
    });

    if (!toy.zzz) return;
    const head = position.set(shape.zzz[0], shape.zzz[1], shape.zzz[2]).applyMatrix4(matrix);
    const [hx, hy, hz] = [head.x, head.y, head.z];
    const letters = detail.level ? 3 : 1;
    for (let n = 0; n < letters; n++) {
      // Without time (calm motion) the three letters stand still in a row.
      const k = time ? (time * 0.4 + n / 3 + index * 0.17) % 1 : (n + 0.5) / 3;
      const size = (0.1 + k * 0.08) * Math.min(1, (1 - k) * 5);
      // Sideways more than up: the toy in the row behind keeps its face.
      compose(local, [hx + 0.04 + k * 0.34, hy + k * 0.32, hz - k * 0.05], [-0.75, 0, 0.12], size);
      add(part.z, local);
    }
  }

  function update(time = 0) {
    const part = parts();
    for (const entry of meshes.values()) entry.mesh.count = 0;
    toys.forEach((toy, i) => {
      if (toy.visible) addToy(part, toy, time, i);
    });
    for (const { mesh, hull, tint } of meshes.values()) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (tint) tint.needsUpdate = true;
      if (hull) {
        hull.count = mesh.count;
        hull.visible = mesh.visible;
      }
    }
  }

  function clear() {
    for (const { mesh, hull } of meshes.values()) {
      mesh.geometry.dispose();
      mesh.dispose();
      hull?.dispose();
    }
    meshes.clear();
    root.clear();
  }

  return {
    root,
    get toys() { return toys; },
    /**
     * Start over with these toys, at rest on the origin.
     * @param {{ kind: string, color?: number, sleep?: 1|2 }[]} defs
     */
    setToys(defs) {
      toys = defs.slice(0, capacity).map((def) => {
        const kind = KINDS[def.kind] ? def.kind : 'robot';
        const sleep = def.sleep ?? 0;
        return {
          kind,
          tintColour: new Color(TOY_COLOURS[def.color] ?? KINDS[kind].colour),
          x: 0, y: 0, z: 0, turn: 0, roll: 0, squash: 0, scale: 1,
          visible: true, eyesOpen: !sleep, zzz: Boolean(sleep), caps: sleep, loose: 0, keyTurn: 0, cushion: null,
        };
      });
      return toys;
    },
    /** Rebuild the models at another quality. @param {import('../../contracts.js').QualityPreset} next */
    setPreset(next) {
      if (DETAIL[next] === detail) return;
      clear();
      detail = DETAIL[next];
    },
    update,
    dispose: clear,
  };
}
