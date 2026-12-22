/** The focus ring waits for the first key press, then stays. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { showRingOnKeys } from '../../../src/ui/base/focus-ring.js';

test('the page is marked at the first key press, and not before', () => {
  const attributes = new Map();
  const view = new EventTarget();
  view.document = { documentElement: { setAttribute: (name, value) => attributes.set(name, value) } };
  showRingOnKeys(view);
  view.dispatchEvent(new Event('pointerdown'));
  assert.equal(attributes.has('data-keys'), false);
  view.dispatchEvent(new Event('keydown'));
  assert.equal(attributes.has('data-keys'), true);
});

test('without a browser nothing happens', () => {
  assert.doesNotThrow(() => showRingOnKeys(undefined));
});
