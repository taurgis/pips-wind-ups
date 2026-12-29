/**
 * What fingers can do besides tapping one thing: two of them on two buttons, a
 * swipe over a long screen, and a page that is zoomed all the same. Chromium
 * only, with its mobile viewport: Safari's own pinch needs a real iPad.
 */
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { answerGate, expectGate, openDevice, pressPlay, solve, testInTurn, useGame, withSave } from './helpers.mjs';
import { pinch, swipeUp } from './fingers.mjs';

const game = useGame();

const PHONE = { width: 375, height: 667 };
/** The smallest iPhone in Safari: here the settings and the corner have to scroll. */
const SMALL = { width: 320, height: 454 };

const scale = (page) => page.evaluate(() => Math.round(window.visualViewport.scale * 100) / 100);

/** The middle of an element, to put a finger on. */
const middle = async (page, selector) => {
  const box = await page.locator(selector).first().boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/** Two fingers that land on two things and move apart. */
async function spreadOver(page, first, second) {
  await pinch(page, [await middle(page, first), await middle(page, second)], 2);
  await page.waitForTimeout(300);
}

testInTurn('two fingers on two buttons do not zoom the game', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, PHONE, { isMobile: true });
  await withSave(page, { solved: [1, 2, 3, 4, 5, 6, 7, 8], soundChosen: true, muted: true });

  await spreadOver(page, '.home [data-key="rooms"]', '.home [data-key="shelf"]');
  assert.equal(await scale(page), 1, 'the start screen');
  await page.click('.home [data-key="rooms"]');
  await spreadOver(page, '.home [data-key="mats"]', '.home [data-key="back"]');
  assert.equal(await scale(page), 1, 'the rooms');
  await page.click('.home [data-key="mats"]');
  await spreadOver(page, '.make-back', '[data-key="place-3"]');
  assert.equal(await scale(page), 1, 'the list of own mats');
  await page.click('[data-key="place-0"]');
  await spreadOver(page, '[data-key="tool-robot"]', '[data-key="tool-bin"]');
  assert.equal(await scale(page), 1, 'making a mat');

  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await page.click('.home [data-key="settings"]');
  await spreadOver(page, '.settings [data-key="sound"]', '.settings-grownups');
  assert.equal(await scale(page), 1, 'the settings');
  await page.keyboard.press('Escape');

  await pressPlay(page);
  await page.waitForSelector('.play-bottom');
  await spreadOver(page, '.play [data-key="undo"]', '.play [data-key="restart"]');
  assert.equal(await scale(page), 1, 'a level');
  await pinch(page, [{ x: 150, y: 300 }, { x: 220, y: 300 }], 3);
  assert.equal(await scale(page), 1, 'the mat itself');

  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('a page that is zoomed all the same can be pinched back', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, PHONE, { isMobile: true });
  const cdp = await context.newCDPSession(page);
  const zoomIn = async () => {
    await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
    await page.waitForFunction(() => document.documentElement.hasAttribute('data-zoomed'));
  };
  const pinchBack = async () => {
    await pinch(page, [{ x: 10, y: 300 }, { x: 180, y: 300 }], 0.3);
    await page.waitForTimeout(300);
  };

  await zoomIn();
  await pinchBack();
  assert.equal(await scale(page), 1, 'on the start screen');

  await pressPlay(page);
  await page.waitForSelector('.play-bottom');
  await zoomIn();
  await pinchBack();
  assert.equal(await scale(page), 1, 'on the mat of a level');
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-zoomed'));

  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('three quick taps on Next make no move in the level it opens', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, PHONE);
  await withSave(page, { solved: [1], soundChosen: true, muted: true });
  await pressPlay(page);
  await page.waitForSelector('.play-top h1');
  await solve(page, createSession(LEVELS[1]));
  const next = await middle(page, '.play-card [data-key="next"]');
  // The buttons of a card that has just come wait a moment before a finger counts.
  await page.waitForSelector('.play-card [data-key="next"]:not([data-settling])');
  // Sent as a child taps, without waiting for the game to have heard the one before: a slow
  // machine that opens the level for half a second must not spread them out.
  const sent = [];
  for (let taps = 0; taps < 3; taps++) {
    sent.push(page.touchscreen.tap(next.x, next.y));
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  await Promise.all(sent);
  await page.waitForSelector('.play-card', { state: 'detached' });
  // Long enough for a toy to have reached the chest.
  await page.waitForTimeout(1500);
  assert.match(await page.textContent('.play-top h1'), /\b3$/);
  assert.match(await page.textContent('.play-count'), /^0\//);
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('settings and grown-ups still scroll, and the corner and privacy page may zoom', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SMALL, { isMobile: true });
  const scrolled = () => page.evaluate(() => document.querySelector('.settings-card').scrollTop);
  const swipeCard = async () => {
    await swipeUp(page, { x: 160, y: 360 }, 220);
    await page.waitForTimeout(400);
  };

  await page.click('.home [data-key="settings"]');
  await swipeCard();
  assert.ok(await scrolled() > 0, 'the settings scroll under a finger');

  await expectGate(page);
  await page.click('.settings-grownups');
  await answerGate(page);
  await page.click('.settings-corner [role="tab"] >> nth=4');
  await swipeCard();
  assert.ok(await scrolled() > 0, 'the grown-ups corner scrolls under a finger');
  await pinch(page, [{ x: 100, y: 240 }, { x: 200, y: 240 }], 2);
  await page.waitForTimeout(300);
  assert.ok(await scale(page) > 1.2, 'a grown-up may zoom in the corner');

  await page.goto(new URL('privacy.html', game.url).href);
  await pinch(page, [{ x: 100, y: 240 }, { x: 200, y: 240 }], 2);
  await page.waitForTimeout(300);
  assert.ok(await scale(page) > 1.2, 'the privacy page zooms');

  assert.deepEqual(problems, []);
  await context.close();
});
