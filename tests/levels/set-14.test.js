/** Set 14, levels 105-112: the pond (package L7b). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { DIRS, cellsOf } from '../../src/core/rules.js';
import SET from '../../src/levels/set-14.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';


test('eight levels, 105 to 112, in room 6', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 105 + i));
  assert.ok(SET.every((level) => level.room === 6));
});

test('every level has the ideas of its place', () => {
  for (const level of SET) {
    const ideas = ideasOf(level);
    for (const idea of bundleOf(level.id)) assert.ok(ideas.includes(idea), `level ${level.id} has no ${idea}`);
  }
});

test('every level has a frog, the toy of the pond', () => {
  for (const level of SET) assert.ok(level.toys.some((toy) => toy.kind === 'frog'), `level ${level.id}`);
});

test('toys that touch differ in colour, and friends share one', () => {
  const beside = (a, b) => cellsOf(a).some(([c, r]) => cellsOf(b).some(([x, y]) => Math.abs(c - x) + Math.abs(r - y) === 1));
  for (const level of SET) {
    level.toys.forEach((toy, i) => {
      if (toy.pair !== undefined) assert.equal(level.toys[toy.pair].color, toy.color, `level ${level.id}, friend ${i}`);
      level.toys.forEach((other, j) => {
        if (j > i && toy.pair !== j && beside(toy, other)) assert.notEqual(toy.color, other.color, `level ${level.id}, toys ${i} and ${j}`);
      });
    });
  }
});

test('level 105: the hand sends a frog over the music box', () => {
  const level = SET[0];
  const frog = level.toys[level.hand[0]];
  const box = level.toys.find((toy) => toy.kind === 'music');
  assert.equal(frog.kind, 'frog');
  const [dx, dy] = DIRS[frog.dir];
  assert.deepEqual([frog.at[0] + dx, frog.at[1] + dy], box.at, 'the box stands on the tile the frog skips');
  assert.equal(createSession(level).tap(level.hand[0]).type, 'drive');
});
