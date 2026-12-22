/** Set 20, levels 153-160: the bathroom for the third time (package L7c). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf } from '../../src/core/rules.js';
import SET from '../../src/levels/set-20.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';


test('eight levels, 153 to 160, in room 2', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 153 + i));
  assert.ok(SET.every((level) => level.room === 2));
});

test('every level has the ideas of its place', () => {
  for (const level of SET) {
    const ideas = ideasOf(level);
    for (const idea of bundleOf(level.id)) assert.ok(ideas.includes(idea), `level ${level.id} has no ${idea}`);
  }
});

test('every level has the duck, the toy of the bathroom', () => {
  for (const level of SET) assert.ok(level.toys.some((toy) => toy.kind === 'duck'), `level ${level.id}`);
});

test('toys that touch differ in colour', () => {
  const beside = (a, b) => cellsOf(a).some(([c, r]) => cellsOf(b).some(([x, y]) => Math.abs(c - x) + Math.abs(r - y) === 1));
  for (const level of SET) {
    level.toys.forEach((toy, i) => {
      level.toys.forEach((other, j) => {
        if (j > i && beside(toy, other)) assert.notEqual(toy.color, other.color, `level ${level.id}, toys ${i} and ${j}`);
      });
    });
  }
});

test('level 153: a box shuts a road until the first toy of the hand has left', () => {
  const level = SET[0];
  const [first, then] = level.hand;
  const session = createSession(level);
  const shut = session.tap(then);
  assert.equal(shut.type, 'blocked');
  assert.notEqual(shut.jack, undefined, 'a box is in the way, not a toy');
  assert.equal(session.tap(first).type, 'drive');
  assert.equal(session.tap(then).type, 'drive');
});
