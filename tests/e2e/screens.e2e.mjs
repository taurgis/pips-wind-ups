/**
 * What the level run does not reach: playing with the keyboard only and with
 * calm motion, the rooms and the shelf, and the grown-ups' corner with its
 * backup, reset and restore.
 */
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import {
  answerGate, expectGate, openDevice, SCREENS, shot, storedSave, testInTurn, useGame, withSave,
} from './helpers.mjs';

const game = useGame();

/** Press Tab until the focus is on what `selector` names. */
async function tabTo(page, selector) {
  for (let presses = 0; presses < 40; presses++) {
    if (await page.evaluate((wanted) => document.activeElement?.matches(wanted), selector)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail(`Tab never reaches ${selector}`);
}

/** Walk the marker over the mat with the arrow keys until it is on `toy`. */
async function markToy(page, toy) {
  const ways = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
  let chance = 1;
  for (let presses = 0; presses < 200; presses++) {
    if (await page.evaluate(() => window.__pip.marked()) === toy) return;
    chance = (chance * 75) % 65537;
    await page.keyboard.press(ways[chance % ways.length]);
  }
  assert.fail(`the arrow keys never reach toy ${toy}`);
}

async function solveWithKeys(page, level) {
  const session = createSession(level);
  const hand = [...(level.hand ?? [])];
  while (!session.solved) {
    const toy = hand.length ? hand.shift() : session.hint();
    await markToy(page, toy);
    await page.keyboard.press('Enter');
    session.tap(toy);
    await page.waitForFunction(() => !window.__pip.busy());
  }
  await page.waitForSelector('.play-card');
}

testInTurn('keyboard only, with calm motion: play, the next level, rooms, shelf and settings', { timeout: 300_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait, { reducedMotion: 'reduce' });
  assert.ok(await page.evaluate(() => document.documentElement.classList.contains('calm')));
  // Play has the focus on the start screen.
  await page.keyboard.press('Enter');
  await page.waitForSelector('.play');
  await solveWithKeys(page, LEVELS[0]);
  // Next has the focus on the card.
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.play-top h1').textContent.endsWith('2'));
  await solveWithKeys(page, LEVELS[1]);
  await tabTo(page, '.play [data-key="home"]');
  await page.keyboard.press('Enter');

  await tabTo(page, '[data-key="rooms"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.home--rooms');
  await shot(page, 'keys-rooms');
  await tabTo(page, '.home-level.is-open');
  await tabTo(page, '[data-key="back"]');
  await page.keyboard.press('Enter');

  await tabTo(page, '[data-key="shelf"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.home--shelf');
  await tabTo(page, '.home-canvas');
  await page.keyboard.press('Enter');
  await shot(page, 'keys-shelf');
  await tabTo(page, '[data-key="back"]');
  await page.keyboard.press('Enter');

  await tabTo(page, '.home [data-key="settings"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.modal');
  await tabTo(page, '[data-key="volume"]');
  await page.keyboard.press('Enter');
  await tabTo(page, '[data-key="vol-music"]');
  await page.keyboard.press('ArrowLeft');
  assert.equal((await storedSave(page)).mix.music, 0.9);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.modal', { state: 'detached' });
  assert.deepEqual((await storedSave(page)).solved, [1, 2]);
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('a grown-up saves the progress, starts again and puts it back', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  await withSave(page, { solved: [1, 2, 3], soundChosen: true, muted: true });
  await expectGate(page);
  await page.click('.home [data-key="settings"]');
  await page.click('.modal [data-key="grownups"]');
  await answerGate(page);
  await shot(page, 'grownups');

  await page.click('[data-key="tab-saves"]');
  await page.click('[data-key="backup"]');
  const backup = await page.inputValue('.settings-field');
  await page.click('[data-key="back"]');

  await page.click('[data-key="reset"]');
  await answerGate(page);
  await page.click('[data-key="reset-yes"]');
  assert.deepEqual((await storedSave(page)).solved, []);

  await page.click('[data-key="restore"]');
  await page.fill('.settings-field', backup);
  await page.click('[data-key="restore-now"]');
  assert.deepEqual((await storedSave(page)).solved, [1, 2, 3]);
  await page.click('.modal-close');
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  assert.deepEqual((await storedSave(page)).solved, [1, 2, 3]);
  assert.deepEqual(problems, []);
  await context.close();
});
