/**
 * A mat of one's own in the built game (docs/fun-plan.md, F6b): made, played,
 * changed, kept over a reload and emptied, by touch and by keyboard. It also
 * checks that everything fits on the smallest screens, in German and Arabic,
 * and that the fullest mat stays within the drawing budget.
 */
import assert from 'node:assert/strict';
import { aMoment, listening, openDevice, SCREENS, shot, storedSave, testInTurn, useGame, withSave } from './helpers.mjs';

const game = useGame();
const BEYOND_EIGHT = { solved: [1, 2, 3, 4, 5, 6, 7, 8], soundChosen: true, muted: true };
/** Draw calls and triangles per frame, by quality (docs/architecture.md section 4). */
const BUDGET = { high: [80, 200_000], balanced: [60, 100_000], saver: [40, 40_000] };

async function openList(page) {
  await page.click('.home [data-key="rooms"]');
  await page.click('[data-key="mats"]');
  await page.waitForSelector('.make-list');
}

/** Tap the middle of a tile, as a finger on the board does. */
async function tapTile(page, col, row) {
  const box = await page.locator(`[data-key="tile-${col}-${row}"]`).boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  // A second tap this soon on the same spot would be the same tap.
  await page.waitForTimeout(300);
}

const says = (page, words) => page.waitForFunction(
  (text) => document.querySelector('.make-say')?.textContent === text,
  words,
  { timeout: 10_000 },
);

const mats = async (page) => (await storedSave(page)).mats;

/** A sleeper at (1,2), and a robot at (0,1) that drives past it and wakes it. */
async function makeByTouch(page) {
  await tapTile(page, 1, 2);
  await page.click('[data-key="tool-cap"]');
  await tapTile(page, 1, 2);
  await says(page, 'Iedereen slaapt. Eén muts af?');
  await page.click('[data-key="tool-robot"]');
  await tapTile(page, 0, 1);
  await says(page, 'Dit kan!');
}

