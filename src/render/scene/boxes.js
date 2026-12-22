/**
 * @file The jacks-in-the-box of a level while it is played: they all change
 * together when a chain has ended, and one wobbles when a toy bumps into it or
 * at a dead end. They run on their own clock, not on the timeline: the next tap
 * never waits for them, and showing the position they are on their way to does
 * not cut them short.
 */

import { compile } from '../../core/rules.js';
import { createJacks, isUp } from './extras/jacks.js';

/** Seconds of a change, and of a wobble. */
const CHANGE = 0.3;
const SHAKE = 0.45;
const LEAN = 0.22;

/** From nothing to a little past full height, and back. */
const spring = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

export function createBoxes() {
  let level = null;
  let jacks = null;
  /** What the rules know about the level: which box is on whose road. */
  let compiled = null;
  let beat = 0;
  /** `{ time, from }`: how high each box stood as the change began. */
  let change = null;
  /** Box -> `{ time, seconds }`. */
  const shakes = new Map();

  function snap(next) {
    beat = next;
    change = null;
    shakes.clear();
    jacks?.show(beat);
  }

  function clear() {
    jacks?.dispose();
    jacks = null;
    change = null;
    shakes.clear();
  }

  return {
    clear,
    /**
     * @param {import('../../contracts.js').Level} next
     * @param {import('../../contracts.js').QualityPreset} preset
     * @returns {any|null} what to put on the board
     */
    load(next, preset) {
      clear();
      level = next;
      beat = 0;
      jacks = createJacks(level, preset);
      compiled = jacks && compile(level);
      return jacks?.root ?? null;
    },
    /** As the rules have it. A change that is on its way there goes on. */
    show(next = 0) {
      if (jacks) jacks.root.visible = true;
      if (next !== beat) snap(next);
    },
    /** Put away for the night: the toy sleeps in the middle of the mat, where one may stand. */
    hide() {
      if (jacks) jacks.root.visible = false;
    },
    /** Every box changes to `next`. */
    change(next, calm) {
      if (!jacks || next === beat) return;
      if (calm) {
        snap(next);
        return;
      }
      beat = next;
      shakes.clear();
      change = { time: 0, from: jacks.boxes.map((box) => box.up) };
    },
    /**
     * The boxes to point at in a dead end without a sleeper: those up on the road
     * of a toy that is left, else any that are up, else all.
     * @param {number[]} standing the toys on the mat
     * @returns {number[]}
     */
    inTheWay(standing, now = 0) {
      if (!jacks) return [];
      const up = compiled.up[now];
      const onRoad = standing.reduce((mask, i) => mask | (compiled.boxes[i] & up), 0);
      const all = level.jacks.map((_, k) => k);
      const picked = all.filter((k) => ((onRoad || up) >> k) & 1);
      return picked.length ? picked : all;
    },
    /** @param {number[]} which the boxes that wobble; a shut one has nothing to wobble */
    shake(which, seconds = SHAKE) {
      if (!jacks) return;
      for (const k of which) shakes.set(k, { time: 0, seconds });
    },
    /** No wobble goes on. */
    still() {
      if (!shakes.size) return;
      for (const k of shakes.keys()) jacks.boxes[k].lean = 0;
      shakes.clear();
      jacks.update();
    },
    get moving() { return change !== null || shakes.size > 0; },
    update(dt) {
      if (!change && !shakes.size) return;
      if (change) {
        change.time += dt;
        const k = Math.min(1, change.time / CHANGE);
        level.jacks.forEach((jack, n) => {
          const from = change.from[n];
          jacks.boxes[n].lean = 0;
          if (isUp(jack, beat)) jacks.boxes[n].up = k < 1 ? from + (1 - from) * spring(k) : 1;
          else jacks.boxes[n].up = from * (1 - k * k);
        });
        if (k >= 1) change = null;
      }
      for (const [n, shaking] of shakes) {
        shaking.time += dt;
        const k = Math.min(1, shaking.time / shaking.seconds);
        jacks.boxes[n].lean = Math.sin(k * Math.PI * 6) * LEAN * (1 - k);
        if (k >= 1) shakes.delete(n);
      }
      jacks.update();
    },
  };
}
