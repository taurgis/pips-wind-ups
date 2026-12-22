/**
 * @file Tapping a toy, with a finger or a mouse, and with the keyboard: the arrow
 * keys move a marker from toy to toy, Enter or space taps the marked one.
 */

const WAYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** A second touch on the same toy this soon is the same tap, from a jumpy finger. */
const BOUNCE_MS = 250;
/** Keys inside these belong to them. */
const OWN_KEYS = 'input, select, textarea, [role="dialog"], [role="tablist"]';

/**
 * @param {HTMLCanvasElement} canvas
 * @param {import('../contracts.js').Board & { mark?(way: number[]|null): number, marked?: number }} board
 * @param {{ onTap(i: number): void }} handlers
 * @returns {import('../contracts.js').TapInput}
 */
export function createTapInput(canvas, board, { onTap }) {
  const view = canvas.ownerDocument?.defaultView;
  let enabled = true;
  let last = { toy: -1, time: -Infinity };

  // On the way down: the toy answers the moment the finger lands.
  const point = (event) => {
    // At once, so that the answer to a finger is never held back by the resting rate.
    board.stir?.();
    if (!enabled || event.button > 0) return;
    board.mark?.(null);
    const toy = board.pick(event.clientX, event.clientY);
    if (toy < 0 || (toy === last.toy && event.timeStamp - last.time < BOUNCE_MS)) return;
    last = { toy, time: event.timeStamp };
    onTap(toy);
  };

  const key = (event) => {
    if (!enabled || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target?.closest?.(OWN_KEYS)) return;
    if (WAYS[event.key]) {
      event.preventDefault();
      // So that Enter goes to the marked toy and not to a button tapped before.
      canvas.ownerDocument?.activeElement?.blur?.();
      board.mark?.(WAYS[event.key]);
      return;
    }
    if ((event.key !== 'Enter' && event.key !== ' ') || event.repeat) return;
    if (event.target?.closest?.('button, a')) return;
    const toy = board.marked ?? -1;
    if (toy < 0) return;
    event.preventDefault();
    onTap(toy);
  };

  canvas.addEventListener('pointerdown', point);
  view?.addEventListener('keydown', key);
  return {
    setEnabled(next) {
      enabled = next;
      if (!enabled) board.mark?.(null);
    },
    dispose() {
      canvas.removeEventListener('pointerdown', point);
      view?.removeEventListener('keydown', key);
    },
  };
}
