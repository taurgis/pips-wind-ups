/** The ring and the tick of a touch that nothing else answers. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnswer } from '../../src/app/answer.js';
import { LEVELS } from '../../src/levels/index.js';
import { free, setUp as setUpGame } from './game-setup.js';

function setUp({ answers = false } = {}) {
  const said = [];
  const answer = createAnswer({
    marks: { ring: (x, y) => said.push(['ring', x, y]), tick: () => said.push(['tick']) },
    board: () => ({ answers: () => answers, screenOf: (toy) => ({ x: toy * 10, y: 5 }) }),
  });
  return { answer, said };
}

test('a finger on empty mat gets a ring and a tick', () => {
  const { answer, said } = setUp();
  answer.miss(3, 4);
  assert.deepEqual(said, [['ring', 3, 4], ['tick']]);
});

test('a thing of a tidied room answers for itself', () => {
  const { answer, said } = setUp({ answers: true });
  answer.miss(3, 4);
  assert.deepEqual(said, []);
});

test('a tap that cannot wait is answered where its toy stands', () => {
  const { answer, said } = setUp();
  answer.dropped(2);
  assert.deepEqual(said, [['ring', 20, 5], ['tick']]);
});

test('the game asks for an answer for every tap that it does not keep', () => {
  const level = LEVELS[11];
  const { game, seen } = setUpGame();
  game.start(level.id);
  const first = free(level)[0];
  const others = level.toys.map((_, i) => i).filter((i) => i !== first);
  game.tap(first);
  // The one that drives, one that waits already, and a fourth in the line.
  for (const toy of [first, others[0], others[0], others[1], others[2], others[3]]) game.tap(toy);
  assert.deepEqual(seen.dropped, [first, others[0], others[3]]);
});
