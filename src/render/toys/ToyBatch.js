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
 *   hat        true puts a party hat on its head
 *   toss       0..1 while that hat flies into the air; it is off the head then
 *   keyTurn    angle of the key on its stem
 *   finish     0 plain, 1 spots, 2 stripes: from the def, on the shelf
 *   cushion    null, or { x, z, turn } on the mat; it does not move with the toy
 *
 * A toy with closed eyes is drawn in a dimmer colour. With two caps its cushion
 * gets a second border.
 */

import {
  Color, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3,
} from 'three';
import { TOY_COLOURS } from '../../shared/toy-colours.js';
import { DETAIL } from '../engine/geo.js';
import { actorInk, brassMaterial, finishedMaterial, plainMaterial, tinMaterial, tintedMaterial } from '../engine/materials.js';
import { contactDisc, contactMaterial } from './contact.js';
import { KINDS } from './kinds.js';
import { SECOND } from './palette.js';
import { cushion, EYE, eyeOpen, eyeShut, frame, key, letterZ, nightcap, partyHat } from './parts.js';

const FINISHES = { spots: 1, stripes: 2 };
/** The second cap of a deep sleeper is a strong colour, and a little larger than its shape says. */
const CAP_COLOURS = ['#8f6fe0', SECOND].map((hex) => new Color(hex));
const SECOND_CAP = 1.25;
/** The party hat is large, so that it reads on a phone. */
const HAT = 1.15;
/** The dusk a sleeping toy is mixed with, and how far. */
const DUSK = new Color('#6f6fa8');
const DIM = 0.4;
/** The smaller cushion inside the second border of a deep sleeper. */
const INSIDE = 0.68;
/** A toy this high or this small is off the mat, and has no shade under it. */
const LIFTED = 0.6;
const SMALL = 0.5;

const matrix = new Matrix4();
const local = new Matrix4();
const turning = new Matrix4();
const position = new Vector3();
const scaling = new Vector3();
const rotation = new Quaternion();
const euler = new Euler();

/**
 * A matrix from a place, a turn [x, y, z] and a size (one number or three).
 * @param {Matrix4} out
 * @param {number[]} place
 * @param {number[]} turn
 * @param {number | number[]} size
 */
function compose(out, [x, y, z], [rx, ry, rz], size) {
  rotation.setFromEuler(euler.set(rx, ry, rz, 'YXZ'));
  if (typeof size === 'number') scaling.setScalar(size);
  else scaling.set(.../** @type {[number, number, number]} */ (size));
  return out.compose(position.set(x, y, z), rotation, scaling);
}

/**
 * Where the first letter z is, from the head, and which way the letters drift:
 * away from the key of a toy that faces left, and from the head of one that faces up.
 */
function drift(turn) {
  if (Math.sin(turn) < -0.5) return [-0.3, -1];
  return [Math.cos(turn) < -0.5 ? 0.16 : 0.04, 1];
}

/**
 * Where the party hat sits: on the head, or beside the nightcap that a sleeper
 * still wears, and behind the two of a deep sleeper. A kind whose cap is not on
 * its head says where with `hat`, and how large with `size`.
 */
function hatSpot({ hat, caps: [first, second] }, worn) {
  if (!worn) return hat ?? first;
  if (worn === 1) return second;
  const [x, y, z] = first.at;
  return { ...first, at: [x + 0.1, y + 0.14, z - 0.22] };
}

/**
 * @param {Object} [options]
 * @param {import('../../contracts.js').QualityPreset} [options.preset]
 * @param {number} [options.capacity] most toys it can show
 * @param {boolean} [options.contact] a soft shade under each toy, for toys on a mat at y = 0
 */
