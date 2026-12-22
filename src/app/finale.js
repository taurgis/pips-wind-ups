/**
 * @file What a solved level brings to the screen besides the card: the toy of an
 * achievement with its confetti, or the calm end of a tidied room, with the
 * board making room for the card at the edge (docs/fun-plan.md, DS4 and F5).
 */

import { readInsets } from '../ui/base/layout.js';
import { bedCues } from './cues.js';
import { report } from './guard.js';
import { prizeOf } from './shelf.js';

/** Space between a card at the edge and what must stay in view, in CSS pixels: Pip's feet reach below his spot. */
const EDGE = 24;

/**
 * @param {Object} deps
 * @param {import('../contracts.js').Board} deps.board
 * @param {import('../contracts.js').PlayUi} deps.ui
 * @param {(name: import('../contracts.js').SoundName, detail?: Object) => void} deps.sfx
 * @param {(action: () => void) => void} deps.guard a broken picture must not end the level
 */
export function createFinale({ board, ui, sfx, guard }) {
  /** The card of a tidied room is up: it is evening. */
  let night = false;

  /** The board keeps clear of the card at the edge, and the dusk lights the sleeping toy. */
  function frame() {
    const insets = readInsets();
    const covered = night ? ui.covers() : null;
    for (const [side, size] of Object.entries(covered ?? {})) insets[side] = Math.max(insets[side], size + EDGE);
    board.setInsets(insets);
    if (night) ui.evening(board.screenOf('bed'));
  }

  return {
    frame,
    get night() { return night; },
    /** The level changes: it is day again. */
    end() {
      night = false;
    },
    /**
     * The toy of an achievement with its picture, and the large confetti; null for
     * an ordinary level. A tidied room gets neither: its toy goes to sleep on the
     * mat (`bedtime`), and the card shows the room that Next opens, if any.
     *
     * @param {import('../contracts.js').Earned | null} earned
     * @param {number | null} nextRoom
     */
    prize(earned, nextRoom) {
      if (!earned) return null;
      const toy = prizeOf(earned);
      if ('set' in earned) return { picture: null, line: toy.line, nextRoom };
      let picture = null;
      // Drawn now, while the confetti has hardly begun: drawn later it makes the confetti stutter.
      guard(() => {
        board.party();
        picture = board.portrait(toy.kind, toy.color, toy.tone, false, toy.finish);
      });
      return { picture, line: toy.line, nextRoom: null };
    },
    /** @param {{ set: number }} earned */
    bedtime(earned) {
      night = true;
      frame();
      const toy = prizeOf(earned);
      guard(() => {
        board.goodNight(toy, bedCues(toy, sfx)).catch(report);
      });
    },
  };
}
