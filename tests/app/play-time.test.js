/** Play time in this game's save. How it is counted is pips-engine's test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayTime } from 'pips-engine/app/play-time.js';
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

test('a finished level is counted and stored, and says when it is time to rest', () => {
  const { playTime, stored } = setUp({ limitMin: 0, breakEvery: 3 });
  assert.equal(playTime.done(), null);
  assert.equal(playTime.done(), null);
  assert.equal(playTime.done(), 'break');
  assert.equal(playTime.done(), null);
  assert.equal(stored(), 4);
  assert.deepEqual([loadStore().playToday.levels, loadStore().playToday.sinceBreak], [4, 1]);
});

test('play time survives a choice made in between', () => {
  const { state, playTime } = setUp();
  playTime.add(4);
  state.change({ calm: true });
  assert.equal(loadStore().playToday.seconds, 4);
});
