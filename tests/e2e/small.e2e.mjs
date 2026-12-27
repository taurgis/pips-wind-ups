/**
 * The smallest screens: the card after a level with all it can hold at once (the
 * toy for a clever moment, the two mats and the wish on Again), and what stands
 * at the edges of the screen.
 */
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { onATablet, openDevice, pressPlay, shot, solve, testInTurn, useGame, withSave } from './helpers.mjs';

const game = useGame();

/** The smallest iPhone, upright in Safari with its bars. */
const SMALLEST = { width: 320, height: 454 };
/** The languages with the longest words and lines on this card. */
const LONG = ['ru', 'pl', 'ja', 'de', 'nl'];

/** Where the card is, what it would scroll, and which button on it spills over. */
const measure = (page) => page.evaluate(() => {
  const card = document.querySelector('.play-card');
  card.getAnimations().forEach((animation) => animation.finish());
  const box = card.getBoundingClientRect();
  const spill = [...card.querySelectorAll('button')]
    .filter((button) => button.scrollWidth > button.clientWidth + 1).map((button) => button.dataset.key);
  return {
    top: Math.round(box.top),
    below: Math.round(box.bottom - window.innerHeight),
    hidden: card.scrollHeight - card.clientHeight,
    spill,
    mats: Boolean(card.querySelector('[data-key="other"]')),
    wish: Boolean(card.querySelector('.play-again--wish')),
    toy: Boolean(card.querySelector('.play-toy')),
  };
});

testInTurn('the fullest card fits the smallest phone in every long language', { timeout: 300_000 }, async () => {
  const level = LEVELS[6];
  for (const locale of LONG) {
    const { context, page, problems } = await openDevice(game.browser, game.url, SMALLEST);
    await withSave(page, {
      solved: [1, 2, 3, 4, 5, 6], soundChosen: true, muted: true, locale, localeChosen: true,
    });
    await pressPlay(page);
    await page.waitForSelector('.play-top h1');
    await solve(page, createSession(level));
    const card = await measure(page);
    await shot(page, `card-${locale}`);
    assert.ok(card.mats && card.wish && card.toy, `${locale}: the card is not at its fullest: ${JSON.stringify(card)}`);
    assert.ok(card.below <= -8, `${locale}: the card ends ${card.below + 8} px too low`);
    assert.equal(card.hidden, 0, `${locale}: part of the card is out of sight`);
    assert.deepEqual(card.spill, [], `${locale}: words stick out of their button`);
    assert.deepEqual(problems, []);
    await context.close();
  }
});

testInTurn('on a small phone on its side no word of a bottom button touches its edge', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, { width: 568, height: 320 });
  await withSave(page, { solved: [1], soundChosen: true, muted: true, locale: 'fr', localeChosen: true });
  await pressPlay(page);
  await page.waitForSelector('.play-bottom');
  const margins = await page.evaluate(() => [...document.querySelectorAll('.play-bottom .btn')].map((button) => {
    const words = document.createRange();
    words.selectNodeContents(button.querySelector('span'));
    return (button.clientWidth - words.getBoundingClientRect().width) / 2;
  }));
  assert.ok(margins.every((margin) => margin >= 3), `room beside the words: ${margins.map(Math.round)}`);
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('the settings say when they go on below the screen, and stop at their end', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SMALLEST);
  await page.click('.home [data-key="settings"]');
  await page.waitForSelector('.settings-card[data-more]');
  await page.evaluate(() => { document.querySelector('.settings-card').scrollTop = 1000; });
  await page.waitForSelector('.settings-card:not([data-more])');
  // On a screen with room for all of it there is nothing to say, also after turning.
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.evaluate(() => { document.querySelector('.settings-card').scrollTop = 0; });
  await page.waitForSelector('.settings-card:not([data-more])');
  await page.setViewportSize(SMALLEST);
  await page.waitForSelector('.settings-card[data-more]');
  assert.deepEqual(problems, []);
  await context.close();
});

/** Which button a tap 2 px from the edge of the screen reaches, straight out from `selector`. */
const atEdge = (page, selector, edge) => page.evaluate(([wanted, side]) => {
  const box = document.querySelector(wanted).getBoundingClientRect();
  const x = { left: 2, right: window.innerWidth - 2 }[side] ?? box.left + box.width / 2;
  const y = { top: 2, bottom: window.innerHeight - 2 }[side] ?? box.top + box.height / 2;
  return Boolean(document.elementFromPoint(x, y)?.closest(wanted));
}, [selector, edge]);

