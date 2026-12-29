/** The play screen while the toys of a new level are still arriving. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../../src/levels/index.js';
import { createPlayUi } from '../../../src/ui/play/index.js';
import '../../../src/ui/base/register.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

test('the hand and Pip’s line, and his chirp with it, come after the toys', () => {
  const browser = installBrowser();
  const said = [];
  const ui = createPlayUi(browser.document.body, {
    canReadAloud: () => false, leftHanded: () => false, getHint: () => null,
    locate: () => ({ x: 10, y: 10 }), onPipSay: (text) => said.push(text),
  });
  ui.hold(true);
  ui.start(LEVELS[0]);
  ui.sync({ inChest: 0, total: 4, canUndo: false, stuck: false });
  assert.equal(browser.byClass('play-bubble').hidden, true);
  assert.equal(browser.byClass('play-hand').hidden, true);
  assert.deepEqual(said, []);
  ui.hold(false);
  assert.equal(browser.byClass('play-bubble').hidden, false);
  assert.equal(browser.byClass('play-hand').hidden, false);
  assert.equal(said.length, 1);
});
