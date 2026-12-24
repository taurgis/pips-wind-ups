/**
 * @file The one canvas for Pip and his toys on the start screen, and the toys on the shelf.
 * It is made once and moves between the screens, and it is drawn only while one
 * of them is up with nothing over it: every frame while Pip jumps or a toy
 * dances, 30 times a second otherwise, and only when the picture changed.
 *
 * Where it cannot draw, now or any more, the element that holds it gets the class
 * `is-flat`, and shows drawings of its own instead (shelf.css).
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
  /** The page was hidden: some browsers come back with an empty canvas. */
  let stale = false;
  let holder = null;
  let frame = 0;
  let size = '';
  /** The part of the canvas that is Pip's, when the canvas is larger than that. */
  let part = null;
  /** Told when the picture was laid out anew, or moved on the page. */
  let placed = null;
  let top = null;
  const pace = createPace();

  const flat = () => holder?.classList.toggle('is-flat', !view || view.lost);

  /** A fault while drawing: from now on without this canvas, and the fault goes where all faults go. */
  function giveUp(error) {
    failed = true;
    stop();
    view = null;
    flat();
    window.setTimeout(() => { throw error; });
  }

  document.addEventListener('visibilitychange', () => {
    stale = true;
  });

  function fit() {
    const own = part && { x: part.offsetLeft, y: part.offsetTop, width: part.offsetWidth, height: part.offsetHeight };
    const next = `${canvas.clientWidth}x${canvas.clientHeight} ${own ? Object.values(own) : ''}`;
    const resized = next !== size;
    if (resized) {
      size = next;
      view.resize(own);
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
    try {
      flat();
      fit();
      const dt = pace.frame(now, { lively: view.lively });
      if (dt !== null) view.update(dt);
      if (stale) view.redraw();
      stale = false;
    } catch (error) {
      giveUp(error);
    }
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
    part = null;
  }

  return {
    /**
     * Put the canvas in `parent` and draw it from now on.
     * @param {HTMLElement} parent already on the page
     * @param {(view: any) => void} setup says what to show
     * @param {(view: any) => void} [onPlaced] told when the picture was laid out
     * @param {HTMLElement} [own] the part of the canvas that is Pip's, placed as `parent` is
     * @returns {HTMLCanvasElement | null}
     */
    mount(parent, setup, onPlaced, own) {
      stop();
      holder = parent;
      create();
      flat();
      if (!view) return null;
      parent.append(canvas);
      placed = onPlaced ?? null;
      part = own ?? null;
      size = '';
      try {
        view.setCalm(isCalm());
        setup(view);
        fit();
      } catch (error) {
        giveUp(error);
        return null;
      }
      pace.reset(window.performance.now());
      frame = window.requestAnimationFrame(tick);
      return canvas;
    },
    dance: (key) => view?.dance(key),
    pick: (x, y) => view?.pick(x, y) ?? null,
    stop,
    /** Give back what the view holds only for the screen. */
    release: () => view?.release?.(),
  };
}
