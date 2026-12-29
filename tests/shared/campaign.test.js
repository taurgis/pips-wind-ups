/** The shared facts hold for the levels of the game, and the style sheets agree with them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LEVELS } from '../../src/levels/index.js';
import { GOLD } from '../../src/render/toys/palette.js';
import {
  LEVELS_PER_SET, ROOM_TONES, SETS, SETS_PER_PAGE, levelAt, placeInSet, roomOf, setCount, setOf,
} from '../../src/shared/campaign.js';
import { root } from '../helpers/files.mjs';

const css = (file) => readFileSync(join(root, file), 'utf8');

test('sets of eight, each with a room', () => {
  assert.deepEqual([1, 8, 9, 40].map(setOf), [1, 1, 2, 5]);
  assert.deepEqual([1, 8, 9, 40].map(placeInSet), [0, 7, 0, 7]);
  assert.equal(levelAt(2, 0), 9);
  assert.equal(roomOf(SETS.length * LEVELS_PER_SET + 1), undefined);
});

test('25 sets on five pages: rhythm A and B take turns, and a room that comes back has a later light', () => {
  assert.equal(SETS.length, 5 * SETS_PER_PAGE);
  assert.deepEqual(SETS.slice(0, SETS_PER_PAGE).map((set) => set.room), [1, 2, 3, 4, 5]);
  SETS.forEach((set, i) => {
    assert.equal(set.rhythm, i % 2 ? 'B' : 'A', `set ${i + 1}`);
    assert.equal(set.light, SETS.slice(0, i + 1).filter((other) => other.room === set.room).length, `set ${i + 1}`);
  });
  // The five new rooms come in on pages 2 and 3, one with each new idea.
  assert.deepEqual([6, 8, 10, 12, 15].map((set) => SETS[set - 1].room), [6, 7, 8, 9, 10]);
});

test('every level is in the room of its set', () => {
  assert.ok(LEVELS.length <= SETS.length * LEVELS_PER_SET);
  for (const level of LEVELS) assert.equal(level.room, roomOf(level.id), `level ${level.id}`);
});

test('the rooms screen has the colour of every room', () => {
  const inCss = [...css('src/ui/home/home.css').matchAll(/\.home-room--(\d+) \{ --tone: (#[0-9a-f]+); \}/g)]
    .map(([, room, tone]) => [Number(room), tone]);
  assert.deepEqual(inCss, ROOM_TONES.map((tone, i) => [i + 1, tone]));
  for (const { room } of SETS) assert.ok(ROOM_TONES[room - 1], `room ${room}`);
  assert.equal(new Set(ROOM_TONES).size, ROOM_TONES.length);
});

test('the screens show whole pages, and only those with a level', () => {
  assert.deepEqual([1, 40, 41, 80, 81, 160, 161, 200, 999].map(setCount), [5, 5, 10, 10, 15, 20, 25, 25, 25]);
});

test('the gold of the screens is the gold of the toys', () => {
  // The gold is pips-engine's, unless this game's sheet says another.
  const own = css('src/ui/base/variables.css');
  assert.match(own, /^@import 'pips-engine\/ui\/base\/variables\.css';$/m);
  const engine = readFileSync(new URL(import.meta.resolve('pips-engine/ui/base/variables.css')), 'utf8');
  const sun = (sheet) => /--sun: (#[0-9a-f]+);/.exec(sheet)?.[1];
  assert.equal(sun(own) ?? sun(engine), GOLD);
});
