/**
 * The game in a real browser, on the production build: `npm run e2e` (it needs
 * `npx playwright install chromium` once). Upright the first room and then the
 * Show, Peak and Treat of each set, or every level with PIP_ALL=true; on its side
 * the first room, then what each later room adds, the new toys and the fullest
 * mats. CI cuts this into parts (`parts.mjs`): a run that does not start at
 * level 1 starts from the save that the levels before it would have left.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import {
  answerGate, arrived, expectGate, levelTitle, listening, openDevice, PART, pressPlay, SCREENS, shot, solve, storedSave, tapToy, testInTurn,
  useGame, withSave,
} from './helpers.mjs';
import { chosen, cut, inOneGo } from './parts.mjs';

const game = useGame();

/** Make the first tap that leads to a dead end, and take it back with the button. */
async function deadEnd(page, session, name) {
  const wrong = session.canGo().find((toy) => {
    const trial = createSession(session.level);
    trial.tap(toy);
    return trial.stuck;
  });
  assert.notEqual(wrong, undefined, 'level 7 has a first tap that leads to a dead end');
  await tapToy(page, session, wrong);
  await page.waitForSelector('[data-key="undo"].is-glowing');
  await shot(page, `${name}-dead-end`);
  // The button pulses, so it is never "stable" to Playwright.
  await page.click('[data-key="undo"].is-glowing', { force: true });
  session.undo();
  assert.equal(session.stuck, false);
  await page.waitForSelector('[data-key="undo"].is-glowing', { state: 'detached' });
}

const PLANS = { portrait: process.env.PIP_ALL === 'true' ? LEVELS : chosen(LEVELS), landscape: LEVELS.slice(0, 10) };
/** The first level of rooms 3, 4 and 5 and two of the fullest mats; on page 2 the first
 *  frog, alarm clock and shaped mat, and the Z of thirteen toys; further on the first
 *  music box and jack-in-the-box, the big top, a mat of fourteen and the last level. */
const SIDEWAYS_ALSO = [17, 25, 33, 39, 40, 41, 56, 57, 73, 89, 113, 118, 134, 200];

const ids = (levels) => levels.map((level) => level.id);
const openLevel = (page, id) => page.waitForFunction(
  (number) => new RegExp(`\\b${number}$`).test(document.querySelector('.play-top h1')?.textContent),
  id,
);

/** One run of levels, from the save before it to the way into the level after it. */
function playRun(name, levels) {
  const start = levels[0].id - 1;
  const end = levels.at(-1).id;

  test(`levels ${levels[0].id} to ${end} in one go, ${name}`, { timeout: 120_000 + levels.length * 40_000 }, async () => {
    const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS[name]);

    if (start === 0) {
      // Sound is asked about once. Upright the answer is yes; on its side Play is tapped at once.
      await page.waitForSelector('.home-sound.is-asking');
      await shot(page, `${name}-start`);
      // The button wiggles only its drawing, so a plain tap reaches it.
      if (name === 'portrait') await page.click('.home [data-key="sound"]');
    } else {
      await withSave(page, { solved: ids(LEVELS.slice(0, start)), soundChosen: true, muted: name !== 'portrait' });
    }
    await pressPlay(page);

    for (const level of levels) {
      await page.waitForSelector('.play-top h1');
      assert.match(await levelTitle(page), new RegExp(`\\b${level.id}$`));
      await shot(page, `${name}-level-${level.id}`);
      const session = createSession(level);
      if (level.id === 7) await deadEnd(page, session, name);
      await solve(page, session);
      await shot(page, `${name}-level-${level.id}-solved`);

      if (level.id === 7) {
        // The progress survives a reload, and Play goes on where the child was.
        await page.reload();
        await page.waitForFunction(() => window.__pip);
        assert.equal(await page.$('.home-sound.is-asking'), null, 'sound is not asked twice');
        await pressPlay(page);
      } else if (level.id < LEVELS.length) {
        await page.click('[data-key="next"]');
        await arrived(page);
      }
    }
    // Where a run ends, the way into the level after it is still walked here.
    if (end < LEVELS.length) await openLevel(page, end + 1);

    const save = await storedSave(page);
    assert.deepEqual(save.solved, ids(LEVELS.slice(0, end)));
    assert.equal(save.muted, name !== 'portrait');

    if (end === LEVELS.length) {
      // The last card leads to the full shelf; with nothing left, Play lets the child pick.
      await page.click('.play-card [data-key="shelf"]');
      await page.waitForSelector('.home--shelf');
      await page.waitForTimeout(500);
      await shot(page, `${name}-full-shelf`);
      await page.goBack();
      await pressPlay(page);
      await page.waitForSelector('.home--rooms');
    } else {
      await page.click('.play [data-key="home"]');
      await page.waitForSelector('.home--start');
    }
    assert.deepEqual(problems, []);
    await context.close();
  });
}

