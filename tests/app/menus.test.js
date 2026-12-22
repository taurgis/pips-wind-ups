/** The screens around a level, with the real start screen and cards. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMenus } from '../../src/app/menus.js';
import { LEVELS } from '../../src/levels/index.js';
import { localDay } from '../../src/platform/play-limits.js';
import { installBrowser } from './fake-browser.js';

/** @param {Object} [changes] to the save of a child who has answered about sound */
function setUp(context, changes = {}) {
  // Node has no WebGL: the start screen says so and goes on without its picture.
  context.mock.method(console, 'warn', () => {});
  context.mock.method(console, 'error', () => {});
  const browser = installBrowser();
  const seen = { played: [], changes: [], playing: false };
  const state = {
    save: {
      solved: [], muted: true, soundChosen: true, crashReports: false, crashPromptDismissed: false,
      parental: { limitMin: 0, breakEvery: 0 }, ...changes,
    },
    change(patch) {
      seen.changes.push(patch);
      state.save = { ...state.save, ...patch };
    },
  };
  const menus = createMenus({
    root: browser.document.body,
    back: { push: () => () => {} },
    reader: { speak() {}, canSpeak: () => false },
    levels: LEVELS,
    state: () => state,
    loop: { cover() {} },
    onPlay: (id) => seen.played.push(id),
    playing: () => seen.playing,
    onUpdate() {},
    onSettingsClosed() {},
    sfx() {},
  });
  return { browser, menus, seen };
}

const usedUp = () => ({
  parental: { limitMin: 15, breakEvery: 0 },
  playToday: { day: localDay(), seconds: 900, bonus: 0, levels: 0, sinceBreak: 0 },
});

test('Play opens the next level', (context) => {
  const { browser, menus, seen } = setUp(context, { solved: [1] });
  menus.showHome();
  browser.find('play').click();
  assert.deepEqual(seen.played, [2]);
});

test('a used-up day blocks Play and says why, with a way to a grown-up', (context) => {
  const { browser, menus, seen } = setUp(context, usedUp());
  menus.showHome();
  browser.find('play').click();
  assert.deepEqual(seen.played, []);
  assert.ok(browser.byClass('prompt'));
  assert.ok(browser.find('grownups'));
  assert.ok(browser.find('play'), 'still on the start screen');
});

test('the crash question waits for the start screen', (context) => {
  const { browser, menus, seen } = setUp(context);
  seen.playing = true;
  menus.crashed();
  assert.equal(browser.find('crash-yes'), null);
  seen.playing = false;
  menus.showHome();
  assert.ok(browser.find('crash-yes'));
  browser.find('crash-no').click();
  assert.deepEqual(seen.changes, [{ crashPromptDismissed: true }]);
  assert.equal(browser.find('crash-yes'), null);
  menus.crashed();
  assert.equal(browser.find('crash-yes'), null, 'asked once');
});
