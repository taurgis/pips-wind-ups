/**
 * The state as this game wires it: its store, its preferences, its moments and its two tabs. The rules of
 * the state itself are tested in pips-engine (`tests/app/state.test.js`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../../src/app/state.js';
import { loadStore, saveStore } from '../../src/platform/store.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

function openTab() {
  const seen = { muted: [], calm: [], quality: [], applied: [], takenOver: 0 };
  const parts = {
    audio: { setVolumes() {}, setMuted: (muted) => seen.muted.push(muted) },
    board: { setCalm: (calm) => seen.calm.push(calm), setExtraClear() {}, setQuality: (quality) => seen.quality.push(quality) },
  };
  const state = createState(parts, {
    onApplied: (save) => seen.applied.push(save),
    onCrash() {},
    onTakenOver: () => { seen.takenOver += 1; },
  });
  return { state, seen };
}

function setUp() {
  const browser = installBrowser();
  return { browser, ...openTab() };
}

/** The browser tells a tab that another one has written the save. */
const tellTab = (browser) => browser.window.dispatch('storage', { key: 'pip-wind-ups.v1' });
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const solve = (state, id) => state.change({ solved: [...state.save.solved, id] });

const earlier = (solved, feats = []) => saveStore({ ...loadStore(), solved, feats });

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

test('levels solved in a second tab survive a change here', () => {
  const browser = installBrowser();
  saveStore({ ...loadStore(), solved: [1, 2, 3] });
  const here = openTab();
  const there = openTab();
  for (const id of [4, 5, 6]) solve(there.state, id);
  tellTab(browser);
  assert.deepEqual(here.state.save.solved, range(1, 6));
  assert.ok(here.seen.takenOver > 0, 'the screens are told');
  here.state.change({ muted: false, soundChosen: true });
  assert.deepEqual(loadStore().solved, range(1, 6));
  assert.equal(loadStore().muted, false);
});

test('a tidied set goes first, and the moment waits for its next chance', () => {
  installBrowser();
  earlier(range(9, 15));
  const { state } = openTab();
  assert.deepEqual(state.solved(16, ['think', 'again']), { isNew: true, earned: { set: 2 } });
  assert.deepEqual(state.save.feats, []);
  assert.deepEqual(state.solved(17, ['think', 'again']).earned, { feat: 'think' });
  assert.deepEqual(state.solved(17, ['think', 'again']).earned, { feat: 'again' }, 'a replayed level counts too');
  assert.equal(state.solved(18, ['think', 'again']).earned, null);
  assert.deepEqual(loadStore().feats, ['think', 'again']);
});

test('what was earned in the other tab is not earned again, and both stay', () => {
  installBrowser();
  const here = openTab();
  const there = openTab();
  there.state.solved(1, ['again']);
  there.state.solved(2, ['plan']);
  assert.deepEqual(here.state.solved(3, ['again', 'think']).earned, { feat: 'think' });
  assert.deepEqual(loadStore().feats, ['again', 'plan', 'think']);
  assert.deepEqual(loadStore().solved, [1, 2, 3]);
  assert.ok(here.seen.takenOver > 0);
});

test('levels 8, 16, 24, 32 and 40 tidy their room, also when the last one missing is an earlier level', () => {
  for (const [set, last] of [[1, 8], [2, 16], [3, 24], [4, 32], [5, 40]]) {
    for (const missing of [last, last - 5]) {
      installBrowser();
      earlier(range(1, last).filter((id) => id !== missing));
      const { state } = openTab();
      assert.deepEqual(state.solved(missing, []), { isNew: true, earned: { set } }, `level ${missing}`);
      assert.deepEqual(state.save.newest, { set });
    }
  }
});

test('a new level never adds to the toys from before, also not in the other tab', () => {
  installBrowser();
  earlier([1, 2]);
  saveStore({ ...loadStore(), kept: [1, 2] });
  const here = openTab();
  const there = openTab();
  here.state.solved(3, []);
  there.state.solved(4, []);
  assert.deepEqual(loadStore().kept, [1, 2]);
  assert.deepEqual(loadStore().solved, [1, 2, 3, 4]);
});

test('a half-played level is kept, and written again each time', () => {
  const { browser, state } = setUp();
  state.solved(1);
  const writes = browser.storage.writes.length;
  state.keepHalfway(null);
  assert.ok(browser.storage.writes.length > writes);
});
