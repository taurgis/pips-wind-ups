/**
 * The update path in a real browser: a new version is served while the game is
 * open. It must not reload over a grown-up's dialog or a level, and the Update
 * button must bring it in with progress and everything of others kept. And two
 * tabs of the same game must not overwrite each other.
 */
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import {
  answerGate, expectGate, levelTitle, openDevice, pressPlay, SCREENS, solve, storedSave, testInTurn, useGame,
  withSave,
} from './helpers.mjs';

const game = useGame();

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain',
};

/** A copy of the build that differs in `index.html`, as the next deploy would. */
async function nextVersion() {
  const folder = await mkdtemp(join(tmpdir(), 'pip-update-'));
  await cp('dist', folder, { recursive: true });
  const change = async (name, from, to) => {
    const text = await readFile(join(folder, name), 'utf8');
    assert.match(text, from);
    await writeFile(join(folder, name), text.replace(from, to));
  };
  await change('index.html', /<\/title>/, '</title><meta name="next-version">');
  await change('sw.js', /url:"index\.html",revision:"[^"]*"/, 'url:"index.html",revision:"next-version"');
  return folder;
}

/** Serves a folder that can be swapped while the page is open. */
async function serve() {
  const site = { folder: 'dist' };
  const server = createServer(async (request, response) => {
    const path = normalize(new URL(request.url, 'http://localhost').pathname);
    const file = path.endsWith('/') ? `${path}index.html` : path;
    try {
      const body = await readFile(join(site.folder, file));
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  site.url = `http://127.0.0.1:${server.address().port}/`;
  site.close = () => new Promise((resolve) => {
    server.closeAllConnections();
    server.close(resolve);
  });
  return site;
}

/** Put the app in the background, or bring it back, as far as the page can tell. */
const hide = (page, hidden) => page.evaluate((value) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (value ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);

/** Longer than the reload that an update falls back on. */
const SOON_MS = 4000;
const stillTheSamePage = (page) => page.evaluate(() => window.__samePage === true);
const nextVersionRuns = (page) => page.evaluate(() => Boolean(document.querySelector('meta[name="next-version"]')));

testInTurn('a new version waits for a dialog and a level, and the Update button brings it in', { timeout: 180_000 }, async () => {
  const site = await serve();
  const next = await nextVersion();
  try {
    const { context, page, problems } = await openDevice(game.browser, site.url, SCREENS.portrait);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.evaluate(async () => {
      window.localStorage.setItem('pip-pocket-forts.v2', 'theirs');
      await (await caches.open('another-game')).put('/theirs', new Response('theirs'));
    });
    // The reload of `withSave` also puts the page under the worker's care.
    await withSave(page, { solved: [1, 2], soundChosen: true, muted: true });
    await page.evaluate(() => { window.__samePage = true; });

    site.folder = next;
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((found) => found.update()));
    await page.waitForSelector('.home [data-key="update"]');

    // A grown-up pastes a backup and switches to another app for the rest of it.
    await expectGate(page);
    await page.click('.home [data-key="settings"]');
    await page.click('[data-key="grownups"]');
    await answerGate(page);
    await page.click('[data-key="tab-saves"]');
    await page.click('[data-key="restore"]');
    await page.fill('.modal .settings-field', 'half a backup');
    await hide(page, true);
    await page.waitForTimeout(SOON_MS);
    assert.ok(await stillTheSamePage(page), 'no reload over the grown-ups’ corner');
    assert.equal(await page.inputValue('.modal .settings-field'), 'half a backup');
    await hide(page, false);
    await page.click('.modal-close');

    await pressPlay(page);
    await page.waitForSelector('.play');
    await hide(page, true);
    await page.waitForTimeout(SOON_MS);
    assert.ok(await stillTheSamePage(page), 'no reload in a level');
    assert.match(await levelTitle(page), /\b3$/);
    await hide(page, false);
    await page.click('.play [data-key="home"]');
    assert.equal(await nextVersionRuns(page), false);

    let loads = 0;
    page.on('load', () => { loads += 1; });
    await page.click('.home [data-key="update"]');
    await page.waitForFunction(() => window.__pip && document.querySelector('meta[name="next-version"]'));
    await page.waitForTimeout(SOON_MS);
    assert.equal(loads, 1, 'one reload');
    assert.deepEqual((await storedSave(page)).solved, [1, 2]);
    assert.deepEqual(await page.evaluate(async () => [
      window.localStorage.getItem('pip-pocket-forts.v2'),
      await (await (await caches.open('another-game')).match('/theirs'))?.text(),
    ]), ['theirs', 'theirs']);
    assert.deepEqual(problems, []);
    await context.close();
  } finally {
    await site.close();
    await rm(next, { recursive: true, force: true });
  }
});

testInTurn('a second tab shows the progress of the first and does not write over it', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  const second = await context.newPage();
  second.on('pageerror', (error) => problems.push(error.message));
  await second.goto(game.url);
  await second.waitForFunction(() => window.__pip);

  await page.click('.home [data-key="sound"]');
  await pressPlay(page);
  await solve(page, createSession(LEVELS[0]));

  await second.bringToFront();
  await second.click('.home [data-key="sound"]');
  const save = await storedSave(second);
  assert.deepEqual(save.solved, [1]);
  assert.equal(save.muted, true);
  await pressPlay(second);
  assert.match(await levelTitle(second), /\b2$/, 'Play goes on where the other tab was');
  assert.deepEqual(problems, []);
  await context.close();
});

testInTurn('the first page gets what it had not loaded yet, without a network', { timeout: 90_000 }, async () => {
  const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
  // The worker takes the page that brought it once it has stored all of the game.
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30_000 });
  await context.setOffline(true);
  // The licences in the grown-ups corner are asked for only when they are opened.
  const late = await page.evaluate(() => fetch('THIRD_PARTY_NOTICES.txt').then((response) => response.ok, () => false));
  assert.equal(late, true);
  assert.deepEqual(problems, []);
  await context.close();
});
