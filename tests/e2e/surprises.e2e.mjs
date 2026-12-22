/** A finger on the things of a tidied room (docs/fun-plan.md, F5b), in a real browser. */
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { openDevice, SCREENS, shot, tapToy, testInTurn, useGame, withSave } from './helpers.mjs';

const game = useGame();

testInTurn('the three things of a tidied room move when a finger touches them', { timeout: 180_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  // The page's clock is the test's own, so that a move can be held halfway: a
  // slow runner takes longer for one picture than a whole move lasts.
  await page.clock.install();
  await withSave(page, { solved: [1, 2, 3, 4, 5, 6, 7], soundChosen: true });
  await page.click('.home [data-key="play"]');
  await page.waitForSelector('.play');
  const session = createSession(LEVELS[7]);
  while (!session.solved) await tapToy(page, session, session.hint());
  await page.waitForSelector('.play-end [data-key="enough"]');
  // The toy hops to its bed and falls asleep, and the confetti is down.
  await page.waitForTimeout(3000);
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 1000);
  for (let i = 0; i < 3; i++) {
    const at = await page.evaluate((n) => {
      const { x, y } = window.__pip.screenOf(`surprise${n}`);
      return { x, y, under: document.elementFromPoint(x, y)?.id ?? '' };
    }, i);
    assert.equal(at.under, 'scene', `thing ${i} is covered or off the screen`);
    const clip = { x: Math.max(0, at.x - 30), y: at.y - 30, width: 50, height: 60 };
    const still = await page.screenshot({ clip });
    await page.touchscreen.tap(at.x, at.y);
    await page.clock.runFor(250);
    assert.ok(!still.equals(await page.screenshot({ clip })), `thing ${i} does not move`);
    await shot(page, `surprise-${i}`);
    await page.clock.runFor(1000); // it comes back before the next tap
  }
  assert.deepEqual(problems, []);
  await context.close();
});
