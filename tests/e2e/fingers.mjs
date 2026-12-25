/**
 * Real touches, through Chromium's own input, so that the browser decides what
 * they scroll and zoom. Playwright itself only taps.
 */

const STEPS = 10;

const sessions = new WeakMap();

async function send(page, type, points) {
  if (!sessions.has(page)) sessions.set(page, await page.context().newCDPSession(page));
  await sessions.get(page).send('Input.dispatchTouchEvent', {
    type,
    touchPoints: points.map(({ x, y }, id) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 0.5 })),
  });
}

/** Fingers that travel from `from` to `to`, one point to each finger. */
async function glide(page, from, to) {
  await send(page, 'touchStart', from);
  for (let step = 1; step <= STEPS; step++) {
    await page.waitForTimeout(30);
    await send(page, 'touchMove', from.map((point, i) => ({
      x: point.x + ((to[i].x - point.x) * step) / STEPS,
      y: point.y + ((to[i].y - point.y) * step) / STEPS,
    })));
  }
  await send(page, 'touchEnd', []);
}

/**
 * Two fingers, `factor` times as far apart at the end.
 * @param {import('playwright').Page} page
 * @param {{ x: number, y: number }[]} from
 * @param {number} factor
 */
export function pinch(page, from, factor) {
  const [a, b] = from;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const out = (point) => ({ x: mid.x + (point.x - mid.x) * factor, y: mid.y + (point.y - mid.y) * factor });
  return glide(page, from, [out(a), out(b)]);
}

/** One finger that moves up by `by` pixels. */
export const swipeUp = (page, from, by) => glide(page, [from], [{ x: from.x, y: from.y - by }]);
