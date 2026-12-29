/** Dialogs on the back button, with the real back navigation and a `popstate` that comes late. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackNavigation } from '../../../src/platform/back-navigation.js';
import { openLayer } from '../../../src/ui/base/layer.js';
import { lateHistory } from 'pips-engine/testing/history.js';

function setUp() {
  const browser = lateHistory();
  const back = createBackNavigation(browser);
  const open = [];
  /** A dialog as `openDialog` behaves: closing it twice does nothing. */
  const dialog = (name) => openLayer(back.push, name, (leave) => {
    open.push(name);
    return {
      close() {
        if (!open.includes(name)) return;
        open.splice(open.indexOf(name), 1);
        leave();
      },
    };
  });
  return { back, browser, open, dialog };
}

test('back closes the dialog', async () => {
  const { browser, open, dialog } = setUp();
  dialog('card');
  assert.equal(browser.depth, 1);
  browser.back();
  await browser.settle();
  assert.deepEqual(open, []);
  assert.equal(browser.depth, 0);
});

test('closing it from the game takes it off the back button', async () => {
  const { browser, open, dialog } = setUp();
  dialog('card').close();
  await browser.settle();
  assert.deepEqual(open, []);
  assert.equal(browser.depth, 0);
});

test('one dialog closes and the next opens in the same tap, without a wait', async () => {
  const { browser, open, dialog } = setUp();
  const first = dialog('card');
  first.close();
  dialog('sum');
  await browser.settle();
  assert.deepEqual(open, ['sum']);
  assert.equal(browser.depth, 1);
  browser.back();
  await browser.settle();
  assert.deepEqual(open, []);
  assert.equal(browser.depth, 0);
});

test('what a dialog opens in the same moment lies above it', async () => {
  const { back, browser, open, dialog } = setUp();
  // As the settings do when the game asks for the grown-ups' corner.
  openLayer(back.push, 'settings', (leave) => {
    open.push('settings');
    dialog('sum');
    return {
      close() {
        open.splice(open.indexOf('settings'), 1);
        leave();
      },
    };
  });
  browser.back();
  await browser.settle();
  assert.deepEqual(open, ['settings']);
  browser.back();
  await browser.settle();
  assert.deepEqual(open, []);
  assert.equal(browser.depth, 0);
});
