/** Set 22, levels 169-176: the kitchen again (package L7d). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf, compile } from '../../src/core/rules.js';
import SET from '../../src/levels/set-22.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

test('eight levels, 169 to 176, in room 3', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 169 + i));
  assert.ok(SET.every((level) => level.room === 3));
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

test('every level has the teapot, the toy of the kitchen', () => {
  for (const level of SET) assert.ok(level.toys.some((toy) => toy.kind === 'teapot'), `level ${level.id}`);
});

test('level 169: the hand sends a toy over the plate, and the box pops up', () => {
  const level = SET[0];
  const [toy] = level.hand;
  assert.ok(compile(level).lanes[toy].some(({ dir }) => dir !== level.toys[toy].dir), 'the plate turns it');
  assert.equal(level.jacks[0].up, false, 'the box starts closed');
  const session = createSession(level);
  const outcome = session.tap(toy);
  assert.equal(outcome.type, 'drive');
  assert.equal(outcome.beat, true, 'the box changes');
  assert.equal(session.stuck, false);
});
