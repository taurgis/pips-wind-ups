/** A line that reads aloud on a tap is named so only while the device can read it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { setLocale } from '../../../src/i18n/index.js';
import { LEVELS } from '../../../src/levels/index.js';
import { createPlayUi } from '../../../src/ui/play/index.js';
import '../../../src/ui/base/register.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

function bubble(readable) {
  const browser = installBrowser();
  setLocale('en');
  const ui = createPlayUi(browser.document.body, {
    canReadAloud: () => readable,
    leftHanded: () => false,
    getHint: () => null,
    locate: () => ({ x: 100, y: 500 }),
  });
  ui.start(LEVELS[0]);
  return { line: browser.find('bubble'), pip: browser.find('pip') };
}

test('the bubble is named "Read to me" only when the device can read', () => {
  assert.equal(bubble(true).line.getAttribute('title'), 'Read to me');
  assert.equal(bubble(false).line.getAttribute('title'), null);
});

test('the button on Pip is named for what it does, with or without a voice', () => {
  assert.equal(bubble(false).pip.getAttribute('aria-label'), 'Ask Pip');
});
