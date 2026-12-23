/**
 * Redraw everything that comes from tools/brand/art.mjs: the drawings and the
 * launch image links in index.html, favicon.svg, the install icons and the
 * launch images. A launch image is a picture of the loading screen itself, so
 * that the one passes into the other without a jump. Last, pictures of the game
 * itself (screenshots.mjs).
 *
 * Run: npm run images
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { iconSvg, LAUNCH, withDrawings } from './art.mjs';
import { takeScreenshots } from './screenshots.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const publicDir = join(root, 'public');

const htmlFile = join(root, 'index.html');
const html = withDrawings(readFileSync(htmlFile, 'utf8'));
writeFileSync(htmlFile, html);
writeFileSync(join(publicDir, 'favicon.svg'), iconSvg({ rounded: true }));

const browser = await chromium.launch();

/** @returns {Promise<Buffer>} the SVG as a square PNG; the corners stay see-through */
async function draw(svg, size) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  const png = await page.screenshot({ omitBackground: true });
  await page.close();
  return png;
}

const rounded = iconSvg({ rounded: true });
const maskable = iconSvg({ scale: 2.8 });
for (const size of [192, 512]) {
  writeFileSync(join(publicDir, `icons/icon-${size}.png`), await draw(rounded, size));
  writeFileSync(join(publicDir, `icons/icon-maskable-${size}.png`), await draw(maskable, size));
}
writeFileSync(join(publicDir, 'icons/apple-touch-icon.png'), await draw(iconSvg(), 180));

// The loading screen alone: no scripts, and nothing moving.
const still = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<noscript>[\s\S]*?<\/noscript>/g, '');
rmSync(join(publicDir, 'splash'), { recursive: true, force: true });
mkdirSync(join(publicDir, 'splash'));
for (const { view, ratio, file } of LAUNCH) {
  const context = await browser.newContext({ viewport: view, deviceScaleFactor: ratio, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.setContent(still);
  await page.screenshot({ path: join(publicDir, file) });
  await context.close();
}

await browser.close();
const taken = await takeScreenshots(root);
console.log(`Drew 5 icons, favicon.svg and ${LAUNCH.length} launch images, and took ${taken} screenshots.`);
