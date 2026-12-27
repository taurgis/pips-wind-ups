/** A phone on its side waits behind a picture; a tablet plays on, and its board gets the new shape. */
import assert from 'node:assert/strict';
import { onATablet, openDevice, pressPlay, testInTurn, useGame } from './helpers.mjs';

const game = useGame();
const UPRIGHT = { width: 375, height: 667 };
const SIDEWAYS = { width: 667, height: 375 };

/** Whether the board's canvas has the shape of the place it has on the page. */
const unstretched = (page) => page.evaluate(() => {
  const canvas = document.getElementById('scene');
  return Math.abs((canvas.width / canvas.height) / (canvas.clientWidth / canvas.clientHeight) - 1) < 0.02;
});

testInTurn('a phone on its side asks to be held upright, and the level waits', { timeout: 300_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, UPRIGHT, { screen: UPRIGHT });
  await pressPlay(page);
  await page.locator('.play [data-key="home"]').waitFor();
  await page.setViewportSize(SIDEWAYS);
  await page.locator('.turn').waitFor();
  assert.ok((await page.locator('.turn-words').textContent()).length > 5);
  assert.equal(await page.locator('.play [data-key="home"]').isVisible(), false);
  await page.setViewportSize(UPRIGHT);
  await page.locator('.turn').waitFor({ state: 'detached' });
  await page.locator('.play [data-key="home"]').waitFor();
  await page.waitForTimeout(500);
  assert.ok(await unstretched(page));
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('a tablet on its side plays on, and its board gets the new shape', { timeout: 300_000 }, async () => {
  const screen = { width: 768, height: 1024 };
  const { context, page, problems } = await openDevice(game.browser, game.url, screen);
  await onATablet(context);
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await pressPlay(page);
  await page.locator('.play [data-key="home"]').waitFor();
  await page.setViewportSize({ width: 1024, height: 521 });
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.turn').count(), 0);
  assert.ok(await unstretched(page));
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('a canvas that gets a new size without a word from the window is drawn anew', { timeout: 300_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, UPRIGHT);
  await pressPlay(page);
  await page.locator('.play [data-key="home"]').waitFor();
  await page.evaluate(() => { document.getElementById('scene').style.width = '60%'; });
  await page.waitForTimeout(500);
  assert.ok(await unstretched(page));
  assert.deepEqual(problems, []);
  await context.close();
});
