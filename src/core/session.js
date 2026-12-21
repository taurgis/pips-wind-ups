/**
 * @file STUB for package A1: tap, undo and restart on top of the stub rules.
 */

import { compile, road } from './rules.js';
import { createSolver } from './solver.js';

/**
 * @param {import('../contracts.js').Level} level
 * @returns {import('../contracts.js').Session}
 */
export function createSession(level) {
  const compiled = compile(level);
  const solver = createSolver(compiled);
  let position = { gone: 0, stirred: 0 };
  let history = [];
  let taps = 0;

  const isGone = (i) => Boolean((position.gone >> i) & 1);
  const stuck = () => !solver.isSolvable(position);

  function tap(i) {
    const toy = level.toys[i];
    if (!toy || isGone(i)) return { type: 'ignored' };
    taps += 1;
    if (toy.sleep) return { type: 'asleep', toy: i, tiles: [] };
    const { by, path } = road(compiled, position.gone, i);
    if (by >= 0) return { type: 'blocked', toy: i, by, path };
    const before = position;
    position = { gone: position.gone | (1 << i), stirred: position.stirred };
    history.push(before);
    const driver = {
      toy: i, exit: toy.dir, wakes: [],
      path: path.map((cell) => ({ cell, dir: toy.dir })),
    };
    return {
      type: 'drive', before, after: position,
      steps: [{ kind: 'drive', drivers: [driver] }],
      solved: position.gone === compiled.all,
      stuck: stuck(),
    };
  }

  return {
    level,
    get position() { return position; },
    get taps() { return taps; },
    get solved() { return position.gone === compiled.all; },
    get stuck() { return stuck(); },
    tap,
    undo() {
      const previous = history.pop();
      if (!previous) return null;
      position = previous;
      return position;
    },
    restart() {
      position = { gone: 0, stirred: 0 };
      history = [];
      taps = 0;
    },
    canGo: () => level.toys.map((_, i) => i)
      .filter((i) => !isGone(i) && !level.toys[i].sleep && road(compiled, position.gone, i).by < 0),
    hint: () => solver.hint(position),
  };
}
