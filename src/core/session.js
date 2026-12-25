/**
 * @file One level being played: look, help, tap, undo and restart.
 */

import { help } from './help.js';
import { look } from './look.js';
import { canDrive, compile, play, START } from './rules.js';
import { createSolver } from './solver.js';

/**
 * `taps` counts the moves that led to this position. A bump or a tap on a sleeper
 * changes nothing, so it is not counted and there is nothing to undo.
 * @param {import('../contracts.js').Level} level
 * @returns {import('../contracts.js').Session}
 */
export function createSession(level) {
  const compiled = compile(level);
  if (compiled.problems.length) throw new Error(`Level ${level.id}: ${compiled.problems.join(', ')}`);
  const solver = createSolver(compiled);
  const startPosition = () => /** @type {import('../contracts.js').Position} */ ({ ...START });
  let position = startPosition();
  let history = [];
  /** The toys that drove, one for each position in `history`. */
  let path = [];

  return {
    level,
    get position() { return position; },
    get taps() { return history.length; },
    /** The positions from the start to now: what a wish is judged by (core/wish.js). */
    get trail() { return [...history, position]; },
    get path() { return [...path]; },
    get solved() { return position.gone === compiled.all; },
    get stuck() { return !solver.isSolvable(position); },

    tap(i) {
      const outcome = play(compiled, position, i);
      if (outcome.type !== 'drive') return outcome;
      history.push(position);
      path.push(i);
      position = outcome.after;
      outcome.stuck = !solver.isSolvable(position);
      return outcome;
    },

    /** What a finger on toy `i` shows. It changes nothing. */
    look: (i) => look(compiled, position, i),

    /** One tap back. From a dead end: back to the last position that can still be solved. */
    undo() {
      if (!history.length) return null;
      do {
        position = history.pop();
        path.pop();
      } while (history.length && !solver.isSolvable(position));
      return position;
    },

    restart() {
      position = startPosition();
      history = [];
      path = [];
    },

    /** The toys that drive when tapped: the ones that carry a chevron. */
    canGo: () => level.toys.map((_, i) => i)
      .filter((i) => canDrive(compiled, position.gone, i, position.lulled, position.beat)),
    hint: () => solver.hint(position),
    /** What Pip can ask about before he points at anything. */
    help: () => help(compiled, position, solver),
  };
}
