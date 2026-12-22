/** Set 6, levels 41-48: the pond (package L7a). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf, DIRS } from '../../src/core/rules.js';
import SET from '../../src/levels/set-06.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

const driversOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive').flatMap((step) => step.drivers);

/** The tiles a frog skips on its way off the mat. */
function skipped(level, frog) {
  const { at, dir } = level.toys[frog];
  const [dx, dy] = DIRS[dir];
  return Array.from({ length: 4 }, (_, k) => [at[0] + dx * (2 * k + 1), at[1] + dy * (2 * k + 1)].join());
}
/** How many toys a frog hops over, as the mat starts. */
const jumpedOver = (level, frog) => skipped(level, frog)
  .filter((tile) => level.toys.some((toy) => cellsOf(toy).some((cell) => cell.join() === tile))).length;

test('eight levels, 41 to 48, in room 6', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 41 + i));
  assert.ok(SET.every((level) => level.room === 6));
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

test('level 41: the hand sends the frog over two toys with one tap', () => {
  const level = SET[0];
  const [toy] = level.hand;
  assert.equal(level.toys[toy].kind, 'frog');
  const [driver] = driversOf(createSession(level).tap(toy));
  assert.ok(driver.path.every((cell) => cell.hop));
  assert.equal(jumpedOver(level, toy), 2);
});
