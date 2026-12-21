/**
 * @file Every toy shape by kind. Package C3 adds one file and one line per room.
 *
 * A shape is built facing +z with the mat at y = 0 and describes where the
 * shared parts go: `eyes`, `key`, two `caps` and the start of the `zzz`.
 * A toy of `length` 2 covers two tiles; its origin is the middle of both.
 */

import mouse from './mouse.js';
import robot from './robot.js';
import train from './train.js';

export const KINDS = Object.freeze({ robot, mouse, train });
