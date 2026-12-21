/** The stub rules of package A0. Package A1 replaces this file. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';

test('the stub level: bump first, then both toys drive off', () => {
  const session = createSession(LEVELS[0]);
  assert.deepEqual(session.canGo(), [1]);
  assert.equal(session.tap(0).type, 'blocked');
  assert.equal(session.hint(), 1);
  assert.equal(session.tap(1).type, 'drive');
  const last = session.tap(0);
  assert.equal(last.solved, true);
  assert.equal(session.tap(0).type, 'ignored');
  assert.deepEqual(session.undo(), { gone: 0b10, stirred: 0 });
  session.restart();
  assert.equal(session.position.gone, 0);
  assert.equal(session.undo(), null);
});
