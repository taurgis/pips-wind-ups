/** The qualities are pips-engine's; the settings offer exactly those. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY } from '../../../src/render/engine/quality.js';
import { QUALITY_CHOICES } from '../../../src/shared/settings.js';

test('every quality the settings offer exists, and no other', () => {
  assert.deepEqual(Object.keys(QUALITY).sort(), QUALITY_CHOICES.filter((choice) => choice !== 'auto').sort());
});
