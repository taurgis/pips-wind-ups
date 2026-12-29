/** The two notices of the engine carry this game's drawing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { watchContext } from '../../src/app/recovery.js';
import { showStartupError } from '../../src/app/startup-error.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

/** The class of what stands first in the notice: the drawing, above the words. */
const emblem = (browser) => browser.byClass('notice').children[0].getAttribute('class');

test('a refused shader is said with Pip above it', () => {
  const browser = installBrowser();
  const canvas = browser.document.createElement('canvas');
  watchContext(canvas, { onLost() {}, onRestored() {} });
  canvas.dispatch('paintfailed', { detail: 'S0032' });
  assert.equal(emblem(browser), 'brand-emblem');
});

test('a game that cannot start says so with Pip above it', (t) => {
  t.mock.method(console, 'error', () => {});
  const browser = installBrowser();
  browser.document.getElementById = () => null;
  showStartupError(new Error('no'));
  assert.equal(emblem(browser), 'brand-emblem');
});
