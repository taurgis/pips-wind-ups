/**
 * @file STUB for package B1: a tap picks a toy. B1 adds arrow keys and Enter.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {import('../contracts.js').Board} board
 * @param {{ onTap(i: number): void }} handlers
 * @returns {import('../contracts.js').TapInput}
 */
export function createTapInput(canvas, board, { onTap }) {
  let enabled = true;
  const handle = (event) => {
    if (!enabled || !event.isPrimary) return;
    const toy = board.pick(event.clientX, event.clientY);
    if (toy >= 0) onTap(toy);
  };
  canvas.addEventListener('pointerup', handle);
  return {
    setEnabled(next) { enabled = next; },
    dispose: () => canvas.removeEventListener('pointerup', handle),
  };
}