export function createToyBatch({ preset = 'balanced', capacity = 16, contact = false } = {}) {
  const root = new Group();
  const meshes = new Map(); // name -> { mesh, hull, tint }
  let detail = DETAIL[preset];
  let toys = [];
  /** A toy here has a finish: the bodies are drawn with the material that can show it. */
  let finished = false;

  /** An instanced mesh with its ink line, made when first needed. */
  function pool(name, build, { max, material, shadow = true, ink = true }) {
    let entry = meshes.get(name);
    if (entry) return entry;
    const geometry = build(detail);
    const tint = [tintedMaterial, tinMaterial, finishedMaterial].includes(material)
      ? new InstancedBufferAttribute(new Float32Array(max * 3), 3)
      : null;
    if (tint) geometry.setAttribute('instanceTint', tint);
    const marks = material === finishedMaterial ? new InstancedBufferAttribute(new Float32Array(max), 1) : null;
    if (marks) geometry.setAttribute('instanceFinish', marks);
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
    entry = { mesh, hull, tint, marks };
    meshes.set(name, entry);
    return entry;
  }

  function add(entry, instance, colour, finish = 0) {
    const i = entry.mesh.count++;
    entry.mesh.setMatrixAt(i, instance);
    if (colour) colour.toArray(entry.tint.array, i * 3);
    if (entry.marks) entry.marks.array[i] = finish;
  }

  const bodies = (kind) => pool(kind, KINDS[kind].body, { max: capacity, material: finished ? finishedMaterial : tinMaterial });
  const parts = () => ({
    open: pool('eyes-open', eyeOpen, { max: capacity * 2, material: plainMaterial, shadow: false, ink: false }),
    shut: pool('eyes-shut', eyeShut, { max: capacity * 2, material: plainMaterial, shadow: false, ink: false }),
    key: pool('keys', key, { max: capacity, material: brassMaterial }),
    cap: pool('caps', nightcap, { max: capacity * 2, material: tintedMaterial }),
    hat: pool('hats', partyHat, { max: capacity, material: plainMaterial, shadow: false }),
    cushion: pool('cushions', cushion, { max: capacity, material: plainMaterial, shadow: false }),
    // The second border of a deep sleeper has its own dark rim: no ink line on Battery saver, which has few draw calls to give.
    frame: pool('frames', frame, { max: capacity, material: plainMaterial, shadow: false, ink: detail.level > 0 }),
    contact: contact && pool('contacts', contactDisc, { max: capacity, material: contactMaterial, shadow: false, ink: false }),
    z: pool('zzz', letterZ, { max: capacity * 3, material: plainMaterial, shadow: false, ink: false }),
  });

  function addCap(cap, toy, index, spec) {
    const flying = index >= toy.caps;
    const k = flying ? toy.loose : 0;
    if (flying && !(k > 0 && k < 1)) return;
    // On the head, or in an arc away from it, spinning and shrinking.
    const [x, y, z] = spec.at;
    const at = [x + k * 0.55, y + Math.sin(k * Math.PI) * 0.7 - k * 0.2, z - k * 0.25];
    compose(local, at, [spec.tilt, 0, spec.lean - k * 5], spec.scale * (index ? SECOND_CAP : 1) * (1 - 0.7 * k * k));
    add(cap, local.premultiply(matrix), CAP_COLOURS[index]);
  }

  /** On the head, or up in the air: it spins, grows and at the end shrinks to nothing. */
  function addHat(hats, toy, shape) {
    const spot = hatSpot(shape, toy.caps);
    const [x, y, z] = spot.at;
    const k = toy.toss;
    if (!k) {
      compose(local, [x, y - 0.02, z], [spot.tilt * 0.5, 0, spot.lean * 0.6], HAT * (spot.size ?? 1));
      add(hats, local.premultiply(matrix));
      return;
    }
    const from = position.set(x, y, z).applyMatrix4(matrix);
    const size = (toy.scale + (1.5 - toy.scale) * Math.min(1, k * 4)) * (1 - k ** 4);
    if (!size) return;
    const at = [from.x + k * 0.5, from.y + 2.6 * k * (1 - 0.45 * k), from.z - k * 0.3];
    add(hats, compose(local, at, [0, 0, -k * Math.PI * 4], size));
  }

  /** Shrinks away as the toy hops up or gets small for the chest; lies on the cushion while the toy does. */
  function addShade(shades, toy, long) {
    const near = Math.min(1, Math.max(0, (toy.scale - SMALL) / (1 - SMALL)));
    const size = near * Math.max(0, 1 - toy.y / LIFTED);
    if (!size) return;
    const on = toy.cushion && Math.hypot(toy.x - toy.cushion.x, toy.z - toy.cushion.z) < 0.45;
    const wide = on ? 0.82 : 0.98;
    add(shades, compose(local, [toy.x, on ? 0.07 : 0.006, toy.z], [0, toy.turn, 0], [wide * size, 1, (long === 1 ? wide + 0.07 : 1.95) * size]));
  }

  function addToy(part, toy, time, index) {
    const shape = KINDS[toy.kind];
    const long = shape.length ?? 1;
    const stretch = long === 1 ? 1 : long * 1.04;
    if (toy.cushion) {
      const { x, z, turn = 0 } = toy.cushion;
      const deep = toy.caps >= 2;
      const size = deep ? INSIDE : 1;
      compose(local, [x, 0, z], [0, turn, 0], [size, 1, stretch * size]);
      add(part.cushion, local);
      if (deep) add(part.frame, compose(local, [x, 0, z], [0, turn, 0], [1, 1, stretch]));
    }
    if (part.contact) addShade(part.contact, toy, long);
    const wide = toy.scale * (1 + toy.squash / 2);
    compose(matrix, [toy.x, toy.y, toy.z], [0, toy.turn, toy.roll], [wide, toy.scale * (1 - toy.squash), wide]);
    add(bodies(toy.kind), matrix, toy.eyesOpen ? toy.tintColour : toy.dimColour, toy.finish);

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

    if (toy.hat || toy.toss) addHat(part.hat, toy, shape);

    if (!toy.zzz) return;
    const head = position.set(shape.zzz[0], shape.zzz[1], shape.zzz[2]).applyMatrix4(matrix);
    const [hx, hy, hz] = [head.x, head.y, head.z];
    const letters = detail.level ? 3 : 1;
    const [from, way] = drift(toy.turn);
    for (let n = 0; n < letters; n++) {
      // Without time (calm motion) the three letters stand still in a row.
      const k = time ? (time * 0.4 + n / 3 + index * 0.17) % 1 : (n + 0.5) / 3;
      const size = (0.1 + k * 0.08) * Math.min(1, (1 - k) * 5);
      // Sideways more than up: the toy in the row behind keeps its face.
      compose(local, [hx + from + way * k * 0.34, hy + k * 0.32, hz - k * 0.05], [-0.75, 0, 0.12], size);
      add(part.z, local);
    }
  }

  function update(time = 0) {
    const part = parts();
    for (const entry of meshes.values()) entry.mesh.count = 0;
    toys.forEach((toy, i) => {
      if (toy.visible) addToy(part, toy, time, i);
    });
    for (const { mesh, hull, tint, marks } of meshes.values()) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (tint) tint.needsUpdate = true;
      if (marks) marks.needsUpdate = true;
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
     * @param {{ kind: string, color?: number, sleep?: 1|2, finish?: import('../../contracts.js').Finish }[]} defs
     */
    setToys(defs) {
      const wanted = defs.some((def) => def.finish);
      if (wanted !== finished) clear();
      finished = wanted;
      toys = defs.slice(0, capacity).map((def) => {
        const kind = KINDS[def.kind] ? def.kind : 'robot';
        const sleep = def.sleep ?? 0;
        const tintColour = new Color(TOY_COLOURS[def.color] ?? KINDS[kind].colour);
        return {
          kind,
          tintColour,
          dimColour: tintColour.clone().lerp(DUSK, DIM),
          finish: FINISHES[def.finish] ?? 0,
          x: 0, y: 0, z: 0, turn: 0, roll: 0, squash: 0, scale: 1,
          visible: true, eyesOpen: !sleep, zzz: Boolean(sleep), caps: sleep, loose: 0, hat: false, toss: 0, keyTurn: 0, cushion: null,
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
