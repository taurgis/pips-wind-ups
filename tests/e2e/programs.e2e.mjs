/**
 * No picture may wait for a new shader program while a child plays: making one
 * holds up the screen, on an old tablet for a visible moment. Play is tapped at
 * once, as a child does it. Counted is every program that the browser links for
 * the board after the level is on the screen and then draws with, up to and
 * behind its end card. What is only made ahead for the next level is not drawn
 * with yet. The quality is fixed: a step down, which a slow runner brings about
 * by itself, takes the shadows away and needs other programs.
 */
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { openDevice, pressPlay, SCREENS, solve, testInTurn, useGame, withSave } from './helpers.mjs';

const game = useGame();

for (const id of [1, 12, 60, 150]) {
  testInTurn(`level ${id} makes no program while it is played`, { timeout: 240_000 }, async () => {
    const { context, page, problems } = await openDevice(game.browser, game.url, SCREENS.portrait);
    await page.addInitScript(() => {
      window.__links = 0;
      window.__waited = 0;
      window.__fresh = null;
      const gl = window.WebGL2RenderingContext.prototype;
      const { linkProgram, useProgram } = gl;
      gl.linkProgram = function counted(program) {
        if (this.canvas.id === 'scene') {
          window.__links += 1;
          window.__fresh?.add(program);
        }
        return linkProgram.call(this, program);
      };
      gl.useProgram = function watched(program) {
        if (window.__fresh?.delete(program)) window.__waited += 1;
        return useProgram.call(this, program);
      };
    });
    const solved = LEVELS.filter((level) => level.id < id).map((level) => level.id);
    await withSave(page, { solved, soundChosen: true, muted: true, quality: 'balanced' });
    await pressPlay(page);
    await page.waitForFunction((number) => new RegExp(`\\b${number}$`).test(document.querySelector('.play-top h1')?.textContent)
      && !window.__pip.busy(), id);
    assert.ok(await page.evaluate(() => window.__links) > 0, 'the programs of the level were counted');
    await page.evaluate(() => { window.__fresh = new Set(); });
    await solve(page, createSession(LEVELS[id - 1]));
    // The party on the mat goes on behind the end card.
    await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => window.__waited), 0, 'programs a picture waited for');
    assert.deepEqual(problems, []);
    await context.close();
  });
}
