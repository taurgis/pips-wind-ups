/** A change of the save is stored and heard, through the real preferences. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../../src/app/state.js';
import { loadStore } from '../../src/platform/store.js';
import { installBrowser } from './fake-browser.js';

function setUp() {
  const browser = installBrowser();
  const seen = { muted: [], calm: [], quality: [], applied: [] };
  const parts = {
    audio: { setVolumes() {}, setMuted: (muted) => seen.muted.push(muted) },
    board: { setCalm: (calm) => seen.calm.push(calm), setQuality: (quality) => seen.quality.push(quality) },
  };
  const state = createState(parts, { onApplied: (save) => seen.applied.push(save), onCrash() {} });
  return { browser, state, seen };
}

test('change stores the fields and applies them at once', () => {
  const { browser, state, seen } = setUp();
  state.change({ muted: true, calm: true, leftHanded: true });
  assert.equal(loadStore().muted, true);
  assert.equal(state.save.calm, true);
  assert.deepEqual([seen.muted.at(-1), seen.calm.at(-1)], [true, true]);
  assert.equal(seen.applied.at(-1), state.save);
  assert.ok(browser.document.documentElement.classList.contains('calm'));
  assert.ok(browser.document.documentElement.classList.contains('left-handed'));
});

test('replace applies a save that the store has already written', () => {
  const { browser, state, seen } = setUp();
  const writes = browser.storage.writes.length;
  state.replace({ ...state.save, muted: true });
  assert.equal(browser.storage.writes.length, writes);
  assert.equal(state.save.muted, true);
  assert.equal(seen.muted.at(-1), true);
  assert.equal(seen.applied.length, 1);
});

test('quality "auto" is left to the engine and never set twice', () => {
  const { state, seen } = setUp();
  state.apply();
  state.change({ muted: true });
  assert.deepEqual(seen.quality, [], 'the engine has picked one itself at the start');
  state.change({ quality: 'low' });
  state.change({ muted: false });
  assert.deepEqual(seen.quality, ['low']);
  state.change({ quality: 'auto' });
  state.apply();
  assert.deepEqual(seen.quality, ['low', 'auto']);
});

test('keep holds a change until store, and applies nothing', () => {
  const { browser, state, seen } = setUp();
  const writes = browser.storage.writes.length;
  state.keep({ muted: false });
  assert.equal(state.save.muted, false);
  assert.equal(browser.storage.writes.length, writes);
  assert.equal(seen.applied.length, 0);
  state.store();
  assert.ok(browser.storage.writes.length > writes);
  const stored = browser.storage.writes.length;
  state.store();
  assert.equal(browser.storage.writes.length, stored, 'nothing left to write');
});