async function reaches(page, list) {
  for (const [selector, edge] of list) {
    assert.ok(await atEdge(page, selector, edge), `${selector} reaches the ${edge} of the screen`);
  }
}

testInTurn('no dead strip between a button and the edge of the screen', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, { width: 375, height: 667 });
  // At the end the window is low and wide, where a phone would ask to be turned.
  await onATablet(context);
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await withSave(page, { solved: [1, 2, 3, 4, 5, 6, 7, 8], soundChosen: true, muted: true });
  await reaches(page, [
    ['.home [data-key="language"]', 'top'], ['.home [data-key="language"]', 'left'], ['.home [data-key="sound"]', 'top'],
    ['.home [data-key="settings"]', 'top'], ['.home [data-key="settings"]', 'right'],
    ['.home [data-key="rooms"]', 'bottom'], ['.home [data-key="shelf"]', 'bottom'],
  ]);
  await page.click('.home [data-key="rooms"]');
  await reaches(page, [['.home [data-key="back"]', 'top']]);
  await page.click('.home [data-key="mats"]');
  await reaches(page, [['.make-back', 'top']]);
  await page.click('[data-key="place-0"]');
  // The tray finds its place once the mat is on the board.
  await page.waitForTimeout(800);
  await reaches(page, [['.make-top .btn', 'top'], ['.make-say', 'bottom'], ['.make-play', 'bottom']]);
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await pressPlay(page);
  await page.waitForSelector('.play-bottom');
  await reaches(page, [
    ['.play [data-key="home"]', 'top'], ['.play [data-key="home"]', 'left'],
    ['.play [data-key="undo"]', 'bottom'], ['.play [data-key="undo"]', 'left'],
    ['.play [data-key="restart"]', 'bottom'], ['.play [data-key="restart"]', 'right'],
  ]);
  // On its side the two stand above each other.
  await page.setViewportSize({ width: 667, height: 375 });
  await reaches(page, [['.play [data-key="undo"]', 'right'], ['.play [data-key="restart"]', 'right'], ['.play [data-key="restart"]', 'bottom']]);
  assert.deepEqual(problems, []);
  await context.close();
});

/** The buttons and labels that the bubble or the strip of a wish lies over. */
const under = (page) => page.evaluate(() => {
  const fixed = [...document.querySelectorAll('.play-top > *, .play-bottom .btn')];
  return ['.play-bubble', '.play-wish'].flatMap((selector) => {
    const node = document.querySelector(selector);
    if (!node || node.hidden || getComputedStyle(node).visibility === 'hidden') return [];
    const box = node.getBoundingClientRect();
    return fixed.filter((other) => {
      const o = other.getBoundingClientRect();
      return box.left < o.right - 1 && box.right > o.left + 1 && box.top < o.bottom - 1 && box.bottom > o.top + 1;
    }).map((other) => `${selector} over ${other.dataset.key ?? other.className}`);
  });
});

testInTurn('on a small phone on its side Pip’s bubble lies under no button, for either hand', { timeout: 300_000 }, async () => {
  for (const viewport of [{ width: 568, height: 320 }, { width: 667, height: 375 }]) {
    const { context, page, problems } = await openDevice(game.browser, game.url, viewport);
    for (const leftHanded of [false, true]) {
      for (const locale of LONG) {
        await withSave(page, { solved: [], soundChosen: true, muted: true, locale, localeChosen: true, leftHanded });
        await pressPlay(page);
        await page.waitForSelector('.play-bubble:not([hidden])');
        assert.deepEqual(await under(page), [], `${viewport.width}, ${locale}, left-handed ${leftHanded}`);
      }
    }
    // Level 3 has a wish: its strip stands under the bubble, where there is room.
    await withSave(page, { solved: [1, 2], soundChosen: true, muted: true, locale: 'fr', localeChosen: true, leftHanded: false });
    await pressPlay(page);
    await page.waitForSelector('.play-top h1');
    await solve(page, createSession(LEVELS[2]));
    await page.click('.play-again--wish');
    await page.waitForSelector('.play-bubble:not([hidden])');
    await page.waitForTimeout(600);
    assert.deepEqual(await under(page), [], `${viewport.width}, a wish`);
    assert.deepEqual(problems, []);
    await context.close();
  }
});
