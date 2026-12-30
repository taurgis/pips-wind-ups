/**
 * Every word on a button or a heading stays whole and inside it, on small phones and in every language:
 * the start screen, the rooms, the shelf, the settings, a level and the card after it. The measure is the
 * engine's (`pips-engine/testing/browser/words.mjs`).
 */
import assert from 'node:assert/strict';
import { SMALL_SCREENS, tightWords } from 'pips-engine/testing/browser/words.mjs';
import { createSession } from '../../src/core/session.js';
import { LOCALE_IDS } from '../../src/i18n/index.js';
import { LEVELS } from '../../src/levels/index.js';
import { onATablet, openDevice, pressPlay, solve, testInTurn, useGame, withSave } from './helpers.mjs';

const game = useGame();

testInTurn('a word that is too long for its button is found', { timeout: 120_000 }, async () => {
  const { context, page } = await openDevice(game.browser, game.url, { width: 320, height: 568 });
  await withSave(page, { solved: [1], soundChosen: true, muted: true, locale: 'de', localeChosen: true });
  await page.evaluate(() => { document.querySelector('.home [data-key="play"]').textContent = 'Aufziehspielzeugkistendeckel'; });
  assert.match((await tightWords(page)).join('\n'), /^play "Aufziehspielzeugkistendeckel": /);
  await context.close();
});

/** What stands on the screen now, looked at in every small size. */
async function look(page, screen, found) {
  for (const [width, height] of SMALL_SCREENS) {
    await page.setViewportSize({ width, height });
    found.push(...(await tightWords(page)).map((line) => `${screen} ${width}x${height} ${line}`));
  }
  await page.setViewportSize({ width: 375, height: 667 });
}

for (const locale of LOCALE_IDS) {
  testInTurn(`every word fits its button on small phones: ${locale}`, { timeout: 300_000 }, async () => {
    const { context, page, problems } = await openDevice(game.browser, game.url, { width: 375, height: 667 });
    // On its side the smallest phone is a low window of a tablet here, so that the game does not ask to turn.
    await onATablet(context);
    await withSave(page, { solved: [1, 2, 3, 4, 5, 6], soundChosen: true, muted: true, locale, localeChosen: true });
    const found = [];
    await look(page, 'start', found);
    for (const [key, screen] of [['rooms', '.home--rooms'], ['shelf', '.home--shelf'], ['settings', '.settings']]) {
      await page.reload();
      await page.waitForFunction(() => window.__pip);
      await page.click(`.home [data-key="${key}"]`);
      await page.waitForSelector(screen);
      await look(page, key, found);
    }
    await page.reload();
    await page.waitForFunction(() => window.__pip);
    await pressPlay(page);
    await page.waitForSelector('.play-top h1');
    await look(page, 'level', found);
    await solve(page, createSession(LEVELS[6]));
    await page.locator('.play-card').evaluate((card) => card.getAnimations().forEach((animation) => animation.finish()));
    await look(page, 'card', found);
    assert.deepEqual([...new Set(found)], [], locale);
    assert.deepEqual(problems, []);
    await context.close();
  });
}
