/**
 * A phone on its side: the chest and Pip stand beside the mat, which gets the
 * whole height, and nothing lies over them or over a toy.
 */
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { listening, openDevice, pressPlay, shot, solve, tapToy, testInTurn, useGame, withSave } from './helpers.mjs';

const game = useGame();

const SMALL = { width: 568, height: 320 };
const PHONE = { width: 667, height: 375 };

/** Where the board draws Pip, the chest and the tiles, and what of the page lies over Pip. */
const places = (page) => page.evaluate(() => {
  const at = (what) => window.__pip.screenOf(what);
  const tile = at([1, 0]).x - at([0, 0]).x;
  const pip = at('pip');
  const body = { left: pip.x - tile / 2, right: pip.x + tile / 2, top: pip.y - tile * 0.6, bottom: pip.y + tile / 4 };
  const over = [...document.querySelectorAll('.play-bubble, .play-wish, .play-card, .play-top > *, .play-bottom .btn')]
    .filter((node) => !node.hidden && node.checkVisibility({ visibilityProperty: true }))
    .filter((node) => {
      const box = node.getBoundingClientRect();
      return box.width && box.left < body.right && box.right > body.left && box.top < body.bottom && box.bottom > body.top;
    })
    .map((node) => node.dataset.key ?? node.className);
  return { pip, chest: at('chest'), mat: at([0, 0]), tile, over, width: window.innerWidth };
});

/** Ready for a finger, with Pip's words where they stay. */
const opened = async (page) => {
  await page.waitForSelector('.play-bottom');
  await listening(page);
  await page.waitForFunction(() => !window.__pip.busy());
};

testInTurn('on a phone on its side Pip and the chest stand beside the mat, for either hand', { timeout: 300_000 }, async () => {
  for (const size of [SMALL, PHONE]) {
    for (const leftHanded of [false, true]) {
      const { context, page, problems } = await openDevice(game.browser, game.url, size);
      await withSave(page, { solved: [1, 2], soundChosen: true, muted: true, locale: 'de', localeChosen: true, leftHanded });
      await pressPlay(page);
      await page.waitForSelector('.play-bubble:not([hidden])');
      await opened(page);
      const { pip, chest, tile, over, width } = await places(page);
      const where = `${size.width}x${size.height}${leftHanded ? ' left-handed' : ''}`;
      await shot(page, `side-${where}`);
      assert.equal(pip.x > width / 2, !leftHanded, `${where}: Pip is on the side of the buttons`);
      assert.equal(chest.x < width / 2, !leftHanded, `${where}: the chest is across from him`);
      assert.ok(chest.x > tile * 0.9 && chest.x < width - tile * 0.9, `${where}: the chest is on the screen`);
      assert.deepEqual(over, [], `${where}: something lies over Pip`);
      // The mat has the height: a tile is larger than it could be with the two below it.
      assert.ok(tile > size.height / 8, `${where}: a tile is ${Math.round(tile)} px`);
      for (const toy of LEVELS[2].toys.keys()) {
        const under = await page.evaluate((i) => {
          const { x, y } = window.__pip.screenOf(i);
          return document.elementFromPoint(x, y)?.id;
        }, toy);
        assert.equal(under, 'scene', `${where}: toy ${toy} is covered`);
      }
      assert.deepEqual(problems, []);
      await context.close();
    }
  }
});

testInTurn('the card of a solved level leaves Pip in view beside the mat', { timeout: 300_000 }, async () => {
  for (const leftHanded of [false, true]) {
    const { context, page, problems } = await openDevice(game.browser, game.url, SMALL);
    await withSave(page, { solved: [1, 2, 3, 4, 5, 6], soundChosen: true, muted: true, locale: 'ru', localeChosen: true, leftHanded });
    await pressPlay(page);
    await opened(page);
    await solve(page, createSession(LEVELS[6]));
    await page.evaluate(() => document.querySelector('.play-card').getAnimations().forEach((animation) => animation.finish()));
    const { over } = await places(page);
    await shot(page, `side-card${leftHanded ? '-left' : ''}`);
    assert.deepEqual(over, [], 'something lies over Pip');
    assert.deepEqual(problems, []);
    await context.close();
  }
});

testInTurn('a phone turned in the middle of a level moves the chest and Pip, and the level goes on', { timeout: 300_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, PHONE);
  await withSave(page, { solved: [1, 2], soundChosen: true, muted: true });
  await pressPlay(page);
  await opened(page);
  const level = LEVELS[2];
  const session = createSession(level);
  await tapToy(page, session, session.hint());
  await tapToy(page, session, session.hint());

  await page.setViewportSize({ width: PHONE.height, height: PHONE.width });
  await page.waitForFunction(() => window.__pip.screenOf('chest').y > window.__pip.screenOf([0, 3]).y);
  await tapToy(page, session, session.hint());

  await page.setViewportSize(PHONE);
  await page.waitForFunction(() => window.__pip.screenOf('chest').x < window.__pip.screenOf([0, 0]).x);
  await solve(page, session);
  await shot(page, 'side-turned');
  assert.deepEqual(problems, []);
  await context.close();
});
