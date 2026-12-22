/** Set 7, levels 49-56: the playroom (package L7a). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf, DIRS } from '../../src/core/rules.js';
import SET from '../../src/levels/set-07.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

const driversOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive').flatMap((step) => step.drivers);

/** The tiles a frog skips on its way off the mat. */
function skipped(level, frog) {
  const { at, dir } = level.toys[frog];
  const [dx, dy] = DIRS[dir];
  return Array.from({ length: 4 }, (_, k) => [at[0] + dx * (2 * k + 1), at[1] + dy * (2 * k + 1)].join());
}

test('eight levels, 49 to 56, in room 1', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 49 + i));
  assert.ok(SET.every((level) => level.room === 1));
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

test('level 49: both frogs hop over the train', () => {
  const level = SET[0];
  const train = cellsOf(level.toys.find((toy) => toy.kind === 'train')).map((cell) => cell.join());
  const frogs = level.toys.map((toy, i) => (toy.kind === 'frog' ? i : -1)).filter((i) => i >= 0);
  assert.equal(frogs.length, 2);
  for (const frog of frogs) {
    assert.equal(createSession(level).tap(frog).type, 'drive');
    assert.ok(skipped(level, frog).some((cell) => train.includes(cell)), `frog ${frog}`);
  }
});
