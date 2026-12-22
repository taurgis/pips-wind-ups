/** The frame loop: hidden and covered. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoop } from '../../src/app/loop.js';
import { installBrowser } from './fake-browser.js';

function setUp() {
  const browser = installBrowser();
  const seen = { board: [], always: [], hidden: 0, visible: 0 };
  const loop = createLoop({
    board: (dt) => seen.board.push(dt),
    always: (dt) => seen.always.push(dt),
    onHidden: () => { seen.hidden += 1; },
    onVisible: () => { seen.visible += 1; },
  });
  return { browser, loop, seen };
}

test('a hidden page stops the loop, a visible one starts it again without a jump', () => {
  const { browser, loop, seen } = setUp();
  loop.start();
  loop.start();
  assert.equal(browser.frames(), 1, 'one loop, however often it is started');
  browser.frame();
  browser.hide(true);
  assert.equal(seen.hidden, 1);
  assert.equal(browser.frames(), 0);
  loop.start();
  assert.equal(browser.frames(), 0, 'not while hidden');
  browser.advance(60_000);
  browser.hide(false);
  assert.equal(seen.visible, 1);
  browser.frame();
  assert.equal(seen.always.length, 2);
  assert.ok(seen.always.at(-1) < 0.02, 'the time away does not count');
});

test('a cover stops drawing the board, not the clock', () => {
  const { browser, loop, seen } = setUp();
  loop.start();
  loop.cover('home', true);
  loop.cover('settings', true);
  browser.frame();
  assert.deepEqual([seen.board.length, seen.always.length], [0, 1]);
  loop.cover('settings', false);
  browser.frame();
  assert.equal(seen.board.length, 0, 'every cover has to go');
  loop.cover('home', false);
  browser.frame();
  assert.deepEqual([seen.board.length, seen.always.length], [1, 3]);
});
