/** Set 9, levels 65-72: the bathroom (package L7a). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf } from '../../src/core/rules.js';
import SET from '../../src/levels/set-09.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

const driversOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive').flatMap((step) => step.drivers);

test('eight levels, 65 to 72, in room 2', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 65 + i));
  assert.ok(SET.every((level) => level.room === 2));
});

test('every level has the ideas of its place, and no others', () => {
  for (const level of SET) {
    const ideas = ideasOf(level).filter((idea) => idea !== 'sleep');
    assert.deepEqual(ideas, bundleOf(level.id).sort(), `level ${level.id}`);
  }
});

test('every level has a duck, the toy of the bathroom', () => {
  for (const level of SET) assert.ok(level.toys.some((toy) => toy.kind === 'duck'), `level ${level.id}`);
});

test('toys that touch differ in colour', () => {
  const beside = (a, b) => cellsOf(a).some(([c, r]) => cellsOf(b).some(([x, y]) => Math.abs(c - x) + Math.abs(r - y) === 1));
  for (const level of SET) {
    level.toys.forEach((toy, i) => level.toys.forEach((other, j) => {
      if (j > i && beside(toy, other)) assert.notEqual(toy.color, other.color, `level ${level.id}, toys ${i} and ${j}`);
    }));
  }
});

test('level 65: ringing the clock wakes both ducklings and they swim off', () => {
  const level = SET[0];
  const clock = level.toys.findIndex((toy) => toy.kind === 'clock');
  const asleep = level.toys.map((toy, i) => (toy.sleep ? i : -1)).filter((i) => i >= 0);
  assert.equal(asleep.length, 2);
  const gone = driversOf(createSession(level).tap(clock)).map((driver) => driver.toy);
  assert.deepEqual(gone.sort(), [clock, ...asleep].sort());
});
