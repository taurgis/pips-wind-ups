/** Set 24, levels 185-192: the garden again (package L7d). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf } from '../../src/core/rules.js';
import SET from '../../src/levels/set-24.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

const drivesOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive').flatMap((step) => step.drivers);

test('eight levels, 185 to 192, in room 4', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 185 + i));
  assert.ok(SET.every((level) => level.room === 4));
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

test('every level has the ladybird, the toy of the garden', () => {
  for (const level of SET) assert.ok(level.toys.some((toy) => toy.kind === 'ladybird'), `level ${level.id}`);
});

test('level 185: the hand sends two friends, and the box changes', () => {
  const level = SET[0];
  const session = createSession(level);
  const outcome = session.tap(level.hand[0]);
  assert.equal(drivesOf(outcome).length, 2);
  assert.equal(outcome.beat, true);
  assert.equal(session.stuck, false);
});
