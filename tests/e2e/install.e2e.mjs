/**
 * Putting the game on a device, in a real browser: the browser's own offer is
 * held back from the child, and the grown-ups corner shows what fits.
 */
import assert from 'node:assert/strict';
import { answerGate, expectGate, openDevice, SCREENS, shot, testInTurn, useGame } from './helpers.mjs';

const game = useGame();

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';

/** Behind the sum, to the part where the game is put on the device. */
async function openGamePart(page) {
  await expectGate(page);
  await page.click('.home [data-key="settings"]');
  await page.click('[data-key="grownups"]');
  await answerGate(page);
  await page.click('[data-key="tab-game"]');
}

/** What Chrome does when it would install: an offer the page may hold back. */
const offer = (page) => page.evaluate(() => {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  event.prompt = async () => { window.__asked = (window.__asked ?? 0) + 1; };
  event.userChoice = Promise.resolve({ outcome: 'accepted' });
  window.dispatchEvent(event);
  return event.defaultPrevented;
});

testInTurn('the browser’s offer waits behind the sum for a grown-up', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  assert.equal(await offer(page), true, 'no install bar in front of the child');
  assert.equal(await page.$('[data-key="install"]'), null);
  await openGamePart(page);
  // The worker has stored the game, so the corner can promise this.
  await page.waitForFunction(() => document.querySelector('.settings-part')?.textContent.includes('offline te spelen'));
  await shot(page, 'install-prompt');
  await page.click('[data-key="install"]');
  await page.waitForSelector('[data-key="install"]', { state: 'detached' });
  assert.equal(await page.evaluate(() => window.__asked), 1);
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('an iPhone gets the steps, and the installed app none', { timeout: 120_000 }, async () => {
  const phone = await openDevice(game.browser, game.url, SCREENS.portrait, { userAgent: IPHONE });
  await openGamePart(phone.page);
  await phone.page.click('[data-key="install"]');
  const steps = await phone.page.textContent('.modal');
  for (const words of ['⋯', 'webapp', 'back-up', 'met internet']) assert.ok(steps.includes(words), words);
  await shot(phone.page, 'install-steps');
  await phone.page.click('[data-key="install-done"]');
  assert.ok(await phone.page.$('[data-key="tab-game"]'));
  assert.deepEqual(phone.problems, []);
  await phone.context.close();

  const app = await openDevice(game.browser, game.url, SCREENS.portrait, { userAgent: IPHONE });
  await app.context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
  await app.page.reload();
  await app.page.waitForFunction(() => window.__pip);
  await openGamePart(app.page);
  await app.page.waitForFunction(() => document.querySelector('.settings-part')?.textContent.includes('offline te spelen'));
  assert.equal(await app.page.$('[data-key="install"]'), null);
  assert.deepEqual(app.problems, []);
  await app.context.close();
});
