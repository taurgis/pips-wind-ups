/** The screens around a level, with the real start screen and cards. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { dawn, dusk, isEvening } from '../../src/app/evening.js';
import { createMenus } from '../../src/app/menus.js';
import { LEVELS } from '../../src/levels/index.js';
import { createBackNavigation } from 'pips-engine/platform/back-navigation.js';
import { localDay } from '../../src/shared/play-time.js';
import { lateHistory } from 'pips-engine/testing/history.js';
import { solveSum, typeSum } from '../ui/settings/harness.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

/** @param {Object} [changes] to the save of a child who has answered about sound */
function setUp(context, changes = {}) {
  // Node has no WebGL: the start screen says so and goes on without its picture.
  context.mock.method(console, 'warn', () => {});
  context.mock.method(console, 'error', () => {});
  const browser = installBrowser();
  const seen = { played: [], changes: [], kept: [], sounds: [], stored: 0, playing: false, forgot: 0 };
  const history = lateHistory();
  let menus = null;
  const state = {
    save: {
      solved: [], feats: [], kept: [], newest: null, muted: true, soundChosen: true, crashReports: false, crashPromptDismissed: false,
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
    replace(next) { state.save = next; },
  };
  menus = createMenus({
    root: browser.document.body,
    back: createBackNavigation(history),
    reader: { speak() {}, canSpeak: () => false, hasVoice: () => false, onVoices() {} },
    install: { way: () => 'browser', offlineReady: () => false, ask() {}, onChange() {} },
    levels: LEVELS,
    state: () => state,
    loop: { cover() {} },
    onPlay: (id) => seen.played.push(id),
    onForget: () => { seen.forgot += 1; },
    playing: () => seen.playing,
    onUpdate() {},
    onSettingsClosed: () => menus.showHome(),
    sfx: (name, detail) => seen.sounds.push([name, detail]),
  });
  /** The sum, answered right. */
  const answerSum = () => typeSum(browser.document, solveSum(browser.byClass('gate-sum').textContent));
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
  assert.ok(browser.find('more-time'));
  assert.ok(browser.find('play'), 'still on the start screen');
});