for (const [name, plan] of Object.entries(PLANS)) {
  inOneGo(cut(plan, PART.total)[PART.index - 1]).forEach((levels) => playRun(name, levels));
}

for (const id of SIDEWAYS_ALSO.filter((id) => id <= LEVELS.length)) {
  testInTurn(`on its side: level ${id}, for what its room adds or its full mat`, { timeout: 180_000 }, async () => {
    // A device per level: a game that was played would write its own save back on reload.
    const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.landscape);
    await withSave(page, { solved: ids(LEVELS.slice(0, id - 1)), soundChosen: true, muted: true });
    await pressPlay(page);
    assert.match(await levelTitle(page), new RegExp(`\\b${id}$`));
    await shot(page, `sideways-level-${id}`);
    await solve(page, createSession(LEVELS[id - 1]));
    assert.deepEqual(problems, []);
    await context.close();
  });
}

testInTurn('works with the network off after one visit', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForTimeout(1000);
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await pressPlay(page);
  await solve(page, createSession(LEVELS[0]));
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('the device back button leaves a level or the settings, and still works after the home button', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  const leaveWithBack = async () => {
    await page.waitForSelector('.play');
    await page.goBack();
    await page.waitForSelector('.play', { state: 'detached' });
    await page.waitForSelector('.home');
  };
  await pressPlay(page);
  await leaveWithBack();
  await pressPlay(page);
  await page.click('.play [data-key="home"]');
  await pressPlay(page);
  await leaveWithBack();
  await page.click('.home [data-key="settings"]');
  await page.waitForSelector('.modal');
  await page.goBack();
  await page.waitForSelector('.modal', { state: 'detached' });
  assert.equal(new URL(page.url()).origin, new URL(game.url).origin, 'still in the game');
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('a used-up day says Pip is tired after the level, and keeps Play closed', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  await page.evaluate(() => {
    const day = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    window.localStorage.setItem('pip-wind-ups.v1', JSON.stringify({
      solved: [],
      parental: { limitMin: 15, breakEvery: 0 },
      playToday: { day: `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`, seconds: 898 },
    }));
  });
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await pressPlay(page);
  await page.waitForTimeout(3000);
  // The limit passed while the level was open: it is not interrupted.
  await solve(page, createSession(LEVELS[0]));
  await page.waitForSelector('.play-rest--limit');
  await shot(page, 'tired-card');
  assert.equal(await page.$('.play-card [data-key="next"]'), null);

  // A grown-up gives more time on the card itself, behind the sum, and Next is back.
  await expectGate(page);
  await page.click('.play-card [data-key="more-time"]');
  await answerGate(page);
  await page.waitForSelector('.play-card [data-key="next"]');
  await shot(page, 'tired-card-more');
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('a used-up day keeps Play closed until a grown-up gives more time', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  await page.evaluate(() => {
    const day = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    window.localStorage.setItem('pip-wind-ups.v1', JSON.stringify({
      solved: [],
      parental: { limitMin: 15, breakEvery: 0 },
      playToday: { day: `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`, seconds: 900 },
    }));
  });
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await pressPlay(page);
  await page.waitForSelector('.modal .prompt');
  await shot(page, 'tired-start');
  assert.equal(await page.$('.play'), null);

  await expectGate(page);
  await page.click('.prompt [data-key="more-time"]');
  await answerGate(page);
  await shot(page, 'tired-start-more');
  await page.click('.prompt [data-key="rest-play"]');
  await page.waitForSelector('.play');
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('quick taps all count, and neither Start over nor Home loses the level', { timeout: 180_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  await withSave(page, { solved: [], soundChosen: true, muted: true });
  await pressPlay(page);
  await page.waitForSelector('.play-top h1');
  const inChest = (count) => page.waitForFunction(
    (text) => document.querySelector('.play-count')?.textContent === text,
    count,
    { timeout: 30_000 },
  );

  // Three toys that can go, tapped faster than one can drive.
  await listening(page);
  const toys = createSession(LEVELS[0]).canGo();
  const points = await page.evaluate((list) => list.map((i) => window.__pip.screenOf(i)), toys);
  assert.equal(points.length, 3);
  for (const point of points) {
    await page.touchscreen.tap(point.x, point.y);
    await page.waitForTimeout(120);
  }
  await inChest('3/4');

  await page.click('.play [data-key="restart"]');
  await inChest('0/4');
  await page.click('.play [data-key="undo"]');
  await inChest('3/4');

  await page.click('.play [data-key="home"]');
  await pressPlay(page);
  await inChest('3/4');
  await shot(page, 'kept-after-home');

  // And after the app was closed or reloaded: the same toys are still in the chest.
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await pressPlay(page);
  await inChest('3/4');
  await shot(page, 'kept-after-reload');
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('a finger looks before it taps: sliding away takes the tap back, a small slip does not', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  await withSave(page, { solved: [], soundChosen: true, muted: true });
  await pressPlay(page);
  await page.waitForSelector('.play-top h1');
  await listening(page);
  const [toy] = createSession(LEVELS[0]).canGo();
  const { x, y } = await page.evaluate((i) => window.__pip.screenOf(i), toy);
  // Playwright can tap, but not hold: the finger comes from the browser itself.
  const cdp = await context.newCDPSession(page);
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });

  await touch('touchStart', { x, y });
  await page.waitForTimeout(600);
  await shot(page, 'finger-down');
  assert.equal(await page.textContent('.play-count'), '0/4', 'nothing drives while the finger rests');
  await touch('touchMove', { x: 8, y: 300 });
  await touch('touchEnd');
  await page.waitForTimeout(600);
  assert.equal(await page.textContent('.play-count'), '0/4', 'the finger slid away');

  await touch('touchStart', { x, y });
  await touch('touchMove', { x: x + 20, y });
  await touch('touchEnd');
  await page.waitForFunction(() => document.querySelector('.play-count')?.textContent === '1/4', null, { timeout: 30_000 });
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('a tap on Pip helps a step at a time, and his button and bubble stay clear', { timeout: 180_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, { width: 1024, height: 768 });
  // Level 15 has no lesson, and something stands in its sleeper's way.
  await withSave(page, { solved: ids(LEVELS.slice(0, 14)), soundChosen: true, muted: true });
  await pressPlay(page);
  await openLevel(page, 15);
  const line = () => page.textContent('.play-bubble');
  for (const [step, text] of [[1, 'Wie kan hem wekken?'], [2, 'Wie staat er in de weg?']]) {
    await page.click('.play [data-key="pip"]');
    assert.equal(await line(), text);
    await shot(page, `pip-step-${step}`);
  }
  // Too soon for the hand.
  await page.click('.play [data-key="pip"]');
  assert.equal(await line(), 'Wie staat er in de weg?');
  assert.equal(await page.isVisible('.play-hand'), false);
  const [bubble, chestAt] = await Promise.all([
    page.locator('.play-bubble').boundingBox(),
    page.evaluate(() => window.__pip.screenOf('chest')),
  ]);
  assert.ok(bubble.x + bubble.width < chestAt.x - 60, 'the bubble leaves the chest free');
  // The hand comes after 10 seconds without a tap on a toy. Pip counts them in the
  // frames he sees, at most 0.1 s each, so a slow machine needs longer than 10 s of
  // the wall: ask again until he gives it, and do not guess how long that takes.
  const until = Date.now() + 90_000;
  do {
    await page.waitForTimeout(1000);
    await page.click('.play [data-key="pip"]');
  } while (await line() !== 'Probeer deze eens.' && Date.now() < until);
  assert.equal(await line(), 'Probeer deze eens.');
  await page.waitForSelector('.play-hand', { state: 'visible' });
  await shot(page, 'pip-step-3');
  // The button is over Pip only: a toy of the lowest row still takes its tap.
  const session = createSession(LEVELS[14]);
  await tapToy(page, session, session.hint());
  assert.equal(await page.isVisible('.play-bubble'), false, 'a toy that drives off starts again');
  assert.deepEqual(problems, []);
  await context.close();
});
