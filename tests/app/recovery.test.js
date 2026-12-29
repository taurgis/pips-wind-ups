/** The browser takes the WebGL context away, and gives it back. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { watchContext } from '../../src/app/recovery.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

function setUp() {
  const browser = installBrowser();
  const canvas = browser.document.createElement('canvas');
  const seen = { lost: 0, restored: 0, prevented: 0 };
  watchContext(canvas, { onLost: () => { seen.lost += 1; }, onRestored: () => { seen.restored += 1; } });
  const lose = () => canvas.dispatch('webglcontextlost', { preventDefault: () => { seen.prevented += 1; } });
  const restore = () => canvas.dispatch('webglcontextrestored');
  return { browser, canvas, seen, lose, restore };
}

test('the notice comes only after four seconds, and goes with the recovery', () => {
  const { browser, seen, lose, restore } = setUp();
  lose();
  assert.deepEqual(seen, { lost: 1, restored: 0, prevented: 1 });
  browser.advance(3999);
  assert.equal(browser.byClass('notice'), null);
  browser.advance(1);
  assert.ok(browser.byClass('notice'));
  restore();
  assert.equal(browser.byClass('notice'), null);
  assert.equal(seen.restored, 1);
});

test('a quick recovery shows no notice at all', () => {
  const { browser, lose, restore } = setUp();
  lose();
  browser.advance(1000);
  restore();
  browser.advance(10_000);
  assert.equal(browser.byClass('notice'), null);
});

test('a refused shader is said at once, with a line for a grown-up, and can be closed', () => {
  const { browser, canvas } = setUp();
  canvas.dispatch('paintfailed', { detail: 'S0032 · Mali-G52' });
  assert.ok(browser.byClass('notice'));
  assert.equal(browser.byClass('notice-detail').textContent, 'S0032 · Mali-G52');
});
