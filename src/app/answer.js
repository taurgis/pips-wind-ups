/**
 * @file Every touch of the mat is answered (GF3, pips-engine's docs/game-feel.md):
 * a ring and a very soft tick where a touch has no answer of its own. A toy that
 * takes the tap answers with its lights and its voice, a thing of a tidied room
 * moves, and both are left alone.
 */

/**
 * @param {Object} deps
 * @param {{ ring(x: number, y: number): void, tick(): void }} deps.marks
 * @param {() => Pick<import('../contracts.js').Board, 'answers'|'screenOf'>} deps.board asked when needed
 */
export function createAnswer({ marks, board }) {
  function answer(x, y) {
    marks.ring(x, y);
    marks.tick();
  }

  return {
    /** A finger where no toy takes it. */
    miss(x, y) {
      if (!board().answers(x, y)) answer(x, y);
    },
    /** A tap on a toy that cannot wait: it has left already, waits already, or three wait. */
    dropped(toy) {
      const { x, y } = board().screenOf(toy);
      answer(x, y);
    },
  };
}