test('the crash question waits for the start screen', (context) => {
  const { browser, menus, seen } = setUp(context);
  seen.playing = true;
  menus.crashed();
  assert.equal(browser.find('crash-open'), null);
  seen.playing = false;
  menus.showHome();
  assert.ok(browser.find('crash-open'));
  assert.match(browser.find('privacy').getAttribute('href'), /^\.\/privacy\.html#/);
  browser.find('crash-no').click();
  assert.deepEqual(seen.changes, [{ crashPromptDismissed: true }]);
  assert.equal(browser.find('crash-open'), null);
  menus.crashed();
  assert.equal(browser.find('crash-open'), null, 'asked once');
});

const sound = (browser) => browser.find('sound');

test('the sound button asks about sound until it is answered, and a tap is a yes', (context) => {
  const { browser, menus, seen } = setUp(context, { soundChosen: false });
  menus.showHome();
  assert.equal(sound(browser).getAttribute('aria-pressed'), null, 'a question, not a switch yet');
  assert.equal(sound(browser).children.length, 2, 'the drawing and the question');
  browser.find('rooms').click();
  browser.find('back').click();
  assert.ok(sound(browser).classList.contains('is-asking'), 'still asked after another screen');
  sound(browser).click();
  assert.deepEqual(seen.changes, [{ muted: false, soundChosen: true }]);
  assert.equal(sound(browser).classList.contains('is-asking'), false);
  assert.equal(sound(browser).getAttribute('aria-pressed'), 'true');
  assert.equal(sound(browser).children.length, 1, 'only the drawing is left');
  sound(browser).click();
  assert.equal(sound(browser).getAttribute('aria-pressed'), 'false');
});

test('Play without an answer about sound is a no', (context) => {
  const { browser, menus, seen } = setUp(context, { soundChosen: false, muted: false });
  menus.showHome();
  browser.find('play').click();
  assert.deepEqual(seen.changes, [{ muted: true, soundChosen: true }]);
  assert.deepEqual(seen.played, [1]);
});

test('the globe opens the languages alone, and a choice goes back to the start screen', async (context) => {
  const { browser, menus, seen, history } = setUp(context);
  menus.showHome();
  browser.find('language').click();
  await history.settle();
  assert.ok(browser.find('lang-de'));
  assert.equal(browser.find('back'), null, 'no settings page under it');
  browser.find('lang-de').click();
  await history.settle();
  assert.deepEqual(seen.changes, [{ locale: 'de', localeChosen: true }]);
  assert.equal(browser.byClass('modal'), null);
  assert.equal(history.depth, 0);
  assert.ok(browser.find('play'));
});

test('the device back button closes the languages', async (context) => {
  const { browser, menus, history } = setUp(context);
  menus.showHome();
  browser.find('language').click();
  await history.settle();
  history.back();
  await history.settle();
  assert.equal(browser.byClass('modal'), null);
  assert.equal(history.depth, 0);
});

test('more time from the tired card: the sum, then Play on the same card', async (context) => {
  const { browser, menus, seen, history, answerSum } = setUp(context, usedUp());
  menus.showHome();
  browser.find('play').click();
  assert.equal(history.depth, 1, 'the card');
  browser.find('more-time').click();
  assert.ok(browser.byClass('gate'), 'the sum comes at once');
  assert.equal(browser.byClass('prompt'), null);
  assert.equal(seen.kept.length, 0);
  await history.settle();
  assert.equal(history.depth, 1, 'the sum');
  answerSum();
  await history.settle();
  assert.equal(seen.kept.at(-1).playToday.bonus, 15);
  assert.equal(seen.stored, 1, 'and it is stored at once');
  assert.equal(history.depth, 1, 'the card that says so');
  browser.find('rest-play').click();
  await history.settle();
  assert.equal(history.depth, 0);
  assert.equal(browser.byClass('modal'), null);
  assert.deepEqual(seen.played, [1]);
});

test('a sum for more time that is closed leaves the start screen and the limit', async (context) => {
  const { browser, menus, seen, history } = setUp(context, usedUp());
  menus.showHome();
  browser.find('play').click();
  browser.find('more-time').click();
  await history.settle();
  history.back();
  await history.settle();
  assert.equal(browser.byClass('modal'), null);
  assert.equal(history.depth, 0);
  assert.equal(seen.kept.length, 0);
  assert.ok(browser.find('play'));
});

test('after a crash the sum leads to the switch, which stays off until it is pressed', async (context) => {
  const { browser, menus, seen, history, answerSum } = setUp(context);
  menus.crashed();
  menus.showHome();
  browser.find('crash-open').click();
  assert.ok(browser.byClass('gate'));
  await history.settle();
  answerSum();
  await history.settle();
  assert.ok(browser.find('tab-about'), "the grown-ups' corner");
  assert.ok(browser.find('licenses'), 'at the part about this game');
  assert.deepEqual(seen.changes, [], 'the answer to the sum turns nothing on');
});

test('the sum after a crash, closed, leaves the child on the start screen', async (context) => {
  const { browser, menus, history } = setUp(context);
  menus.crashed();
  menus.showHome();
  browser.find('crash-open').click();
  assert.ok(browser.byClass('gate'));
  await history.settle();
  history.back();
  await history.settle();
  assert.equal(browser.byClass('modal'), null);
  assert.equal(history.depth, 0);
});

test('switching the sound on is answered once, switching it off or a no is not', (context) => {
  const { browser, menus, seen } = setUp(context, { soundChosen: false, localeChosen: true });
  menus.showHome();
  sound(browser).click();
  assert.equal(seen.sounds.length, 1);
  const [name, detail] = seen.sounds[0];
  assert.equal(name, 'wake');
  assert.equal(detail.keep, true);
  assert.equal(detail.then.mood, 'cheer');
  assert.ok(detail.then.text.length > 1, 'words for the rhythm of the line');
  sound(browser).click();
  assert.equal(seen.sounds.length, 1, 'off is silent');
  sound(browser).click();
  assert.equal(seen.sounds.length, 2);
});

test('Play without an answer about sound says nothing', (context) => {
  const { browser, menus, seen } = setUp(context, { soundChosen: false });
  menus.showHome();
  browser.find('play').click();
  assert.deepEqual(seen.sounds, []);
});

test('the switch in the settings is answered too', async (context) => {
  const { browser, menus, seen, history } = setUp(context);
  menus.showHome();
  browser.find('settings').click();
  await history.settle();
  browser.find('sound').click();
  assert.equal(seen.sounds.length, 1);
  assert.equal(seen.sounds[0][0], 'wake');
});

test('after a tidied room the start screen stays in evening colours until Play', (context) => {
  dawn();
  const { browser, menus, seen } = setUp(context);
  menus.showHome();
  assert.equal(browser.byClass('home--evening'), null);
  dusk();
  menus.showHome();
  assert.ok(browser.byClass('home--evening'));
  browser.find('rooms').click();
  browser.find('back').click();
  assert.ok(browser.byClass('home--evening'), 'still evening after a look around');
  browser.find('play').click();
  assert.equal(seen.played.length, 1);
  assert.equal(isEvening(), false);
});

test('starting again in the settings forgets the level that was half way', async (context) => {
  const { browser, menus, seen, history, answerSum } = setUp(context, { solved: [1] });
  menus.showHome();
  for (const [key, sum] of [['settings'], ['grownups', true], ['tab-saves'], ['reset', true], ['reset-yes']]) {
    browser.find(key).click();
    await history.settle();
    if (!sum) continue;
    answerSum();
    await history.settle();
  }
  assert.equal(seen.forgot, 1);
});
