/**
 * The first version from start to finish in a real browser, on the production
 * build: `npm run e2e` (it needs `npx playwright install chromium` once).
 */
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { levelTitle, openDevice, serve, shot, solve, tapToy } from './helpers.mjs';

const SCREENS = {
  portrait: { width: 375, height: 667 },
  landscape: { width: 667, height: 375 },
};

let server;
let browser;

before(async () => {
  server = await serve();
  browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

/** Make the first tap that leads to a dead end, and take it back with the button. */
async function deadEnd(page, session, name) {
  const wrong = session.canGo().find((toy) => {
    const trial = createSession(session.level);
    trial.tap(toy);
    return trial.stuck;
  });
  assert.notEqual(wrong, undefined, 'level 7 has a first tap that leads to a dead end');
  await tapToy(page, session, wrong);
  await page.waitForSelector('.play-bottom .btn.is-glowing');
  await shot(page, `${name}-dead-end`);
  // The button pulses, so it is never "stable" to Playwright.
  await page.click('.play-bottom .btn.is-glowing', { force: true });
  session.undo();
  assert.equal(session.stuck, false);
  await page.waitForSelector('.play-bottom .btn.is-glowing', { state: 'detached' });
}

for (const [name, viewport] of Object.entries(SCREENS)) {
  test(`all ten levels, ${name}`, { timeout: 600_000 }, async () => {
    const { context, page, problems } = await openDevice(browser, server.url, viewport);

    // Sound is asked about once. Upright the answer is yes; on its side Play is tapped at once.
    await page.waitForSelector('.prompt-sound');
    await shot(page, `${name}-start`);
    if (name === 'portrait') await page.click('.prompt-sound .btn:first-of-type');
    await page.click('.home .btn--primary');

    for (const level of LEVELS) {
      await page.waitForSelector('.play-top h1');
      assert.match(await levelTitle(page), new RegExp(`\\b${level.id}$`));
      await shot(page, `${name}-level-${level.id}`);
      const session = createSession(level);
      if (level.id === 7) await deadEnd(page, session, name);
      await solve(page, session);
      await shot(page, `${name}-level-${level.id}-solved`);

      if (level.id === 7) {
        // The progress survives a reload, and Play goes on where the child was.
        await page.reload();
        await page.waitForFunction(() => window.__pip);
        assert.equal(await page.$('.prompt-sound'), null, 'sound is not asked twice');
        await page.click('.home .btn--primary');
      } else {
        await page.click('.play-card .btn--primary');
      }
    }

    // The last card goes back to the start.
    await page.waitForSelector('.home');
    const save = await page.evaluate(() => JSON.parse(window.localStorage.getItem('pip-wind-ups.v1')).data);
    assert.deepEqual(save.solved, LEVELS.map((level) => level.id));
    assert.equal(save.muted, name !== 'portrait');
    assert.deepEqual(problems, []);
    await context.close();
  });
}

test('works with the network off after one visit', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(browser, server.url, SCREENS.portrait);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForTimeout(1000);
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await page.click('.home .btn--primary');
  await solve(page, createSession(LEVELS[0]));
  assert.deepEqual(problems, []);
  await context.close();
});

test('the device back button leaves a level or the settings, and still works after the home button', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(browser, server.url, SCREENS.portrait);
  const leaveWithBack = async () => {
    await page.waitForSelector('.play');
    await page.goBack();
    await page.waitForSelector('.play', { state: 'detached' });
    await page.waitForSelector('.home');
  };
  await page.click('.home .btn--primary');
  await leaveWithBack();
  await page.click('.home .btn--primary');
  await page.click('.play-top .btn');
  await page.click('.home .btn--primary');
  await leaveWithBack();
  await page.click('.home-row .btn:nth-child(2)');
  await page.waitForSelector('.modal');
  await page.goBack();
  await page.waitForSelector('.modal', { state: 'detached' });
  assert.equal(new URL(page.url()).origin, new URL(server.url).origin, 'still in the game');
  assert.deepEqual(problems, []);
  await context.close();
});

test('a used-up day says Pip is tired after the level, and keeps Play closed', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(browser, server.url, SCREENS.portrait);
  await page.evaluate(() => {
    const day = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    window.localStorage.setItem('pip-wind-ups.v1', JSON.stringify({
      solved: [],
      parental: { limitMin: 15, breakEvery: 0 },
      playToday: { day: `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`, seconds: 898 },
    }));
  });
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await page.click('.home .btn--primary');
  await page.waitForTimeout(3000);
  // The limit passed while the level was open: it is not interrupted.
  await solve(page, createSession(LEVELS[0]));
  await page.waitForSelector('.play-tired');
  await shot(page, 'tired-card');
  await page.click('.play-card .btn--primary');
  await page.click('.home .btn--primary');
  await page.waitForSelector('.modal .prompt');
  await shot(page, 'tired-start');
  assert.equal(await page.$('.play'), null);
  assert.deepEqual(problems, []);
  await context.close();
});
