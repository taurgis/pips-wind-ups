/** Set 16, levels 121-128: the attic again (package L7c). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf } from '../../src/core/rules.js';
import SET from '../../src/levels/set-16.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

const wakesOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive')
  .flatMap((step) => step.drivers).flatMap((driver) => driver.wakes);

test('eight levels, 121 to 128, in room 5', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 121 + i));
  assert.ok(SET.every((level) => level.room === 5));
});

test('every level has the ideas of its place', () => {
  for (const level of SET) {
    const ideas = ideasOf(level);
    for (const idea of bundleOf(level.id)) assert.ok(ideas.includes(idea), `level ${level.id} has no ${idea}`);
  }
});

test('every level has the rocking horse, the toy of the attic', () => {
  for (const level of SET) assert.ok(level.toys.some((toy) => toy.kind === 'horse'), `level ${level.id}`);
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

test('level 121: the hand rings the clock: every sleeper stirs, the deep one loses a cap', () => {
  const level = SET[0];
  assert.equal(level.toys[level.hand[0]].kind, 'clock');
  const woken = wakesOf(createSession(level).tap(level.hand[0]));
  const sleepers = level.toys.map((_, i) => i).filter((i) => level.toys[i].sleep);
  assert.ok(sleepers.every((i) => woken.some((wake) => wake.toy === i)), 'no sleeper is left out');
  assert.ok(woken.some((wake) => wake.effect === 'cap'));
  assert.ok(woken.some((wake) => wake.effect === 'awake'));
});
