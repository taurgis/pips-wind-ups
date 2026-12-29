/** Play time is counted every frame and written only now and then. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayTime } from '../../src/app/play-time.js';
import { createState } from '../../src/app/state.js';
import { loadStore, saveStore } from '../../src/platform/store.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

const parts = {
  audio: { setVolumes() {}, setMuted() {} },
  board: { setCalm() {}, setExtraClear() {}, setQuality() {} },
};

function setUp(parental = { limitMin: 0, breakEvery: 0 }) {
  const browser = installBrowser();
  saveStore({ ...loadStore(), parental });
  const before = browser.storage.writes.length;
  const state = createState(parts, { onApplied() {}, onCrash() {} });
  const playTime = createPlayTime(() => state);
  const stored = () => browser.storage.writes.slice(before).filter((key) => key === 'pip-wind-ups.v1').length;
  return { browser, state, playTime, stored };
}

test('stored every ten seconds of play', () => {
  const { state, playTime, stored } = setUp();
  for (let second = 0; second < 9; second++) playTime.add(1);
  assert.equal(stored(), 0);
  playTime.add(1);
  assert.equal(stored(), 1);
  assert.equal(state.save.playToday.seconds, 10);
  assert.equal(loadStore().playToday.seconds, 10);
  for (let second = 0; second < 10; second++) playTime.add(1);
  assert.equal(stored(), 2);
  assert.equal(loadStore().playToday.seconds, 20);
});

test('stored when the page is hidden or closed, and when a level is left', () => {
  const { browser, playTime, stored } = setUp();
  playTime.add(3);
  browser.hide(true);
  assert.equal(stored(), 1);
  browser.hide(false);
  playTime.add(3);
  browser.window.dispatch('pagehide');
  assert.equal(stored(), 2);
  playTime.add(3);
  playTime.store();
  assert.equal(stored(), 3);
  assert.equal(loadStore().playToday.seconds, 9);
});

test('nothing is written when no time was added', () => {
  const { browser, playTime, stored } = setUp();
  playTime.store();
  browser.hide(true);
  browser.hide(false);
  browser.window.dispatch('pagehide');
  assert.equal(stored(), 0);
  playTime.add(3);
  playTime.store();
  playTime.store();
  browser.hide(true);
  assert.equal(stored(), 1);
});

test('a finished level is counted and stored, and says when it is time to rest', () => {
  const { playTime, stored } = setUp({ limitMin: 0, breakEvery: 3 });
  assert.equal(playTime.levelDone(), null);
  assert.equal(playTime.levelDone(), null);
  assert.equal(playTime.levelDone(), 'break');
  assert.equal(playTime.levelDone(), null);
  assert.equal(stored(), 4);
  assert.deepEqual([loadStore().playToday.levels, loadStore().playToday.sinceBreak], [4, 1]);
});

test('passing the limit is said once, and a used-up day outranks a break', () => {
  const { playTime } = setUp({ limitMin: 15, breakEvery: 1 });
  let passed = 0;
  for (let second = 0; second < 15 * 60 + 20; second++) if (playTime.add(1)) passed += 1;
  assert.equal(passed, 1);
  assert.equal(playTime.levelDone(), 'limit');
});

test('play time survives a choice made in between', () => {
  const { state, playTime } = setUp();
  playTime.add(4);
  state.change({ calm: true });
  assert.equal(loadStore().playToday.seconds, 4);
});
