/**
 * @file Every toy shape by kind: robot, mouse and train from the playroom, then
 * one new shape for each later room.
 *
 * A shape is built facing +z with the mat at y = 0 and describes where the
 * shared parts go: `eyes`, `key`, two `caps` and the start of the `zzz`.
 * A toy of `length` 2 covers two tiles; its origin is the middle of both.
 */

import duck from './duck.js';
import horse from './horse.js';
import ladybird from './ladybird.js';
import mouse from './mouse.js';
import robot from './robot.js';
import teapot from './teapot.js';
import train from './train.js';

export const KINDS = Object.freeze({ robot, mouse, train, duck, teapot, ladybird, horse });
