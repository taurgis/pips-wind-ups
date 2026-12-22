/** Play time is counted every frame and written only now and then. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayTime } from '../../src/app/play-time.js';
import { installBrowser } from './fake-browser.js';

function setUp() {
  const browser = installBrowser();
  const save = { solved: [], parental: { limitMin: 0, breakEvery: 0 } };
  const playTime = createPlayTime(() => save);
  const stored = () => browser.storage.writes.filter((key) => key === 'pip-wind-ups.v1').length;
  return { browser, save, playTime, stored };
}

test('stored every ten seconds of play', () => {
  const { save, playTime, stored } = setUp();
  for (let second = 0; second < 9; second++) playTime.add(1);
  assert.equal(stored(), 0);
  playTime.add(1);
  assert.equal(stored(), 1);
  assert.equal(save.playToday.seconds, 10);
  for (let second = 0; second < 10; second++) playTime.add(1);
  assert.equal(stored(), 2);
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
