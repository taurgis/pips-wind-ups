/**
 * Fingers on the buttons: one that slides a little while it taps still means that button, one that
 * goes on tapping does not press what has just come, and a card that came by itself waits for a
 * finger that is still tapping.
 */
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { levelTitle, openDevice, pressPlay, solve, testInTurn, useGame, withSave } from './helpers.mjs';

const game = useGame();
const PHONE = { width: 375, height: 667 };
const SAVE = { solved: [1], soundChosen: true, muted: true };

const middle = async (page, selector) => {
  const box = await page.locator(selector).first().boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/** A finger that comes down on a button and slides so far before it lets go. */
async function slid(page, selector, dx) {
  const box = await page.locator(selector).boundingBox();
  const from = { x: box.x + box.width / 2 - dx / 2, y: box.y + box.height / 2 };
  const hand = await page.context().newCDPSession(page);
  const send = (type, at) => hand.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  await send('touchStart', from);
  for (const part of [0.5, 1]) await send('touchMove', { x: from.x + dx * part, y: from.y });
  await send('touchEnd');
  await page.waitForTimeout(600);
  await hand.detach();
}

/** Taps given their own times and sent without waiting: a slow runner sees the same hurried child.
 *  `start`: seconds since 1970, what the times of `after` count from. */
async function taps(page, at, after, start = Date.now() / 1000) {
  const hand = await page.context().newCDPSession(page);
  await Promise.all(after.flatMap((later) => [
    hand.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at], timestamp: start + later }),
    hand.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: start + later + 0.03 }),
  ]));
  await page.waitForTimeout(600);
  await hand.detach();
}

testInTurn('a tap that slides a little still counts, one that slides off does not', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, PHONE, { isMobile: true });
  await withSave(page, SAVE);
  await slid(page, '.home [data-key="play"]', 90);
  assert.equal(await page.locator('.play-bottom').count(), 0, 'slid far: nothing');
  await slid(page, '.home [data-key="play"]', 22);
  await page.waitForSelector('.play-bottom');
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('quick taps on Home open nothing on the start screen that follows', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, PHONE, { isMobile: true });
  await withSave(page, SAVE);
  await pressPlay(page);
  await page.waitForSelector('.play-bottom');
  await taps(page, await middle(page, '.play [data-key="home"]'), [0, 0.09, 0.18]);
  await page.waitForSelector('.home [data-key="play"]');
  assert.equal(await page.locator('.modal').count(), 0, 'a dialog came up');
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('a finger that keeps tapping does not press Next on the card that just came', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, PHONE);
  await withSave(page, SAVE);
  await pressPlay(page);
  await page.waitForSelector('.play-top h1');
  // When the card came, on the clock that the times of the touches are on.
  await page.evaluate(() => {
    new window.MutationObserver((_, watch) => {
      if (!document.querySelector('.play-card')) return;
      window.__shown = Date.now() / 1000;
      watch.disconnect();
    }).observe(document.body, { childList: true, subtree: true });
  });
  await solve(page, createSession(LEVELS[1]));
  const next = await middle(page, '.play-card [data-key="next"]');
  // A finger that was still tapping: one tap from just before the card, which a slow device hears
  // of late, and one right after it.
  await taps(page, next, [-0.2, 0.2], await page.evaluate(() => window.__shown));
  assert.match(await levelTitle(page), /\b2$/, 'still level 2');
  assert.equal(await page.locator('.play-card').count(), 1);
  // Once the finger rests, a tap counts.
  await page.waitForTimeout(600);
  await page.touchscreen.tap(next.x, next.y);
  await page.waitForSelector('.play-card', { state: 'detached' });
  assert.match(await levelTitle(page), /\b3$/);
  assert.deepEqual(problems, []);
  await context.close();
});
