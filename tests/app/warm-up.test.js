/** Preparing the first level behind the start screen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWarmUp, prepareNext } from '../../src/app/warm-up.js';
import { LEVELS } from '../../src/levels/index.js';
import { installBrowser, settle } from './fake-browser.js';

/** One frame, and the pause after it. */
async function next(browser) {
  await settle();
  browser.frame();
  await settle();
  browser.advance(40);
  await settle();
}

test('one step after each frame and pause, and a promise is waited for', async () => {
  const browser = installBrowser();
  const done = [];
  let finish;
  const warmUp = createWarmUp(() => [
    () => done.push(1),
    () => new Promise((resolve) => {
      done.push(2);
      finish = resolve;
    }),
    () => done.push(3),
  ]);
  warmUp.start();
  await settle();
  assert.deepEqual(done, [], 'the start screen is drawn first');
  await next(browser);
  assert.deepEqual(done, [1]);
  await next(browser);
  assert.deepEqual(done, [1, 2]);
  await next(browser);
  assert.deepEqual(done, [1, 2], 'still waiting for the second');
  finish();
  await next(browser);
  assert.deepEqual(done, [1, 2, 3]);
});

test('nothing more runs after a tap stopped it', async () => {
  const browser = installBrowser();
  const done = [];
  const warmUp = createWarmUp(() => [() => done.push(1), () => done.push(2)]);
  warmUp.start();
  await next(browser);
  warmUp.stop();
  await next(browser);
  assert.deepEqual(done, [1]);
});

test('a step that fails ends the preparation and nothing else', async (context) => {
  const warn = context.mock.method(console, 'warn', () => {});
  const browser = installBrowser();
  const done = [];
  const warmUp = createWarmUp(() => [() => { throw new Error('boom'); }, () => done.push(2)]);
  warmUp.start();
  await next(browser);
  await next(browser);
  assert.deepEqual(done, []);
  assert.equal(warn.mock.callCount(), 1);
});

test('it is the level that Play opens that is prepared', () => {
  const asked = [];
  const board = { prepare: (level, position, canGo, room, card) => asked.push({ level, position, canGo, room, card }) };
  prepareNext(board, LEVELS, [1, 2], (room) => `room ${room}`);
  const [{ level, position, canGo, room, card }] = asked;
  assert.equal(level.id, 3);
  assert.equal(position.gone, 0);
  assert.ok(canGo.length > 0);
  assert.equal(room, `room ${level.room}`);
  assert.equal(typeof card.kind, 'string');
});
