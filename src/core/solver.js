/**
 * @file Exact answers about a level, by walking the positions it can reach.
 * A level has at most 16 toys, so at most 65,536 sets of toys in the chest.
 */

import { move, START } from './rules.js';

/** @typedef {import('../contracts.js').Position} Position */

/**
 * One number for a position. Three masks of at most 16 toys and the beat are 49
 * bits, and a number stays exact up to 53.
 */
const keyOf = ({ gone, stirred, lulled, beat }) => gone + stirred * 2 ** 16 + lulled * 2 ** 32 + beat * 2 ** 48;

/** A position from outside may leave out what is 0. */
/** @type {(position: Position) => Position} */
const whole = ({ gone, stirred, lulled = 0, beat = 0 }) => ({ gone, stirred, lulled, beat });

const countBits = (mask) => {
  let count = 0;
  for (let rest = mask; rest; rest &= rest - 1) count++;
  return count;
};

/** @param {ReturnType<typeof import('./rules.js').compile>} compiled */
export function createSolver(compiled) {
  const { n, all, pair, sleepers } = compiled;
  const known = new Map();
  let report = null;

  // Two friends are one choice: tapping either one does the same.
  const choices = [];
  for (let i = 0; i < n; i++) if (pair[i] < 0 || pair[i] > i) choices.push(i);

  function solvable(position) {
    if (position.gone === all) return true;
    const key = keyOf(position);
    let answer = known.get(key);
    if (answer !== undefined) return answer;
    answer = false;
    for (let c = 0; c < choices.length && !answer; c++) {
      const next = move(compiled, position, choices[c]);
      if (next) answer = solvable(next);
    }
    known.set(key, answer);
    return answer;
  }

  /**
   * Walk every position that can be reached from the start.
   * `randomWin`: chance that tapping any toy that can go, again and again, clears the mat.
   * `minTaps`: fewest taps that solve it (Infinity when it cannot be solved).
   * `longestChain`: most toys that one tap can send into the chest.
   */
  function analyse() {
    if (report) return report;
    const seen = new Map();
    let longestChain = 0;
    const visit = (position) => {
      if (position.gone === all) return { win: 1, taps: 0 };
      const key = keyOf(position);
      let result = seen.get(key);
      if (result) return result;
      let win = 0;
      let moves = 0;
      let taps = Infinity;
      for (const i of choices) {
        const next = move(compiled, position, i);
        if (!next) continue;
        longestChain = Math.max(longestChain, countBits(next.gone & ~position.gone));
        const after = visit(next);
        moves++;
        win += after.win;
        taps = Math.min(taps, after.taps + 1);
      }
      result = { win: moves ? win / moves : 0, taps };
      seen.set(key, result);
      return result;
    };
    const start = visit(START);
    report = {
      solvable: start.taps < Infinity, randomWin: start.win, minTaps: start.taps,
      longestChain, states: seen.size,
    };
    return report;
  }

  /**
   * A tap that keeps the level solvable, or null. It prefers one that takes a
   * sleeper along, then one that knocks off a first nightcap.
   * @param {Position} from
   */
  function hint(from) {
    const position = whole(from);
    const { gone, stirred, lulled } = position;
    let best = null;
    let bestRank = 0;
    for (let i = 0; i < n && bestRank < 3; i++) {
      const next = move(compiled, position, i);
      if (!next || !solvable(next)) continue;
      let rank = 1;
      if (next.gone & ~gone & (sleepers | lulled)) rank = 3;
      else if (next.stirred & ~stirred) rank = 2;
      if (rank > bestRank) {
        best = i;
        bestRank = rank;
      }
    }
    return best;
  }

  return {
    /** @param {Position} position */
    isSolvable: (position) => solvable(whole(position)),
    analyse,
    hint,
  };
}
