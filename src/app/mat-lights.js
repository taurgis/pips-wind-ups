/**
 * @file What is lit on the mat while nothing plays: what a tap on the toy under
 * a finger or the keyboard's marker would do (docs/fun-plan.md, F2a), or else
 * what Pip asks about (F2b).
 */

/**
 * @param {Object} deps
 * @param {import('../contracts.js').Board & { readonly marked?: number, mark?(way: null): number }} deps.board
 * @param {() => import('../contracts.js').Session | null} deps.still the level on the mat while
 *   nothing moves there, else null
 * @param {(action: () => void) => void} deps.guard a broken picture must not end the level
 */
export function createMatLights({ board, still, guard }) {
  /** The toy under a finger, or -1. */
  let looking = -1;
  /** What Pip's question lights while no finger or marker is on a toy. */
  let asked = null;

  function show() {
    const marked = board.marked ?? -1;
    const toy = marked >= 0 ? marked : looking;
    const session = still();
    guard(() => board.look(session ? (toy >= 0 ? session.look(toy) : asked) : null));
  }

  return {
    show,
    /** A finger lands on a toy, or leaves it (-1). @returns whether it is a finger that rests there */
    look(toy) {
      looking = toy;
      show();
      // The marker of the keyboard stays where it is, so it is no finger.
      return toy >= 0 && (board.marked ?? -1) < 0;
    },
    /** @param {import('../contracts.js').Look | null} view */
    ask(view) {
      if (view === asked) return;
      asked = view;
      show();
    },
    /** A tap on Pip: the keyboard's marker would hide what he lights. */
    unmark() {
      if ((board.marked ?? -1) < 0) return;
      looking = -1;
      board.mark?.(null);
      show();
    },
    /** The level changes, or goes back: nothing of before is lit. */
    clear() {
      looking = -1;
      asked = null;
      guard(() => board.look(null));
    },
  };
}
