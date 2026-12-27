/**
 * What the browser tests share: the built game on a local server, and ways to
 * play it. Buttons are found by their `data-key`, so that the layout may move.
 */
import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { readPart } from './parts.mjs';

/** Set PIP_SHOTS to a folder to get a picture of every step. */
const SHOTS = process.env.PIP_SHOTS;

export const SCREENS = {
  portrait: { width: 375, height: 667 },
  landscape: { width: 667, height: 375 },
};

export const PART = readPart();

let turns = 0;
/** A test that one part runs: the parts take the tests of a file in turn. */
export function testInTurn(name, options, fn) {
  // Skipped, not left out: a file without any test never closes its server.
  const skip = turns++ % PART.total !== PART.index - 1 && 'another part runs this';
  test(name, { ...options, skip }, fn);
}

/**
 * The device says that its screen is a tablet's, also after the window changes size
 * (Playwright then makes the screen as large as the window). A low, wide window of this
 * screen is a tablet with the browser's bars; a phone on its side waits (turn.e2e.mjs).
 *
 * @param {import('playwright').BrowserContext} context
 */
export const onATablet = (context) => context.addInitScript(() => {
  Object.defineProperty(window.screen, 'width', { get: () => 768 });
  Object.defineProperty(window.screen, 'height', { get: () => 1024 });
});

/**
 * One server and one browser for the tests of a file.
 * @returns {{ url: string, browser: import('playwright').Browser }} filled before the first test
 */
export function useGame() {
  const game = { url: '', browser: null };
  let server;
  before(async () => {
    server = await preview({ preview: { port: 4174, strictPort: false } });
    game.url = server.resolvedUrls.local[0];
    game.browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  });
  after(async () => {
    await game.browser?.close();
    await server?.close();
  });
  return game;
}

/**
 * As long as a person takes before pressing what has just come in the place of
 * the button they pressed: sooner than that the game takes it for the same tap
 * (src/ui/base/ghost-taps.js).
 */
export const aMoment = (page) => page.waitForTimeout(500);

/** A level comes in behind a wave: wait until it has left. Software drawing makes that slow. */
export const arrived = (page) => page.waitForFunction(() => !document.querySelector('.pip-wave:is(.is-in, .is-out)'), null, { timeout: 60_000 });

/** The start screen's large button, and the level it opens. */
export async function pressPlay(page) {
  await page.click('.home [data-key="play"]');
  await arrived(page);
}

/** A fresh device: its own storage, a touch screen, and a record of anything that went wrong. */
export async function openDevice(browser, url, viewport, options = {}) {
  const context = await browser.newContext({ viewport, hasTouch: true, locale: 'nl-NL', ...options });
  if (viewport.width > viewport.height && viewport.height < 600) await onATablet(context);
  await context.addInitScript(() => {
    window.__PIP_TEST__ = { attach: (api) => { window.__pip = api; } };
  });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== new URL(url).origin) {
      problems.push(`request to another host: ${request.url()}`);
    }
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__pip);
  return { context, page, problems };
}

export async function shot(page, name) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

const settled = (page) => page.waitForFunction(() => !window.__pip.busy(), null, { timeout: 30_000 });

/** A level that has just opened takes no finger (input/TapInput.js): wait until it does. */
export async function listening(page) {
  await arrived(page);
  await page.waitForFunction(() => !window.__pip.fresh());
}

/** Tap a toy where the board draws it. Fails when a button or a line lies over it. */
export async function tapToy(page, session, toy) {
  await listening(page);
  const point = await page.evaluate((i) => {
    const { x, y } = window.__pip.screenOf(i);
    return { x, y, under: document.elementFromPoint(x, y)?.id ?? '' };
  }, toy);
  assert.equal(point.under, 'scene', `level ${session.level.id}: toy ${toy} is covered or off the screen`);
  await page.touchscreen.tap(point.x, point.y);
  const outcome = session.tap(toy);
  await settled(page);
  const inChest = session.position.gone.toString(2).replaceAll('0', '').length;
  await page.waitForFunction(
    (text) => document.querySelector('.play-count')?.textContent === text,
    `${inChest}/${session.level.toys.length}`,
    { timeout: 10_000 },
  );
  return outcome;
}

/** Play the open level to its card: the hand's toys first, then what keeps it solvable. */
export async function solve(page, session) {
  const hand = [...(session.level.hand ?? [])];
  while (!session.solved) {
    const toy = hand.length ? hand.shift() : session.hint();
    assert.notEqual(toy, null, `level ${session.level.id}: no hint`);
    await tapToy(page, session, toy);
  }
  await page.waitForSelector('.play-card');
}

export const levelTitle = (page) => page.textContent('.play-top h1');

/** Write a save before the game loads it, as if the child had played before. */
export async function withSave(page, save) {
  await page.evaluate((data) => window.localStorage.setItem('pip-wind-ups.v1', JSON.stringify(data)), save);
  await page.reload();
  await page.waitForFunction(() => window.__pip);
}

export const storedSave = (page) => page.evaluate(() => JSON.parse(window.localStorage.getItem('pip-wind-ups.v1')).data);

/**
 * The sum in words, made predictable: with this "chance" the next new question
 * is always fifty-eight plus fifty-eight. A question that is already open stays.
 */
export async function expectGate(page) {
  await page.evaluate(() => { Math.random = () => 0.99; });
}

export async function answerGate(page) {
  for (const key of ['1', '1', '6', 'ok']) await page.click(`.gate [data-key="gate-${key}"]`);
  await page.waitForSelector('.gate', { state: 'detached' });
}
