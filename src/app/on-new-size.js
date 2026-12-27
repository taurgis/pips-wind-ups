/**
 * @file Says when a canvas has a new size. iOS Safari can say `resize` after a turn of the
 * device before the page has its new size, and the picture then stays stretched over the whole
 * screen, so the canvas itself is watched too.
 */

/**
 * @param {HTMLElement} canvas
 * @param {() => void} listener draws the canvas anew at its size
 * @param {any} [win]
 */
export function onNewSize(canvas, listener, win = window) {
  const size = () => `${canvas.clientWidth}x${canvas.clientHeight}`;
  let seen = size();
  const look = () => {
    seen = size();
    listener();
  };
  win.addEventListener('resize', look);
  if (win.ResizeObserver) {
    new win.ResizeObserver(() => {
      if (size() !== seen) look();
    }).observe(canvas);
  }
}
