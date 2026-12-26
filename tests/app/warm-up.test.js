/** Which level is prepared behind the start screen; the steps themselves are pips-engine's. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareNext } from '../../src/app/warm-up.js';
import { LEVELS } from '../../src/levels/index.js';

test('it is the level that Play opens that is prepared', () => {
  const asked = [];
  const board = { prepare: (level, position, canGo, room, card) => asked.push({ level, position, canGo, room, card }) };
  prepareNext(board, LEVELS, [1, 2], (room) => `room ${room}`);
  const [{ level, position, canGo, room, card }] = asked;
  assert.equal(level.id, 3);
  assert.equal(position.gone, 0);
  assert.ok(canGo.length > 0);
  assert.equal(room, `room ${level.room}`);
  assert.equal(typeof card.kind, 'string');
});
