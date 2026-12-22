/** The shared facts hold for the levels of the game, and the style sheets agree with them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LEVELS } from '../../src/levels/index.js';
import { GOLD } from '../../src/render/toys/palette.js';
import {
  LEVELS_PER_SET, ROOM_TONES, SET_COUNT, SET_ROOMS, levelAt, placeInSet, roomOf, setOf,
} from '../../src/shared/campaign.js';
import { root } from '../helpers/files.mjs';

const css = (file) => readFileSync(join(root, file), 'utf8');

test('sets of eight, each with a room', () => {
  assert.deepEqual([1, 8, 9, 40].map(setOf), [1, 1, 2, 5]);
  assert.deepEqual([1, 8, 9, 40].map(placeInSet), [0, 7, 0, 7]);
  assert.equal(levelAt(2, 0), 9);
  assert.equal(roomOf(SET_COUNT * LEVELS_PER_SET + 1), undefined);
});

test('every level is in the room of its set', () => {
  assert.ok(LEVELS.length <= SET_COUNT * LEVELS_PER_SET);
  for (const level of LEVELS) assert.equal(level.room, roomOf(level.id), `level ${level.id}`);
});

test('the rooms screen has the colour of every room', () => {
  const inCss = [...css('src/ui/home/home.css').matchAll(/\.home-room--(\d+) \{ --tone: (#[0-9a-f]+); \}/g)]
    .map(([, room, tone]) => [Number(room), tone]);
  assert.deepEqual(inCss, ROOM_TONES.map((tone, i) => [i + 1, tone]));
  for (const room of SET_ROOMS) assert.ok(ROOM_TONES[room - 1], `room ${room}`);
});

test('the gold of the screens is the gold of the toys', () => {
  assert.equal(/--sun: (#[0-9a-f]+);/.exec(css('src/ui/base/variables.css'))?.[1], GOLD);
});
