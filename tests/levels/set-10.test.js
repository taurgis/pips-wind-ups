/** Set 10, levels 73-80: the toy shop (package L7a). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf, DIRS } from '../../src/core/rules.js';
import SET from '../../src/levels/set-10.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

const driversOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive').flatMap((step) => step.drivers);

test('eight levels, 73 to 80, in room 8', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 73 + i));
  assert.ok(SET.every((level) => level.room === 8));
});

test('every level has the ideas of its place, and no others', () => {
  for (const level of SET) {
    const ideas = ideasOf(level).filter((idea) => idea !== 'sleep');
    assert.deepEqual(ideas, bundleOf(level.id).sort(), `level ${level.id}`);
  }
});

test('toys that touch differ in colour', () => {
  const beside = (a, b) => cellsOf(a).some(([c, r]) => cellsOf(b).some(([x, y]) => Math.abs(c - x) + Math.abs(r - y) === 1));
  for (const level of SET) {
    level.toys.forEach((toy, i) => level.toys.forEach((other, j) => {
      if (j > i && beside(toy, other)) assert.notEqual(toy.color, other.color, `level ${level.id}, toys ${i} and ${j}`);
    }));
  }
});

test('level 73: the hand drives a toy into the hole in the middle of the mat', () => {
  const level = SET[0];
  const [toy] = level.hand;
  const [driver] = driversOf(createSession(level).tap(toy));
  const [c, r] = driver.path.at(-1)?.cell ?? level.toys[toy].at;
  const [dx, dy] = DIRS[driver.exit];
  const next = [c + dx, r + dy].join();
  assert.ok(level.holes.some((hole) => hole.join() === next), `the road ends before ${next}`);
});
