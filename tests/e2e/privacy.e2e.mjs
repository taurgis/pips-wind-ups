/**
 * The privacy page in a real browser: opened from the grown-ups corner, and by
 * its own address without a network.
 */
import assert from 'node:assert/strict';
import {
  answerGate, expectGate, openDevice, SCREENS, shot, testInTurn, useGame, withSave,
} from './helpers.mjs';

const game = useGame();

const shown = (page) => page.locator('section.current');

testInTurn('the privacy page opens from the corner and offline by its own address', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  // The reload of `withSave` also puts the page under the worker's care.
  await withSave(page, { soundChosen: true, muted: true });

  await expectGate(page);
  await page.click('.home [data-key="settings"]');
  await page.click('[data-key="grownups"]');
  await answerGate(page);
  await page.click('[data-key="tab-about"]');
  await shot(page, 'privacy-about');
  const [privacy] = await Promise.all([context.waitForEvent('page'), page.click('[data-key="privacy"]')]);
  await privacy.waitForSelector('section.current');
  assert.equal(await shown(privacy).getAttribute('lang'), 'nl', 'in the language of the game');
  assert.equal(await shown(privacy).count(), 1);
  assert.ok(await privacy.locator('.contact a[href^="mailto:"]').isVisible());
  await shot(privacy, 'privacy-page');
  await privacy.close();

  // By its address, with no network: the worker must not answer with the game.
  await context.setOffline(true);
  const alone = await context.newPage();
  await alone.goto(`${game.url}privacy.html#en`);
  assert.equal(await alone.locator('h1:visible').textContent(), 'Privacy · Pip’s Wind-Ups');
  // This build has no Sentry address.
  assert.doesNotMatch(await alone.content(), /sentry/i);
  await alone.click('.back:visible');
  await alone.waitForSelector('.home');
  assert.deepEqual(problems, []);
  await context.close();
});