testInTurn('a mat is made, played, changed, kept and emptied by touch', { timeout: 180_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  await withSave(page, BEYOND_EIGHT);
  await openList(page);
  await page.click('[data-key="place-0"]');
  await makeByTouch(page);
  assert.equal((await mats(page))[0].toys.length, 2);
  await shot(page, 'make-editor');

  await page.click('[data-key="make-play"]');
  await page.waitForSelector('.play');
  await listening(page);
  const at = await page.evaluate(() => window.__pip.screenOf([0, 1]));
  await page.touchscreen.tap(at.x, at.y);
  await page.click('.play-card [data-key="change"]', { timeout: 30_000 });
  await page.waitForSelector('.make');
  assert.deepEqual((await storedSave(page)).solved, BEYOND_EIGHT.solved, 'no level counts');

  await page.click('[data-key="tool-bin"]');
  await tapTile(page, 0, 1);
  assert.equal((await mats(page))[0].toys.length, 1);

  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await openList(page);
  await page.click('[data-key="clear-0"]');
  assert.equal((await mats(page))[0], null);
  await aMoment(page);
  await page.click('[data-key="takeback-0"]');
  assert.equal((await mats(page))[0].toys.length, 1);
  await aMoment(page);
  await page.click('[data-key="clear-0"]');
  assert.equal((await mats(page))[0], null);
  await page.click('[data-key="back"]');
  await page.waitForSelector('.home--rooms');
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('a mat is made, played and emptied by keyboard', { timeout: 180_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.landscape);
  await withSave(page, BEYOND_EIGHT);
  await openList(page);
  const press = async (key, ...keys) => {
    await page.focus(`[data-key="${key}"]`);
    for (const one of keys) await page.keyboard.press(one);
  };
  await press('place-2', 'Enter');
  await page.waitForSelector('[data-key="tile-0-0"]', { state: 'attached' });
  // One tile to the right with the arrows, and put a robot there.
  await press('tile-0-0', 'ArrowRight', 'Enter');
  assert.deepEqual((await mats(page))[2].toys.map((toy) => toy.at), [[1, 0]]);
  await press('make-play', 'Enter');
  await page.waitForSelector('.play');
  // The first key marks a toy that can go, the second taps it.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.play-card', { timeout: 30_000 });
  await press('change', 'Enter');
  await page.waitForSelector('.make');
  await press('back', 'Enter');
  await press('clear-2', 'Enter');
  assert.equal((await mats(page))[2], null);
  assert.deepEqual(problems, []);
  await context.close();
});

/** Every button and line is inside the screen, and its words inside it. */
const overflow = (page) => page.evaluate(() => [...document.querySelectorAll('.make button:not(.make-tile), .make h1, .make-list button, .make-list h1')]
  .filter((node) => node.offsetParent && !node.hidden)
  .filter((node) => {
    const box = node.getBoundingClientRect();
    return box.left < -1 || box.right > window.innerWidth + 1 || box.top < -1 || box.bottom > window.innerHeight + 1
      || node.scrollWidth > node.clientWidth + 1;
  })
  .map((node) => `${node.className}: ${node.textContent}`));

const SMALL = [
  { width: 320, height: 568 },
  { width: 667, height: 375 },
];

testInTurn('the screens fit on small screens, in German and Arabic', { timeout: 180_000 }, async () => {
  for (const locale of ['de-DE', 'ar-EG']) {
    for (const viewport of SMALL) {
      const where = `${locale} ${viewport.width}x${viewport.height}`;
      const { context, page, problems } = await openDevice(game.browser, game.url, viewport, { locale });
      await withSave(page, BEYOND_EIGHT);
      await openList(page);
      assert.deepEqual(await overflow(page), [], `the list, ${where}`);
      await page.click('[data-key="place-0"]');
      await page.waitForSelector('.make');
      // The longest line: nothing on the mat yet.
      await page.waitForFunction(() => document.querySelector('.make-say')?.textContent);
      assert.deepEqual(await overflow(page), [], `the empty mat, ${where}`);
      await tapTile(page, 1, 2);
      await shot(page, `make-${locale}-${viewport.width}`);
      assert.deepEqual(await overflow(page), [], `a mat, ${where}`);
      assert.deepEqual(problems, []);
      await context.close();
    }
  }
});

/** Ten toys on the large mat, three of them asleep, of every kind. */
const FULL = {
  cols: 5,
  rows: 6,
  toys: [
    ...[0, 2, 4].map((col) => ({ kind: 'robot', at: [col, 0], dir: 'U' })),
    ...[0, 2, 4].map((col) => ({ kind: 'mouse', at: [col, 1], dir: 'R', sleep: 1 })),
    ...[0, 2].map((col) => ({ kind: 'train', at: [col, 3], dir: 'R' })),
    { kind: 'robot', at: [4, 4], dir: 'D' },
    { kind: 'train', at: [0, 5], dir: 'R' },
  ],
};

testInTurn('the fullest mat stays within the drawing budget', { timeout: 180_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  await withSave(page, { ...BEYOND_EIGHT, mats: [FULL] });
  await openList(page);
  await page.click('[data-key="place-0"]');
  await page.waitForSelector('.make');
  for (const [quality, [calls, triangles]] of Object.entries(BUDGET)) {
    await page.evaluate((preset) => window.__pip.setQuality(preset), quality);
    await page.waitForTimeout(1500);
    const drawn = await page.evaluate(() => window.__pip.drawn());
    assert.equal(drawn.quality, quality);
    assert.ok(drawn.calls > 0 && drawn.calls <= calls, `${quality}: ${drawn.calls} draw calls`);
    assert.ok(drawn.triangles <= triangles, `${quality}: ${drawn.triangles} triangles`);
  }
  assert.deepEqual(problems, []);
  await context.close();
});
