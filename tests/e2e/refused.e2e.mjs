/** A graphics chip that refuses the shaders, played in a real browser: a grown-up is told what was wrong. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

test('a level whose shaders are refused says so instead of staying empty', { timeout: 90_000 }, async () => {
  const server = await preview({ preview: { port: 4199, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 667 }, hasTouch: true, locale: 'en-US' });
    await page.addInitScript(() => {
      // Only the board's canvas: the start screen has a renderer of its own.
      const source = WebGL2RenderingContext.prototype.shaderSource;
      WebGL2RenderingContext.prototype.shaderSource = function (shader, text) {
        const board = /** @type {HTMLCanvasElement} */ (this.canvas).id === 'scene';
        return source.call(this, shader, board ? `${text}\nnot a shader` : text);
      };
    });
    await page.goto(server.resolvedUrls.local[0]);
    // The board is made ready behind the start screen or when a level opens, whichever comes first: the notice may
    // already lie over the button, so the button is pressed from inside the page.
    await page.locator('.home [data-key="play"]').dispatchEvent('click');
    await page.waitForSelector('.notice-detail', { timeout: 60_000 });
    assert.equal(await page.textContent('.notice p'), 'Something cannot be drawn here. Please show this to a grown-up.');
    assert.match(await page.textContent('.notice-detail') ?? '', /.+ · .+/);
    // As long as a person takes: sooner, the game can take it for the tap that opened the level.
    await page.waitForTimeout(600);
    await page.click('.notice .btn:last-child');
    assert.equal(await page.locator('.notice').count(), 0);
  } finally {
    await browser.close();
    await server.close();
  }
});
