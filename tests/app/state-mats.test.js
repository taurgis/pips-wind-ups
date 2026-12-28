/** A mat of the child's own: kept in its place, and what emptying it brings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../../src/app/state.js';
import { loadStore, resetProgress } from '../../src/platform/store.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

const openTab = () => createState(
  { audio: { setVolumes() {}, setMuted() {} }, board: { setCalm() {}, setExtraClear() {}, setQuality() {} } },
  { onApplied() {}, onCrash() {} },
);

const mat = (col) => ({ cols: 4, rows: 5, toys: [{ kind: 'robot', at: [col, 0], dir: 'U' }] });

test('a mat is kept in its place and emptied from it', () => {
  installBrowser();
  const state = openTab();
  assert.equal(state.keepMat(2, mat(1)), true);
  assert.deepEqual(loadStore().mats, [null, null, mat(1), null, null, null]);
  assert.equal(state.keepMat(2, { ...mat(1), toys: [] }), true, 'the last toy taken away');
  assert.deepEqual(loadStore().mats, Array(6).fill(null));
  state.keepMat(0, mat(0));
  state.keepMat(0, null);
  assert.deepEqual(state.save.mats, Array(6).fill(null));
});

test('a mat that cannot be made is not kept, and takes nothing with it', () => {
  installBrowser();
  const state = openTab();
  state.keepMat(0, mat(0));
  assert.equal(state.keepMat(0, { ...mat(0), cols: 9 }), false);
  assert.deepEqual(loadStore().mats[0], mat(0));
});

test('two tabs: the place changed here wins, the rest comes from the other tab', () => {
  installBrowser();
  const here = openTab();
  const there = openTab();
  there.keepMat(0, mat(0));
  there.keepMat(1, mat(1));
  // This tab has not heard of those yet when it writes its own.
  here.keepMat(1, mat(2));
  assert.deepEqual(loadStore().mats.slice(0, 2), [mat(0), mat(2)]);
  there.keepMat(3, mat(3));
  assert.deepEqual(loadStore().mats.slice(0, 4), [mat(0), mat(2), null, mat(3)]);
});

test('starting again takes the mats', () => {
  installBrowser();
  const state = openTab();
  state.keepMat(5, mat(0));
  state.replace(resetProgress(state.save));
  assert.deepEqual(loadStore().mats, Array(6).fill(null));
});

test('emptying a mat of one’s own brings its toy once, and no level', () => {
  installBrowser();
  const state = openTab();
  assert.deepEqual(state.emptiedOwn([]), { earned: null });
  assert.deepEqual(state.emptiedOwn(['own']), { earned: { feat: 'own' } });
  assert.deepEqual(state.emptiedOwn(['own']), { earned: null });
  const save = loadStore();
  assert.deepEqual([save.solved, save.feats, save.newest], [[], ['own'], { feat: 'own' }]);
});
