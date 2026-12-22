/**
 * @file What Pip's joints do in each pose. Pure numbers, no Three.js.
 *
 * A pose lists, for the bones it moves: `rot` [x, y, z], `scale` [x, y, z] and
 * for the body `lift`. Anything left out is at rest. x tips forward (+) or back
 * (-), y turns, z leans to the side.
 */

/** @typedef {{ rot?: number[], scale?: number[], lift?: number }} Joint */

const wave = (time, speed) => Math.sin(time * speed);

/** 0 most of the time, a quick 1 every `every` seconds. */
const now = (time, every, length) => {
  const t = time % every;
  return t < length ? Math.sin((t / length) * Math.PI) : 0;
};

const open = { eyes: { scale: [1, 1, 1] }, lids: { scale: [0.001, 0.001, 0.001] } };
const closed = { eyes: { scale: [1, 0.001, 1] }, lids: { scale: [1, 1, 1] } };

/** Poses by name. `t` is seconds since the pose began. */
export const POSES = Object.freeze({
  idle(t) {
    const blink = now(t + 2.4, 4.2, 0.18) > 0.3;
    return {
      ...(blink ? closed : open),
      body: { scale: [1, 1 + 0.015 * wave(t, 2.4), 1] },
      head: { rot: [0.02 * wave(t, 1.2), 0.1 * wave(t, 0.55), 0.04 * wave(t, 0.8)] },
      tail: { rot: [0, 0.16 * wave(t, 1.7), 0] },
      earL: { rot: [0, 0, -0.3 * now(t, 5.3, 0.3)] },
      key: { rot: [0, 0, t * 1.4] },
    };
  },
  /** Cheering: the chest is full. */
  jump(t) {
    const hop = Math.abs(Math.sin(t * 6));
    return {
      ...open,
      body: { lift: 0.3 * hop, scale: [1 + 0.06 * (1 - hop), 1 - 0.08 * (1 - hop), 1] },
      head: { rot: [-0.08, 0, 0.1 * wave(t, 6)] },
      earL: { rot: [-0.35 * hop, 0, 0] },
      earR: { rot: [-0.35 * hop, 0, 0] },
      armL: { rot: [-0.6, 0, 1.9 + 0.25 * wave(t, 12)], scale: [1.15, 0.72, 1.15] },
      armR: { rot: [-0.6, 0, -1.9 - 0.25 * wave(t, 12)], scale: [1.15, 0.72, 1.15] },
      tail: { rot: [0, 0.45 * wave(t, 12), 0] },
      key: { rot: [0, 0, t * 9] },
    };
  },
  /** Goodnight: one paw up, side to side. */
  wave(t) {
    const up = Math.min(1, t * 3);
    return {
      ...open,
      body: { scale: [1, 1 + 0.015 * wave(t, 2.4), 1] },
      head: { rot: [-0.06 * up, 0.1 * up, -0.14 * up] },
      earR: { rot: [0, 0, 0.12 * up] },
      armL: { rot: [-0.5 * up, 0, (2.2 + 0.4 * wave(t, 7)) * up], scale: [1.12, 0.8, 1.12] },
      tail: { rot: [0, 0.3 * wave(t, 4), 0] },
      key: { rot: [0, 0, t * 2] },
    };
  },
  /** One paw up towards the mat, which lies behind him. */
  point(t) {
    const reach = Math.min(1, t * 4);
    return {
      ...open,
      body: { rot: [0, 0.18 * reach, 0] },
      head: { rot: [-0.12 * reach, 0.55 * reach, 0.08 * reach] },
      earL: { rot: [0, 0, 0.1 * reach] },
      armR: { rot: [-2.35 * reach, 0, (-0.55 - 0.08 * wave(t, 7)) * reach] },
      tail: { rot: [0, 0.2 * wave(t, 3), 0] },
      key: { rot: [0, 0, t * 2] },
    };
  },
  /** Something went wrong, and it is nobody's fault: a paw to his head. */
  oops(t) {
    const fade = Math.max(0, 1 - t);
    return {
      ...open,
      head: { rot: [0.08, 0.12 * wave(t, 14) * fade, 0.26] },
      earL: { rot: [-0.3, 0, -0.75] },
      earR: { rot: [-0.3, 0, 0.75] },
      armR: { rot: [-2.5, 0, 0.45] },
      tail: { rot: [0, 0.08 * wave(t, 2), 0] },
      key: { rot: [0, 0, 0] },
    };
  },
  /** Nodding off. */
  tired(t) {
    const nod = 0.5 - 0.5 * Math.cos(t * 1.3);
    return {
      ...closed,
      body: { scale: [1 + 0.015 * nod, 1 - 0.04 * nod, 1 + 0.015 * nod] },
      head: { rot: [0.02 + 0.12 * nod, 0, 0.2] },
      earL: { rot: [0.2, 0, -0.9] },
      earR: { rot: [0.2, 0, 0.9] },
      tail: { rot: [0, -0.1, 0] },
      key: { rot: [0, 0, t * 0.15] },
    };
  },
});
