/** A change of the save is stored and heard, through the real preferences. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../../src/app/state.js';
import { importSave, loadStore, resetProgress, saveStore } from '../../src/platform/store.js';
import { localDay } from '../../src/shared/play-time.js';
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

test('they survive also when the other tab wrote before this one heard of it', () => {
  installBrowser();
  const here = openTab();
  const there = openTab();
  for (const id of range(1, 200)) solve(there.state, id);
  there.state.change({ calm: true });
  here.state.change({ muted: false, soundChosen: true });
  assert.deepEqual(loadStore().solved, range(1, 200));
  assert.equal(loadStore().calm, true, 'a choice made there stays');
  assert.equal(loadStore().muted, false, 'and the one made here counts');
  assert.equal(here.seen.calm.at(-1), true, 'and shows here');
});

test('a level solved here is added to what the other tab stored', () => {
  installBrowser();
  const here = openTab();
  const there = openTab();
  solve(there.state, 1);
  solve(here.state, 2);
  assert.deepEqual(loadStore().solved, [1, 2]);
});

test('starting again in one tab is not undone by the other', () => {
  const browser = installBrowser();
  saveStore({ ...loadStore(), solved: [1, 2, 3] });
  const here = openTab();
  const there = openTab();
  here.state.keep({ playToday: { day: localDay(), seconds: 4, bonus: 0, levels: 0, sinceBreak: 0 } });
  there.state.replace(resetProgress(there.state.save));
  tellTab(browser);
  assert.deepEqual(here.state.save.solved, []);
  here.state.store();
  assert.deepEqual(loadStore().solved, []);
  assert.equal(loadStore().playToday.seconds, 4, 'play time counted here is not lost');
  solve(here.state, 1);
  assert.deepEqual(loadStore().solved, [1]);
});

test('an import in one tab with fewer levels is taken over too', () => {
  const browser = installBrowser();
  saveStore({ ...loadStore(), solved: [1] });
  const backup = browser.window.localStorage.getItem('pip-wind-ups.v1');
  saveStore({ ...loadStore(), solved: [1, 2, 3] });
  const here = openTab();
  const there = openTab();
  there.state.replace(importSave(backup).save);
  here.state.change({ calm: true });
  assert.deepEqual(loadStore().solved, [1]);
});

test('play time and extra time counted in two tabs add up', () => {
  installBrowser();
  const day = localDay();
  const counters = (patch) => ({ playToday: { day, seconds: 0, bonus: 0, levels: 0, sinceBreak: 0, ...patch } });
  const here = openTab();
  const there = openTab();
  here.state.keep(counters({ seconds: 8.5 }));
  there.state.change(counters({ seconds: 600, bonus: 15, levels: 3, sinceBreak: 3 }));
  here.state.store();
  assert.deepEqual(loadStore().playToday, { day, seconds: 608, bonus: 15, levels: 3, sinceBreak: 3 });
  assert.equal(here.state.save.playToday.seconds, 608.5);
});

test('a text that cannot be trusted is not taken over', () => {
  const browser = installBrowser();
  const here = openTab();
  solve(here.state, 1);
  browser.window.localStorage.setItem('pip-wind-ups.v1', '{"version":1');
  tellTab(browser);
  assert.deepEqual(here.state.save.solved, [1]);
  assert.equal(here.seen.takenOver, 0);
  browser.window.dispatch('storage', { key: 'pip-pocket-forts.v2' });
  assert.equal(here.seen.takenOver, 0);
});

const earlier = (solved, feats = []) => saveStore({ ...loadStore(), solved, feats });

test('the eighth level of a set tidies it, in any order, and once', () => {
  installBrowser();
  earlier([1, 2, 3, 4, 6, 7, 8]);
  const { state } = openTab();
  assert.deepEqual(state.solved(5, []), { isNew: true, earned: { set: 1 } });
  assert.deepEqual(state.solved(5, []), { isNew: false, earned: null });
  assert.deepEqual(state.solved(9, []), { isNew: true, earned: null });
  assert.deepEqual(loadStore().solved, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(loadStore().feats, []);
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

test('starting again takes the clever moments too', () => {
  installBrowser();
  const { state } = openTab();
  state.solved(7, ['think']);
  state.replace(resetProgress(state.save));
  assert.deepEqual(loadStore().feats, []);
  assert.deepEqual(state.solved(7, ['think']).earned, { feat: 'think' });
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

test('an ordinary level brings nothing, the first time and the second', () => {
  installBrowser();
  const { state } = openTab();
  assert.equal(state.solved(3, []).earned, null);
  assert.equal(state.solved(3, []).earned, null);
  assert.equal(state.save.newest, null);
  assert.deepEqual(state.save.kept, []);
});

test('the achievement earned last is kept, until another one comes', () => {
  installBrowser();
  const { state } = openTab();
  state.solved(3, ['think']);
  state.solved(4, []);
  assert.deepEqual(loadStore().newest, { feat: 'think' });
  state.solved(5, ['again']);
  assert.deepEqual(loadStore().newest, { feat: 'again' });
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
