/**
 * @file A level that arrives: the toys pop onto the mat, and only then come the
 * hand and Pip's line. In a room the child was not just in, Pip jumps once.
 */

/**
 * @param {import('../contracts.js').Board} board
 * @param {import('../contracts.js').PlayUi} ui
 * @param {(error: unknown) => void} report
 * @param {() => void} [rest] the tap that opened the level does not reach into it (`input/TapInput.js`)
 */
export function createArrival(board, ui, report, rest = () => {}) {
  let room = null;
  let latest = 0;

  return {
    /** The board has just loaded `next`'s level. Start over and Step back do not come here. */
    async begin(next) {
      const newRoom = room !== null && next !== room;
      room = next;
      const mine = ++latest;
      rest();
      try {
        await board.arrive(newRoom);
      } catch (error) {
        report(error);
      }
      // A level that opened in the meantime holds the hand and the line for its own toys.
      if (mine === latest) ui.hold(false);
    },
  };
}
