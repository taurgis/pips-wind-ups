/**
 * The smallest screens: the card after a level with all it can hold at once (the
 * toy for a clever moment, the two mats and the wish on Again), and what stands
 * at the edges of the screen.
 */
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { openDevice, pressPlay, shot, solve, testInTurn, useGame, withSave } from './helpers.mjs';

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
  // A short page has nothing below it.
  await page.click('.settings [data-key="volume"]');
  await page.waitForSelector('.settings--volume');
  await page.waitForSelector('.settings-card:not([data-more])');
  assert.deepEqual(problems, []);
  await context.close();
});
