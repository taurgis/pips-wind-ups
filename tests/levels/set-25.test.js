/** Set 25, levels 193-200: the attic again, and the end of the game (package L7d). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf } from '../../src/core/rules.js';
import SET from '../../src/levels/set-25.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

const drivesOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive').flatMap((step) => step.drivers);

test('eight levels, 193 to 200, in room 5', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 193 + i));
  assert.ok(SET.every((level) => level.room === 5));
});

test('every level has the ideas of its place', () => {
  for (const level of SET) {
    const ideas = ideasOf(level);
    for (const idea of bundleOf(level.id)) assert.ok(ideas.includes(idea), `level ${level.id} has no ${idea}`);
  }
});

test('toys that touch differ in colour, and friends share one', () => {
  const beside = (a, b) => cellsOf(a).some(([c, r]) => cellsOf(b).some(([x, y]) => Math.abs(c - x) + Math.abs(r - y) === 1));
  for (const level of SET) {
    level.toys.forEach((toy, i) => {
      if (toy.pair !== undefined) assert.equal(toy.color, level.toys[toy.pair].color, `level ${level.id}, friends of ${i}`);
      level.toys.forEach((other, j) => {
        if (j > i && toy.pair !== j && beside(toy, other)) assert.notEqual(toy.color, other.color, `level ${level.id}, toys ${i} and ${j}`);
      });
    });
  }
});

test('every level has the horse, the toy of the attic', () => {
  for (const level of SET) assert.ok(level.toys.some((toy) => toy.kind === 'horse'), `level ${level.id}`);
});

test('level 193: the hand sends the train past both sleepers, the deep one included', () => {
  const level = SET[0];
  const session = createSession(level);
  const woken = drivesOf(session.tap(level.hand[0])).flatMap((driver) => driver.wakes).map((wake) => wake.toy);
  const sleepers = level.toys.map((_, i) => i).filter((i) => level.toys[i].sleep);
  assert.ok(sleepers.some((i) => level.toys[i].sleep === 2));
  assert.ok(sleepers.every((i) => woken.includes(i)), 'no sleeper is left out');
  assert.equal(session.stuck, false);
});

test('level 200, the last of the game: one ring of the alarm clock brings the whole heart home', () => {
  const level = SET[7];
  const clock = level.toys.findIndex((toy) => toy.kind === 'clock');
  const session = createSession(level);
  assert.equal(session.canGo().length, 1, 'one clear way to start');
  session.tap(session.canGo()[0]);
  assert.equal(drivesOf(session.tap(clock)).length, level.wish.parade);
  while (!session.solved) session.tap(session.hint());
  assert.ok(session.taps <= 4);
});
