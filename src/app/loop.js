/**
 * @file The frame loop. It stops while the page is hidden, and stops drawing the
 * board while something covers it.
 */

/**
 * @param {{ board(dt: number): void, always(dt: number): void,
 *           onHidden(): void, onVisible(): void }} hooks
 */
export function createLoop({ board, always, onHidden, onVisible }) {
  const covers = new Set();
  let frame = 0;
  let last = 0;

  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    frame = window.requestAnimationFrame(tick);
    if (!covers.size) board(dt);
    always(dt);
  }

  function run() {
    if (frame || document.hidden) return;
    last = window.performance.now();
    frame = window.requestAnimationFrame(tick);
  }

  function halt() {
    window.cancelAnimationFrame(frame);
    frame = 0;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      halt();
      onHidden();
    } else {
      onVisible();
      run();
    }
  });

  return {
    start: run,
    /** @param {string} name @param {boolean} covered */
    cover(name, covered) {
      if (covered) covers.add(name);
      else covers.delete(name);
    },
  };
}
