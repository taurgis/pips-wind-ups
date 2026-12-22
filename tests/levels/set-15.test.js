/** Set 15, levels 113-120: the fairground (package L7b). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf } from '../../src/core/rules.js';
import SET from '../../src/levels/set-15.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';


test('eight levels, 113 to 120, in room 10', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 113 + i));
  assert.ok(SET.every((level) => level.room === 10));
});

test('every level has the ideas of its place', () => {
  for (const level of SET) {
    const ideas = ideasOf(level);
    for (const idea of bundleOf(level.id)) assert.ok(ideas.includes(idea), `level ${level.id} has no ${idea}`);
  }
});

test('every level has a jack-in-the-box, the thing of the fairground', () => {
  for (const level of SET) assert.ok(level.jacks?.length, `level ${level.id}`);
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

test('level 113: the hand puts the jack up, sees a road shut, and puts it down again', () => {
  const level = SET[0];
  const [first, second, third] = level.hand;
  assert.equal(level.teach, 'play.teach.jack');
  assert.equal(level.jacks.length, 1);
  assert.equal(level.jacks[0].up, false, 'it starts down, and looks safe');
  const session = createSession(level);
  assert.ok(session.canGo().includes(third), 'the third toy could go at the start');
  assert.equal(session.tap(first).type, 'drive');
  assert.ok(!session.canGo().includes(third), 'the jack closes its road');
  assert.equal(session.tap(second).type, 'drive');
  assert.equal(session.tap(third).type, 'drive');
});
