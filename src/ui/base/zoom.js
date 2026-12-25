/**
 * @file No zoom under a child's fingers, and always a way back out of one. Two
 * fingers on two buttons zoom a page that the mat then cannot pinch back, so the
 * style sheet keeps the game still (`base.css`), and Safari on iOS, which zooms
 * some pinches all the same, is told to stop. The grown-ups corner may zoom
 * (a dialog with `data-grownup`), and so may the privacy page, which has none
 * of this.
 */

import { isZoomed } from '../../shared/zoom.js';

/** @param {Window} [win] @param {Document} [doc] */
export function guardZoom(win = window, doc = document) {
  // Zoomed all the same (in the corner, or before a reload): every screen gives way.
  const mark = () => doc.documentElement.toggleAttribute('data-zoomed', isZoomed(win));
  win.visualViewport?.addEventListener('resize', mark);
  mark();
  const stop = (event) => {
    if (!isZoomed(win) && !(/** @type {Element} */ (event.target)).closest?.('[data-grownup="true"]')) event.preventDefault();
  };
  for (const name of ['gesturestart', 'gesturechange']) doc.addEventListener(name, stop, { passive: false });
}
