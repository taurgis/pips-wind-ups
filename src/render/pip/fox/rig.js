/**
 * @file Pip's body as numbers: the joints of a fox that stands, and the soft
 * shapes that lie round them. The mesh is made from these (tools/pip-fox).
 * Model units: the floor at 0, x to his left, y up, z ahead. No Three.js here.
 */

/** @typedef {[number, number, number]} V */

/** His middle: halfway between the tip of his nose and his rump. Joints are moved back by it. */
export const ORIGIN = 0.095;
/** His head is the head of the figure that all Pip games share, about this point and this much smaller. */
export const HEAD_CENTRE = Object.freeze([0, 0.6, 0.03]);
export const HEAD_SCALE = 0.85;

/** A leg's joints from a paw: the wrist above and behind a front paw, the hock above a hind paw. */
export const WRIST = Object.freeze([0, 0.059, -0.016]);
export const HOCK = Object.freeze([0, 0.088, -0.025]);
export const TOE = Object.freeze([0, 0, 0.04]);
/** Where the shoulder sits from the chest joint, and the hip from the pelvis joint (x to his side). */
export const SHOULDER = Object.freeze([0.062, -0.005, 0.03]);
export const HIP = Object.freeze([0.06, -0.007, 0]);
/** Upper and lower length of a front and of a hind leg. */
export const FRONT = Object.freeze([0.104, 0.109]);
export const HIND = Object.freeze([0.107, 0.133]);

export const SIDES = Object.freeze(/** @type {const} */ ([['L', 1], ['R', -1]]));

const add = (/** @type {readonly number[]} */ a, /** @type {readonly number[]} */ b) => /** @type {V} */ (
  [a[0] + b[0], a[1] + b[1], a[2] + b[2]]);

/** Standing, at rest, as the mesh is made. @returns {Record<string, any>} */
export function restJoints() {
  /** @type {Record<string, any>} */
  const J = {
    pelvis: [0, 0.292, -0.135], mid: [0, 0.302, -0.035], chest: [0, 0.29, 0.07],
    neck: [0, 0.338, 0.115], head: [0, 0.5, 0.208],
    tail: [[0, 0.318, -0.178], [0, 0.3, -0.265], [0, 0.245, -0.34], [0, 0.18, -0.405], [0, 0.135, -0.48], [0, 0.135, -0.572]],
  };
  for (const [s, x] of SIDES) {
    J[`sh${s}`] = add(J.chest, [SHOULDER[0] * x, SHOULDER[1], SHOULDER[2]]);
    J[`el${s}`] = [0.064 * x, 0.187, 0.066];
    J[`fp${s}`] = [0.064 * x, 0.024, 0.112];
    J[`ca${s}`] = add(J[`fp${s}`], WRIST);
    J[`ft${s}`] = add(J[`fp${s}`], TOE);
    J[`hip${s}`] = add(J.pelvis, [HIP[0] * x, HIP[1], HIP[2]]);
    J[`kn${s}`] = [0.076 * x, 0.196, -0.098];
    J[`hp${s}`] = [0.066 * x, 0.024, -0.163];
    J[`hk${s}`] = add(J[`hp${s}`], HOCK);
    J[`ht${s}`] = add(J[`hp${s}`], TOE);
  }
  for (const value of Object.values(J)) {
    for (const p of typeof value[0] === 'number' ? [value] : value) p[2] -= ORIGIN;
  }
  return J;
}

/** Each bone as the two joints it lies between; a number is a joint of the tail. */
export const BONES = Object.freeze((() => {
  /** @type {[string, string|number, string|number][]} */
  const list = [['pelvis', 'pelvis', 'mid'], ['mid', 'mid', 'chest'], ['chest', 'chest', 'neck'], ['neck', 'neck', 'head']];
  for (const [s] of SIDES) {
    list.push([`upper${s}`, `sh${s}`, `el${s}`], [`fore${s}`, `el${s}`, `ca${s}`], [`hand${s}`, `ca${s}`, `fp${s}`], [`paw${s}`, `fp${s}`, `ft${s}`]);
    list.push([`thigh${s}`, `hip${s}`, `kn${s}`], [`shank${s}`, `kn${s}`, `hk${s}`], [`foot${s}`, `hk${s}`, `hp${s}`], [`toes${s}`, `hp${s}`, `ht${s}`]);
  }
  for (let i = 0; i < 5; i++) list.push([`tail${i + 1}`, i, i + 1]);
  return list;
})());

/** @param {Record<string, any>} J @param {string|number} key @returns {V} */
export const joint = (J, key) => (typeof key === 'number' ? J.tail[key] : J[key]);

/** How thick the tail is at each of its joints: thickest past the middle, ending in a soft point. */
export const TAIL_R = Object.freeze([0.052, 0.06, 0.076, 0.086, 0.062, 0.006]);
