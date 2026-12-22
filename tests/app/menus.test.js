/** The screens around a level, with the real start screen and cards. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMenus } from '../../src/app/menus.js';
import { LEVELS } from '../../src/levels/index.js';
import { createBackNavigation } from '../../src/platform/back-navigation.js';
import { localDay } from '../../src/shared/play-time.js';
import { lateHistory } from '../helpers/history.js';
import { installBrowser } from './fake-browser.js';

/** @param {Object} [changes] to the save of a child who has answered about sound */
function setUp(context, changes = {}) {
  // Node has no WebGL: the start screen says so and goes on without its picture.
  context.mock.method(console, 'warn', () => {});
  context.mock.method(console, 'error', () => {});
  const browser = installBrowser();
  const seen = { played: [], changes: [], kept: [], stored: 0, playing: false };
  const history = lateHistory();
  let menus = null;
  const state = {
    save: {
      solved: [], muted: true, soundChosen: true, crashReports: false, crashPromptDismissed: false,
      parental: { limitMin: 0, breakEvery: 0 }, ...changes,
    },
    change(patch) {
      seen.changes.push(patch);
      state.save = { ...state.save, ...patch };
      menus.applied(state.save);
    },
    keep(patch) {
      seen.kept.push(patch);
      state.save = { ...state.save, ...patch };
    },
    store() { seen.stored = seen.kept.length; },
  };
  menus = createMenus({
    root: browser.document.body,
    back: createBackNavigation(history),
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
  /** The sum, answered right: with `Math.random` held at 0.9 it is "type ninety". */
  const answerSum = () => {
    browser.byClass('gate-input').value = '90';
    browser.byClass('gate').dispatch('submit');
  };
  return { browser, menus, seen, history, answerSum };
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

test('the sound question keeps its place on every screen until it is answered', (context) => {
  const { browser, menus } = setUp(context, { soundChosen: false });
  menus.showHome();
  const asked = () => browser.byClass('home').classList.contains('has-question');
  assert.equal(asked(), true);
  browser.find('rooms').click();
  assert.equal(asked(), true, 'the next screen too');
  browser.find('back').click();
  const soundButton = () => browser.byClass('home-sound').children.at(-1).textContent;
  const silent = soundButton();
  browser.find('sound-yes').click();
  assert.equal(asked(), false);
  assert.notEqual(soundButton(), silent, 'the sound button shows the answer');
});

test('from the tired card to the grown-ups, and back again step by step', async (context) => {
  context.mock.method(Math, 'random', () => 0.9);
  const { browser, menus, seen, history, answerSum } = setUp(context, usedUp());
  menus.showHome();
  browser.find('play').click();
  assert.equal(history.depth, 1, 'the card');
  browser.find('grownups').click();
  assert.ok(browser.byClass('gate'), 'the sum comes at once');
  assert.equal(browser.byClass('prompt'), null);
  await history.settle();
  assert.equal(history.depth, 2, 'settings, and the sum over them');
  answerSum();
  await history.settle();
  assert.ok(browser.find('extra'), "the grown-ups' corner");
  browser.find('extra').click();
  assert.equal(seen.kept.at(-1).playToday.bonus, 15);
  assert.equal(seen.stored, 1, 'and it is stored at once');
  assert.equal(browser.find('extra'), null, 'time again, so no button for more');
  history.back();
  await history.settle();
  assert.equal(browser.find('extra'), null);
  assert.ok(browser.byClass('settings'));
  history.back();
  await history.settle();
  assert.equal(browser.byClass('modal'), null);
  assert.equal(history.depth, 0);
});

test('yes to crash reports asks the sum at once, and back closes it', async (context) => {
  const { browser, menus, history } = setUp(context);
  menus.crashed();
  menus.showHome();
  browser.find('crash-yes').click();
  assert.ok(browser.byClass('gate'));
  await history.settle();
  assert.equal(history.depth, 1);
  history.back();
  await history.settle();
  assert.equal(browser.byClass('modal'), null);
  assert.equal(history.depth, 0);
});
