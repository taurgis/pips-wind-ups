/** Set 19, levels 145-152: the bedroom again (package L7c). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf } from '../../src/core/rules.js';
import SET from '../../src/levels/set-19.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

const wakesOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive')
  .flatMap((step) => step.drivers).flatMap((driver) => driver.wakes);

test('eight levels, 145 to 152, in room 9', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 145 + i));
  assert.ok(SET.every((level) => level.room === 9));
});

test('every level has the ideas of its place', () => {
  for (const level of SET) {
    const ideas = ideasOf(level);
    for (const idea of bundleOf(level.id)) assert.ok(ideas.includes(idea), `level ${level.id} has no ${idea}`);
  }
});

test('every level has the music box, the toy of the bedroom', () => {
  for (const level of SET) assert.ok(level.toys.some((toy) => toy.kind === 'music'), `level ${level.id}`);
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

test('level 145: the hand starts the music box and a toy nods off', () => {
  const level = SET[0];
  assert.equal(level.toys[level.hand[0]].kind, 'music');
  const session = createSession(level);
  assert.ok(wakesOf(session.tap(level.hand[0])).some((wake) => wake.effect === 'lull'));
  assert.equal(session.stuck, false);
});
