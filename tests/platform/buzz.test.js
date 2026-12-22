import test from 'node:test';
import assert from 'node:assert/strict';
import { buzz } from '../../src/platform/buzz.js';

test('it buzzes where the browser can, for as long as asked', () => {
  const felt = [];
  buzz(15, { vibrate: (ms) => felt.push(ms) });
  assert.deepEqual(felt, [15]);
});

test('a device without vibrate, or one that refuses, gives no error', () => {
  assert.doesNotThrow(() => buzz(15, {}));
  assert.doesNotThrow(() => buzz(15, undefined));
  assert.doesNotThrow(() => buzz(15, { vibrate() { throw new Error('not here'); } }));
});
