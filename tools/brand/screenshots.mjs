/**
 * @file Pictures of the game itself: the ones a browser shows before it installs
 * the game (`screenshots` in the manifest, vite.config.js) and the three in the
 * README. Builds the game and plays it in a browser, so they show it as it is.
 */
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { picture, withGame, writePicture } from 'pips-engine/brand/pictures.mjs';
import { LEVELS } from '../../src/levels/index.js';

/** A child who is on the way: rooms tidied, toys on the rug. */
const upTo = (last) => LEVELS.filter((level) => level.id < last).map((level) => level.id);
const UPRIGHT = { viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 };
const WIDE = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 };
/** The README shows its three side by side, so they are small. */
const SMALL = { viewport: { width: 375, height: 667 }, deviceScaleFactor: 1 };

const openShelf = async (page) => page.click('.home [data-key="shelf"]');
const openLevel = async (page) => page.click('.home [data-key="play"]');

/** `solved` up to the level that Play opens. */
const SHOTS = [
  { file: 'public/screenshots/level-upright.jpg', screen: UPRIGHT, next: 48, go: openLevel },
  { file: 'public/screenshots/start-upright.jpg', screen: UPRIGHT, next: 89 },
  { file: 'public/screenshots/level-wide.jpg', screen: WIDE, next: 114, go: openLevel },
  { file: 'public/screenshots/shelf-wide.jpg', screen: WIDE, next: 121, go: openShelf },
  { file: 'docs/screenshots/start.jpg', screen: SMALL, next: 25 },
  { file: 'docs/screenshots/level.jpg', screen: SMALL, next: 31, go: openLevel },
  { file: 'docs/screenshots/shelf.jpg', screen: SMALL, next: 121, go: openShelf },
];

/** A picture of the game for a child that is at level `next`. The toys arrive, Pip settles and the first lines are up. */
const take = (browser, url, { screen, next, go }) => picture(browser, url, {
  screen, go, saveKey: 'pip-wind-ups.v1', settle: 5000,
  save: JSON.stringify({ solved: upTo(next), soundChosen: true, muted: false, quality: 'high', feats: ['hush', 'jack', 'own'], kept: [] }),
  ready: (page) => page.waitForSelector('.home [data-key="play"]'),
});

/** @param {string} root the folder of the game @returns {Promise<number>} the pictures that were taken */
export async function takeScreenshots(root) {
  await withGame(root, async (browser, url) => {
    rmSync(join(root, 'public/screenshots'), { recursive: true, force: true });
    mkdirSync(join(root, 'public/screenshots'));
    for (const shot of SHOTS) writePicture(join(root, shot.file), await take(browser, url, shot));
  }, { port: 4177 });
  return SHOTS.length;
}
