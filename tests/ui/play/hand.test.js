/** The pointing hand is as large as the toys beside it ask for. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../../src/levels/index.js';
import { createPlayUi } from '../../../src/ui/play/index.js';
import '../../../src/ui/base/register.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

/** The hand of level 1, on a screen where a tile is this wide. */
function handBeside(tile) {
  const browser = installBrowser();
  const ui = createPlayUi(browser.document.body, {
    canReadAloud: () => false, leftHanded: () => false, getHint: () => null,
    locate: (what) => (Array.isArray(what) ? { x: what[0] * tile, y: 0 } : { x: 10, y: 10 }),
  });
  ui.start(LEVELS[0]);
  ui.sync({ inChest: 0, total: 4, canUndo: false, stuck: false });
  return Number(browser.byClass('play-hand').style['--grow']);
}

test('on a small screen the hand keeps its size; beside large tiles it grows, up to twice', () => {
  assert.equal(handBeside(60), 1);
  assert.equal(handBeside(120), 1.6);
  assert.equal(handBeside(400), 2);
});
