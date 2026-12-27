/**
 * The buttons over the mat in the built game: they are named, a finger goes
 * through them, and Tab and Enter alone solve the first level of every lesson.
 */
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { openDevice, shot, testInTurn, useGame, withSave, SCREENS } from './helpers.mjs';

const game = useGame();

/** The first level of every lesson: what it teaches is new there. */
const LESSONS = [...new Map(LEVELS.filter((level) => level.teach).reverse().map((level) => [level.teach, level])).values()]
  .sort((a, b) => a.id - b.id);

const SLOW = { timeout: 90_000 };

/** On a fresh device into this level, as somebody who has solved all before it. */
async function into(level) {
  // The smallest picture to draw: what the keys can do does not depend on the size.
  const device = await openDevice(game.browser, game.url, SCREENS.portrait);
  const solved = LEVELS.filter((each) => each.id < level.id).map((each) => each.id);
  await withSave(device.page, { solved, muted: true, soundChosen: true, calm: true });
  await device.page.locator('.home [data-key="play"]').press('Enter');
  await device.page.waitForSelector('.board-button', SLOW);
  return device;
}

/** The mat is at rest and listens, and the buttons have looked at it since. */
async function rest(page) {
  const still = () => page.waitForFunction(() => !window.__pip.busy() && !window.__pip.fresh(), null, SLOW);
  await still();
  // They look every 0.1 s of the game's time, in which a slow frame counts for 0.1 s at most.
  await page.evaluate(() => new Promise((done) => {
    let frames = 0;
    const from = performance.now();
    const tick = () => (++frames >= 8 && performance.now() - from > 500 ? done(null) : requestAnimationFrame(tick));
    requestAnimationFrame(tick);
  }));
  await still();
}

/** Tab to the button over this toy. */
async function focusToy(page, toy) {
  await rest(page);
  for (let tabs = 0; tabs < 60; tabs++) {
    const there = await page.evaluate((i) => {
      const node = document.activeElement;
      if (!node?.classList.contains('board-button')) return false;
      const box = node.getBoundingClientRect();
      const at = window.__pip.screenOf(i);
      return Math.hypot(box.x + box.width / 2 - at.x, box.y + box.height / 2 - at.y) < 6;
    }, toy);
    if (there) return;
    await page.keyboard.press('Tab');
  }
  assert.fail(`Tab does not reach toy ${toy}`);
}

const said = (page) => page.locator('.board-status').textContent();

testInTurn('the buttons are named, a finger goes through them, and a tap is said', { timeout: 600_000 }, async () => {
  const level = LEVELS[1];
  const { context, page, problems } = await into(level);
  const first = page.locator('.board-button').first();
  assert.equal(await page.locator('.board-buttons').getAttribute('aria-label'), 'Speelmat');
  assert.match(await first.getAttribute('aria-label'), /^Rij \d, kolom \d: /);
  const box = await first.boundingBox();
  assert.ok(box.width >= 24 && box.height >= 24);
  const under = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  assert.equal(under, 'scene', 'a finger lands on the mat');

  const session = createSession(level);
  const stuck = level.toys.map((_, i) => i).find((i) => !session.canGo().includes(i) && !level.toys[i].sleep);
  for (const [toy, words] of [[stuck, /^Botst: .+ tegen /], [session.hint(), /^Weg: /]]) {
    await focusToy(page, toy);
    await shot(page, `board-button-${toy}`);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.board-status').textContent !== '', null, SLOW);
    assert.match(await said(page), words);
  }
  assert.deepEqual(problems, []);
  await context.close();
});

for (const level of LESSONS) {
  testInTurn(`level ${level.id} is solved with Tab and Enter alone`, { timeout: 600_000 }, async () => {
    const { context, page, problems } = await into(level);
    const session = createSession(level);
    const hand = [...(level.hand ?? [])];
    while (!session.solved) {
      const toy = hand.length ? hand.shift() : session.hint();
      await focusToy(page, toy);
      await page.keyboard.press('Enter');
      session.tap(toy);
    }
    await page.waitForSelector('.play-card', SLOW);
    // No button stays over an emptied mat.
    await page.waitForSelector('.board-button', { state: 'detached' });
    assert.deepEqual(problems, []);
    await context.close();
  });
}
