/**
 * @file The one canvas for Pip and his toys on the start screen, and the toys on the shelf.
 * It is made once and moves between the screens, and it is drawn only while one
 * of them is up with nothing over it: every frame while Pip jumps or a toy
 * dances, 30 times a second otherwise, and only when the picture changed.
 */

import { createPace } from '../../shared/pace.js';
import { isCalm } from '../base/calm.js';
import { isDialogOpen } from '../base/dialog.js';
import { el } from '../base/dom.js';

/**
 * @param {(canvas: HTMLCanvasElement) => import('../../contracts.js').ShelfView} createShelfView
 */
export function createStage(createShelfView) {
  let canvas = null;
  let view = null;
  let failed = false;
  let frame = 0;
  let size = '';
  /** Told when the picture was laid out anew, or moved on the page. */
  let placed = null;
  let top = null;
  const pace = createPace();

  function fit() {
    const next = `${canvas.clientWidth}x${canvas.clientHeight}`;
    const resized = next !== size;
    if (resized) {
      size = next;
      view.resize();
    }
    const at = canvas.parentElement?.offsetTop ?? null;
    if (placed && (resized || at !== top)) placed(view);
    top = at;
  }

  function tick(now) {
    frame = window.requestAnimationFrame(tick);
    // A dialog covers it: nothing to draw.
    if (isDialogOpen()) {
      pace.reset(now);
      return;
    }
    fit();
    const dt = pace.frame(now, { lively: view.lively });
    if (dt !== null) view.update(dt);
  }

  function create() {
    if (view || failed) return;
    canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { class: 'home-canvas' }));
    try {
      view = createShelfView(canvas);
    } catch (error) {
      // Without a second canvas the screens still work, only without the pictures.
      failed = true;
      console.warn('No toy pictures on this device', error);
    }
  }

  function stop() {
    window.cancelAnimationFrame(frame);
    frame = 0;
    canvas?.remove();
    placed = null;
  }

  return {
    /**
     * Put the canvas in `parent` and draw it from now on.
     * @param {HTMLElement} parent already on the page
     * @param {(view: any) => void} setup says what to show
     * @param {(view: any) => void} [onPlaced] told when the picture was laid out
     * @returns {HTMLCanvasElement | null}
     */
    mount(parent, setup, onPlaced) {
      stop();
      create();
      if (!view) return null;
      parent.append(canvas);
      view.setCalm(isCalm());
      setup(view);
      placed = onPlaced ?? null;
      size = '';
      fit();
      pace.reset(window.performance.now());
      frame = window.requestAnimationFrame(tick);
      return canvas;
    },
    dance: (key) => view?.dance(key),
    pick: (x, y) => view?.pick(x, y) ?? null,
    stop,
  };
}
