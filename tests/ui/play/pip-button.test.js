/** Pip is a button, and what he asks is lit on the mat (docs/fun-plan.md, F2b). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../../src/levels/index.js';
import { createPlayUi } from '../../../src/ui/play/index.js';
import '../../../src/ui/base/register.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

const WAKE = { roads: [], marks: [], tiles: [[0, 0]] };

function screen() {
  const browser = installBrowser();
  const seen = { pips: 0, said: [], lights: [], hints: 0 };
  const ui = createPlayUi(browser.document.body, {
    canReadAloud: () => false,
    leftHanded: () => false,
    getHint: () => {
      seen.hints += 1;
      return 0;
    },
    getHelp: () => ({ sleeper: 0, by: -1, wake: WAKE, way: WAKE }),
    onLight: (view) => seen.lights.push(view),
    onPip: () => { seen.pips += 1; },
    onPipSay: (text, mood) => seen.said.push([text, mood]),
    locate: () => ({ x: 100, y: 500 }),
  });
  // Level 11 has no lesson, so the first tap on Pip asks.
  ui.start(LEVELS[10]);
  ui.pipAt({ x: 100, y: 500 });
  return { browser, ui, seen, pip: () => browser.find('pip') };
}

test('the button lies on Pip, and is gone while a card is up', () => {
  const { browser, ui, pip } = screen();
  assert.equal(pip().hidden, false);
  assert.equal(pip().style.left, '100px');
  assert.equal(pip().style.top, '500px');
  assert.ok(pip().getAttribute('aria-label'));
  ui.solved({ isNew: true, last: false, rest: null, earned: null, prize: null });
  assert.equal(pip().hidden, true);
  ui.sync({ inChest: 0, total: 3, canUndo: false, stuck: false });
  assert.equal(pip().hidden, false);
  assert.ok(browser.byClass('play-pip'));
});

test('a tap asks, lights the mat and chirps, every time', () => {
  const { browser, seen, pip } = screen();
  pip().click();
  assert.equal(seen.pips, 1);
  assert.equal(seen.lights.at(-1), WAKE);
  assert.equal(browser.byClass('play-bubble').hidden, false);
  assert.equal(seen.said.length, 1);
  // Nothing in the way and too soon for the hand: the same question once more.
  pip().click();
  assert.equal(seen.said.length, 2);
  assert.deepEqual(seen.said.at(-1), seen.said.at(-2));
  assert.equal(seen.hints, 0);
});

test('a tap answers also with nothing to say', () => {
  const browser = installBrowser();
  const said = [];
  let pips = 0;
  const ui = createPlayUi(browser.document.body, {
    canReadAloud: () => false, leftHanded: () => false, getHint: () => 0, getHelp: () => null,
    locate: () => ({ x: 0, y: 0 }), onPip: () => { pips += 1; }, onPipSay: (text, mood) => said.push(mood),
  });
  ui.start(LEVELS[10]);
  browser.find('pip').click();
  assert.equal(pips, 1);
  assert.deepEqual(said, ['cheer']);
});

test('a button that has just come waits a moment before a finger counts, Home does not', () => {
  const { browser, ui } = screen();
  const waits = (key) => browser.find(key).getAttribute('data-settling') === '';
  assert.equal(waits('home'), false);
  for (const key of ['restart', 'undo', 'pip']) assert.equal(waits(key), true, key);
  ui.solved({ isNew: true, last: false, rest: null, earned: null, prize: null });
  for (const key of ['next', 'again']) assert.equal(waits(key), true, key);
});
