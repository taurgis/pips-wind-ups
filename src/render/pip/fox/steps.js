/**
 * @file His paws on the floor. A sheet says where a paw should be; here it stays
 * where it stands until that is too far off, and then takes a step: up, forward
 * and down, the paws of a pair one after the other. So he never slides and his
 * four paws never move as one. Turning on the spot he steps round. No Three.js.
 */

import { ease } from './ease.js';

/** @typedef {import('./poses.js').Sheet} Sheet */

const NAMES = /** @type {const} */ (['fL', 'fR', 'hL', 'hR']);
/** So far off a paw steps, and so far off it no longer waits for the other of its pair. */
const NEAR = 0.014;
const FAR = 0.12;
/** Seconds that a step takes, more for a long one. */
const STEP = 0.15;
const STEP_MORE = 0.45;
/** A paw asked higher than this is not on the floor. */
const FLOOR = 0.034;
/** How quickly a lifted paw, or the tilt of one that stands, goes to what is asked, per second. */
const FOLLOW = 26;

const { cos, exp, hypot, max, min, PI, sin } = Math;

export function createSteps() {
  /** Where each paw is, seen from the floor he stands on; `part` 0 to 1 while it steps. */
  const paws = NAMES.map((name) => ({
    name, x: 0, y: 0, z: 0, f: 0, t: 0, from: [0, 0, 0], part: 1, long: STEP, up: 0,
  }));
  let fresh = true;
  return {
    /**
     * Put his paws where they are now. @param {Sheet} s changed in place @param {number} dt
     * @param {number} facing how far he is turned on the floor @param {boolean} loose he is off the floor
     */
    update(s, dt, facing, loose) {
      const [c, n] = [cos(facing) * s.size, sin(facing) * s.size];
      const still = dt <= 0 || fresh;
      fresh = false;
      paws.forEach((paw, i) => {
        const [sx, y, sz] = [s[`${paw.name}x`], s[`${paw.name}y`], s[`${paw.name}z`]];
        // On the floor, whichever way he is turned.
        const [x, z] = [sx * c + sz * n, sz * c - sx * n];
        const [f, t] = [s[`${paw.name}f`], s[`${paw.name}t`]];
        if (still) Object.assign(paw, { x, y, z, f, t, part: 1 });
        const k = 1 - exp(-dt * FOLLOW);
        paw.f += (f - paw.f) * k;
        paw.t += (t - paw.t) * k;
        if (loose || y > FLOOR) {
          paw.x += (x - paw.x) * k;
          paw.y += (y - paw.y) * k;
          paw.z += (z - paw.z) * k;
          paw.part = 1;
        } else {
          const off = hypot(x - paw.x, z - paw.z);
          const other = paws[i ^ 1];
          if (paw.part >= 1 && (paw.y > FLOOR || (off > NEAR && (other.part >= 1 || (off > FAR && other.part > 0.3))))) {
            paw.from = [paw.x, paw.y, paw.z];
            paw.part = 0;
            paw.long = STEP + min(0.1, off * STEP_MORE);
            // Up in the air already, it is less far to lift.
            paw.up = max(0, min(0.055, 0.016 + off * 0.4) - max(0, paw.y - FLOOR));
          }
          if (paw.part < 1) {
            paw.part = min(1, paw.part + dt / paw.long);
            // First off the floor, then forward, and straight down again.
            const e = ease((paw.part - 0.08) / 0.76);
            paw.x = paw.from[0] + (x - paw.from[0]) * e;
            paw.z = paw.from[2] + (z - paw.from[2]) * e;
            paw.y = paw.from[1] + (y - paw.from[1]) * e + paw.up * sin(PI * paw.part);
          } else paw.y += (y - paw.y) * k;
        }
        s[`${paw.name}x`] = (paw.x * c - paw.z * n) / (s.size * s.size);
        s[`${paw.name}y`] = paw.y;
        s[`${paw.name}z`] = (paw.z * c + paw.x * n) / (s.size * s.size);
        // In a step the wrist and the hock fold, and the toes hang.
        const swing = paw.part < 1 ? sin(PI * paw.part) * min(1, paw.up / 0.04) : 0;
        s[`${paw.name}f`] = paw.f + swing * (i < 2 ? 0.9 : 0.35);
        s[`${paw.name}t`] = paw.t + swing * 0.6;
      });
    },
  };
}
