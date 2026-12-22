/** Set 12, levels 89-96: the bedroom (package L7b). The limits of each level are in `npm run levels check`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { cellsOf } from '../../src/core/rules.js';
import SET from '../../src/levels/set-12.js';
import { ideasOf } from '../../tools/levels/card.mjs';
import { bundleOf } from '../../tools/levels/ranges.mjs';

const driversOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive').flatMap((step) => step.drivers);

test('eight levels, 89 to 96, in room 9', () => {
  assert.deepEqual(SET.map((level) => level.id), Array.from({ length: 8 }, (_, i) => 89 + i));
  assert.ok(SET.every((level) => level.room === 9));
});

test('every level has the ideas of its place', () => {
  for (const level of SET) {
    const ideas = ideasOf(level);
    for (const idea of bundleOf(level.id)) assert.ok(ideas.includes(idea), `level ${level.id} has no ${idea}`);
  }
});

test('every level has a music box, the toy of the bedroom', () => {
  for (const level of SET) assert.ok(level.toys.some((toy) => toy.kind === 'music'), `level ${level.id}`);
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

test('level 89: the music box hands out nightcaps, and one toy wakes all who got one', () => {
  const level = SET[0];
  const [music, waker] = level.hand;
  assert.equal(level.teach, 'play.teach.music');
  assert.equal(level.toys[music].kind, 'music');
  const session = createSession(level);
  const effects = (outcome) => driversOf(outcome).flatMap((driver) => driver.wakes);
  const lulled = effects(session.tap(music)).filter(({ effect }) => effect === 'lull');
  assert.equal(lulled.length, 3);
  const outcome = session.tap(waker);
  for (const { toy } of lulled) assert.ok(driversOf(outcome).some((driver) => driver.toy === toy), `toy ${toy} drives off`);
});
