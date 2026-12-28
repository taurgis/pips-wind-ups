/**
 * What the level run does not reach: playing with the keyboard only and with
 * calm motion, the rooms and the shelf, and the grown-ups' corner with its
 * backup, reset and restore.
 */
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import {
  aMoment, answerGate, expectGate, openDevice, SCREENS, shot, storedSave, tapToy, testInTurn, useGame, withSave,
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
  // The stop where Pip is has the focus; the way back is through the house.
  assert.ok(await page.evaluate(() => document.activeElement?.matches('[data-key="room-1"]')));
  await page.keyboard.press('Enter');
  await tabTo(page, '.home-level.is-open');
  await shot(page, 'keys-room');
  await tabTo(page, '[data-key="back"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.home-house');
  await tabTo(page, '[data-key="back"]');
  await page.keyboard.press('Enter');

  await tabTo(page, '[data-key="shelf"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.home--shelf');
  // Two ordinary levels brought no toy: an empty cabinet, with the niche of the first room.
  assert.equal(await page.$('.home-place--toy'), null);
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

  await aMoment(page);
  await page.click('[data-key="restore"]');
  await page.fill('.settings-field', backup);
  await aMoment(page);
  await page.click('[data-key="restore-now"]');
  assert.deepEqual((await storedSave(page)).solved, [1, 2, 3]);
  await page.click('.modal-close');
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  assert.deepEqual((await storedSave(page)).solved, [1, 2, 3]);
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('a tidied room ends calmly and brings its toy to the shelf, and the toys of before stay', { timeout: 180_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  // A save of before: no list of kept toys, so every solved level keeps the toy it had.
  await withSave(page, { solved: [1, 2, 3, 4, 5, 6, 7], soundChosen: true, muted: true });
  await page.click('.home [data-key="play"]');
  await page.waitForSelector('.play');
  const session = createSession(LEVELS[7]);
  while (!session.solved) await tapToy(page, session, session.hint());
  await page.waitForSelector('.play-end [data-key="enough"]');
  // Evening, and the toy asleep on the mat.
  await page.waitForSelector('.play-dusk');
  await page.waitForTimeout(2600);
  await shot(page, 'room-card');
  assert.equal(await page.$('.play-end .btn--primary'), null);
  assert.deepEqual((await storedSave(page)).kept, [1, 2, 3, 4, 5, 6, 7]);
  await page.click('.play-card [data-key="enough"]');
  await page.waitForSelector('.home--evening');
  await shot(page, 'start-evening');

  await page.click('.home [data-key="shelf"]');
  await page.click('[data-key="toy-set:1"]');
  await page.waitForSelector('.home-line:not([hidden])');
  await shot(page, 'shelf-line');
  await page.click('[data-key="before"]');
  assert.equal(await page.locator('.home-place--toy').count(), 7);
  await shot(page, 'shelf-before');
  // The device's back button goes one step: to the shelf, then to the start screen.
  await page.goBack();
  await page.waitForSelector('[data-key="before"]');
  await page.goBack();
  await page.waitForSelector('.home--start');
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('the shelf shows its toys where a button does not stretch what is in it, as in Safari before 26', { timeout: 60_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  await withSave(page, { solved: [1, 2, 3, 4, 5, 6, 7, 8], feats: ['think'], kept: [1, 2], soundChosen: true, muted: true });
  // What Safari's own style says, below everything the game says.
  await page.evaluate(() => {
    const style = document.createElement('style');
    style.textContent = 'button { align-items: flex-start; }';
    document.head.prepend(style);
  });
  const stands = () => page.$$eval('.home-stand', (all) => all.map((stand) => stand.getBoundingClientRect()).map(({ width, height }) => ({ width, height })));
  await page.click('.home [data-key="shelf"]');
  // Two toys, the niche of the next room, and two on the button to those from before.
  assert.equal((await stands()).length, 5);
  for (const { width, height } of await stands()) assert.ok(width >= 32 && height >= 32, `a toy has ${width}x${height} pixels to stand in`);
  await page.click('[data-key="before"]');
  for (const { width, height } of await stands()) assert.ok(width >= 32 && height >= 32, `a toy from before has ${width}x${height} pixels to stand in`);
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('the rooms: a house that opens where Pip is, a room with its levels, and back step by step', { timeout: 90_000 }, async () => {
  for (const screen of Object.values(SCREENS)) {
    const { context, page, problems } = await openDevice(game.browser, game.url, screen);
    await withSave(page, { solved: Array.from({ length: 60 }, (_, i) => i + 1), soundChosen: true, muted: true });
    await page.click('.home [data-key="rooms"]');
    await page.waitForSelector('.home-pip');
    const seen = () => page.$eval('[data-key="room-8"]', (stop) => {
      const { top, bottom } = stop.getBoundingClientRect();
      const field = stop.closest('.home-field').getBoundingClientRect();
      return top >= field.top && bottom <= field.bottom;
    });
    assert.ok(await seen(), 'the stop where Pip is stands on the screen');
    // Bringing a stop into view scrolls the house, never the inside of a room.
    assert.deepEqual(await page.$$eval('.home-storey', (all) => all.filter((one) => one.scrollTop !== 0).length), 0);
    await shot(page, `rooms-${screen.width}`);
    await page.tap('[data-key="room-8"]');
    await page.waitForSelector('[data-key="level-61"]');
    await shot(page, `room-${screen.width}`);
    await page.goBack();
    await page.waitForSelector('.home-house');
    assert.ok(await seen(), 'and it does again after the room');
    await page.goBack();
    await page.waitForSelector('.home--start');
    assert.deepEqual(problems, []);
    await context.close();
  }
});
