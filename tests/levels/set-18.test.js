/** Set 18, levels 137-144: the playroom for the third time (package L7c). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf } from '../../src/core/rules.js';
import SET from '../../src/levels/set-18.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

const wakesOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive')
  .flatMap((step) => step.drivers).flatMap((driver) => driver.wakes);

test('eight levels, 137 to 144, in room 1', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 137 + i));
  assert.ok(SET.every((level) => level.room === 1));
});

test('every level has the ideas of its place', () => {
  for (const level of SET) {
    const ideas = ideasOf(level);
    for (const idea of bundleOf(level.id)) assert.ok(ideas.includes(idea), `level ${level.id} has no ${idea}`);
  }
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

test('level 137: the hand starts the music box and a toy nods off', () => {
  const level = SET[0];
  assert.equal(level.toys[level.hand[0]].kind, 'music');
  const session = createSession(level);
  assert.ok(wakesOf(session.tap(level.hand[0])).some((wake) => wake.effect === 'lull'));
  assert.equal(session.stuck, false);
});
