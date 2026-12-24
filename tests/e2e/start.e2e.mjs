/**
 * The start screen has a room behind Pip, built round numbers that say where the
 * name and the large buttons are (render/shelf/roomView.js). The page places
 * those, so the browser says whether the numbers still hold. That the wall there
 * is pale enough for the name is tests/render/shelf/start-name.test.js.
 */
import assert from 'node:assert/strict';
import { LIES } from '../../src/render/shelf/roomView.js';
import { startLayout } from '../../src/render/shelf/startLayout.js';
import { openDevice, testInTurn, useGame } from './helpers.mjs';

const game = useGame();

/** Phones and tablets, upright and on their side. */
const SIZES = [[320, 568], [375, 667], [667, 375], [844, 390], [768, 1024], [1024, 768], [1366, 768]];

testInTurn('the name and the buttons lie where the rooms leave room for them, on every screen', { timeout: 180_000 }, async () => {
  for (const [width, height] of SIZES) {
    const { context, page, problems } = await openDevice(game.browser, game.url, { width, height });
    await page.waitForSelector('.home--start .wordmark');
    const on = await page.evaluate(() => {
      const stage = /** @type {HTMLElement} */ (document.querySelector('.home-stage'));
      const name = document.querySelector('.home h1 .wordmark').getBoundingClientRect();
      const play = document.querySelector('.home-play').getBoundingClientRect();
      return {
        stage: [stage.offsetLeft, stage.offsetTop, stage.offsetWidth, stage.offsetHeight],
        name: [name.left, name.top, name.right, name.bottom],
        play: [play.left, play.top],
      };
    });
    const [x, y, wide, high] = on.stage;
    const layout = startLayout(wide, high);
    // In Pip's units from his feet, as the rooms count.
    const across = (px) => (px - x - layout.middle) / layout.unit;
    const down = (px) => (px - y - layout.feet) / layout.unit;
    const lie = LIES[layout.tall ? 'tall' : 'wide'];
    const name = [across(on.name[0]), down(on.name[1]), across(on.name[2]), down(on.name[3])];
    const [left, top, right, bottom] = lie.name;
    const where = `${width}x${height}: the name at ${name.map((n) => n.toFixed(2))}`;
    assert.ok(name[0] >= left - 0.02 && name[1] >= top - 0.02 && name[2] <= right + 0.02 && name[3] <= bottom + 0.02, where);
    const play = [across(on.play[0]), down(on.play[1])];
    assert.ok(play[0] >= lie.buttons[0] && play[1] >= lie.buttons[1] - 0.02, `${width}x${height}: Play at ${play.map((n) => n.toFixed(2))}`);
    assert.deepEqual(problems, []);
    await context.close();
  }
});
