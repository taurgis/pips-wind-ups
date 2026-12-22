/** Set 8, levels 57-64: the clockmaker's (package L7a). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf } from '../../src/core/rules.js';
import SET from '../../src/levels/set-08.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

const driversOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive').flatMap((step) => step.drivers);

test('eight levels, 57 to 64, in room 7', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 57 + i));
  assert.ok(SET.every((level) => level.room === 7));
});

test('every level has the ideas of its place, and no others', () => {
  for (const level of SET) {
    const ideas = ideasOf(level).filter((idea) => idea !== 'sleep');
    assert.deepEqual(ideas, bundleOf(level.id).sort(), `level ${level.id}`);
  }
});

test('every level has the alarm clock of the room', () => {
  for (const level of SET) assert.ok(level.toys.some((toy) => toy.kind === 'clock'), `level ${level.id}`);
});

test('toys that touch differ in colour', () => {
  const beside = (a, b) => cellsOf(a).some(([c, r]) => cellsOf(b).some(([x, y]) => Math.abs(c - x) + Math.abs(r - y) === 1));
  for (const level of SET) {
    level.toys.forEach((toy, i) => level.toys.forEach((other, j) => {
      if (j > i && beside(toy, other)) assert.notEqual(toy.color, other.color, `level ${level.id}, toys ${i} and ${j}`);
    }));
  }
});

test('level 57: the hand rings the clock, which wakes every sleeper, and all of them leave', () => {
  const level = SET[0];
  const [toy] = level.hand;
  assert.equal(level.toys[toy].kind, 'clock');
  const session = createSession(level);
  const drivers = driversOf(session.tap(toy));
  assert.equal(drivers.find((driver) => driver.toy === toy).wakes.length, 4);
  assert.equal(drivers.length, level.toys.length);
  assert.equal(session.solved, true);
});
