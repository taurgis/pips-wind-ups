/**
 * @file Every toy shape by kind: robot, mouse and train from the playroom, one
 * new shape for each later room, and the frog, alarm clock and music box, which
 * drive by rules of their own (core/toys.js).
 *
 * A shape is built facing +z with the mat at y = 0 and describes where the
 * shared parts go: `eyes`, `key`, two `caps` and the start of the `zzz`.
 * A toy of `length` 2 covers two tiles; its origin is the middle of both. Two
 * things are optional: `hat`, a place for the party hat other than the first cap,
 * and `card`, how the picture on a card frames a shape that is low or tall.
 */

import clock from './clock.js';
import duck from './duck.js';
import frog from './frog.js';
import horse from './horse.js';
import ladybird from './ladybird.js';
import mouse from './mouse.js';
import music from './music.js';
import robot from './robot.js';
import teapot from './teapot.js';
import train from './train.js';

export const KINDS = Object.freeze({ robot, mouse, train, duck, teapot, ladybird, horse, frog, clock, music });
