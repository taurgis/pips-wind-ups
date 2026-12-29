/**
 * @file Tapping a toy, with a finger or a mouse, and with the keyboard: the arrow
 * keys move a marker from toy to toy, Enter or space taps the marked one.
 *
 * A finger looks before it taps (docs/fun-plan.md, F2a): it lands on a toy and
 * the toy is looked at, lifting there taps it, and sliding away takes it back.
 * Every finger counts by itself, so a resting palm blocks nothing.
 */

import { isZoomed } from 'pips-engine/platform/zoom.js';

const WAYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** A second tap on the same toy this soon is the same tap, from a jumpy finger. */
const BOUNCE_MS = 250;
/** A finger that stays this close to where it landed, in CSS pixels, still means its toy. */
const DRIFT_PX = 24;
/** A mat that has just opened takes no finger for this long: a child taps on, and the tap on Next
 *  is followed by one or two more where a toy now stands. */
const FRESH_MS = 500;
/** Keys inside these belong to them. */
const OWN_KEYS = 'input, select, textarea, [role="dialog"], [role="tablist"]';

/**
 * @param {HTMLCanvasElement} canvas
 * @param {import('../contracts.js').Board} board
 * @param {{ onTap(i: number): void, onLook?(i: number): void, onMiss?(x: number, y: number): void,
 *   now?(): number }} handlers `onMiss`: a finger landed where no toy takes it; `now`: milliseconds, for the tests
 * @returns {import('../contracts.js').TapInput}
 */
export function createTapInput(canvas, board, { onTap, onLook = () => {}, onMiss = () => {}, now }) {
  const view = canvas.ownerDocument?.defaultView;
  const clock = now ?? (() => globalThis.performance.now());
  let enabled = true;
  let freshUntil = -Infinity;
  let last = { toy: -1, time: -Infinity };
  /** The fingers that landed on a toy, the newest last: `{ toy, x, y, on }`. `on`: lifting here taps. */
  const fingers = new Map();

  /** The newest finger that still means its toy says what is looked at. */
  const tell = () => onLook([...fingers.values()].reverse().find((finger) => finger.on)?.toy ?? -1);

  const holds = (finger, event) => Math.hypot(event.clientX - finger.x, event.clientY - finger.y) <= DRIFT_PX
    || board.pick(event.clientX, event.clientY) === finger.toy;

  /** Whether the finger landed while the mat was new. A slow device may hear of it only later. */
  const tooSoon = (event) => Math.min(event.timeStamp || Infinity, clock()) < freshUntil;

  const down = (event) => {
    // At once, so that the answer to a finger is never held back by the resting rate.
    board.stir?.();
    if (!enabled || event.button > 0) return;
    if (tooSoon(event)) return onMiss(event.clientX, event.clientY);
    board.mark?.(null);
    const toy = board.pick(event.clientX, event.clientY, true);
    fingers.delete(event.pointerId);
    if (toy >= 0) {
      fingers.set(event.pointerId, { toy, x: event.clientX, y: event.clientY, on: true });
      // So that a mouse that leaves the picture still says where it lifts.
      try {
        canvas.setPointerCapture?.(event.pointerId);
      } catch {
        // The pointer is gone already: its lift or its cancel is on the way.
      }
    } else onMiss(event.clientX, event.clientY);
    tell();
  };

  const move = (event) => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    const on = holds(finger, event);
    if (on === finger.on) return;
    finger.on = on;
    tell();
  };

  const up = (event) => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    const taps = holds(finger, event);
    fingers.delete(event.pointerId);
    tell();
    if (!taps || (finger.toy === last.toy && event.timeStamp - last.time < BOUNCE_MS)) return;
    last = { toy: finger.toy, time: event.timeStamp };
    onTap(finger.toy);
  };

  /** The device took the finger over: no tap. */
  const cancel = (event) => {
    if (fingers.delete(event.pointerId)) tell();
  };

  // A long look must not open the device's menu.
  const menu = (event) => event.preventDefault();

  // A quick swipe must not fling: `touch-action: none` does not stop Chromium
  // from using the next tap, on a button too, to end the fling.
  // On a zoomed page the finger may be on its way to pinch it back (ui/base/zoom.js).
  const still = (event) => {
    // A gesture that the browser is busy with cannot be cancelled any more.
    if (event.cancelable !== false && !isZoomed(view)) event.preventDefault();
  };

  const key = (event) => {
    if (!enabled || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target?.closest?.(OWN_KEYS)) return;
    if (WAYS[event.key]) {
      event.preventDefault();
      // Where the marker goes on from: a button over the board takes it away as it lets go.
      const from = board.marked;
      // So that Enter goes to the marked toy and not to a button tapped before.
      // @ts-expect-error what has the focus may be a button, which can let go of it
      canvas.ownerDocument?.activeElement?.blur?.();
      if (from >= 0 && board.marked < 0) board.mark(from);
      board.mark?.(WAYS[event.key]);
      onLook(board.marked ?? -1);
      return;
    }
    if ((event.key !== 'Enter' && event.key !== ' ') || event.repeat) return;
    if (event.target?.closest?.('button, a')) return;
    const toy = board.marked ?? -1;
    if (toy < 0) return;
    event.preventDefault();
    onTap(toy);
  };

  const listeners = {
    pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel, lostpointercapture: cancel,
    contextmenu: menu,
  };
  for (const [type, listener] of Object.entries(listeners)) canvas.addEventListener(type, listener);
  canvas.addEventListener('touchmove', still, { passive: false });
  view?.addEventListener('keydown', key);

  return {
    setEnabled(next) {
      enabled = next;
      if (enabled) return;
      fingers.clear();
      board.mark?.(null);
      onLook(-1);
    },
    release() {
      fingers.clear();
    },
    rest() {
      fingers.clear();
      freshUntil = clock() + FRESH_MS;
    },
    get fresh() {
      return clock() < freshUntil;
    },
    dispose() {
      for (const [type, listener] of Object.entries(listeners)) canvas.removeEventListener(type, listener);
      canvas.removeEventListener('touchmove', still);
      view?.removeEventListener('keydown', key);
    },
  };
}
