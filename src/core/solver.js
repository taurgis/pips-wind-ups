/**
 * @file Exact answers about a level, by walking the positions it can reach.
 * A level has at most 16 toys, so at most 65,536 sets of toys in the chest.
 */

import { canDrive, move } from './rules.js';

/** @typedef {import('../contracts.js').Position} Position */

/** One number for a position: there are at most 16 toys. */
const keyOf = (gone, stirred) => gone + stirred * 65536;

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

  function solvable(gone, stirred) {
    if (gone === all) return true;
    const key = keyOf(gone, stirred);
    let answer = known.get(key);
    if (answer !== undefined) return answer;
    answer = false;
    for (let c = 0; c < choices.length && !answer; c++) {
      const next = move(compiled, gone, stirred, choices[c]);
      if (next) answer = solvable(next.gone, next.stirred);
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
    const visit = (gone, stirred) => {
      if (gone === all) return { win: 1, taps: 0 };
      const key = keyOf(gone, stirred);
      let result = seen.get(key);
      if (result) return result;
      let win = 0;
      let moves = 0;
      let taps = Infinity;
      for (const i of choices) {
        const next = move(compiled, gone, stirred, i);
        if (!next) continue;
        longestChain = Math.max(longestChain, countBits(next.gone & ~gone));
        const after = visit(next.gone, next.stirred);
        moves++;
        win += after.win;
        taps = Math.min(taps, after.taps + 1);
      }
      result = { win: moves ? win / moves : 0, taps };
      seen.set(key, result);
      return result;
    };
    const start = visit(0, 0);
    report = {
      solvable: start.taps < Infinity, randomWin: start.win, minTaps: start.taps,
      longestChain, states: seen.size,
    };
    return report;
  }

  /**
   * A tap that keeps the level solvable, or null. It prefers one that takes a
   * sleeper along, then one that knocks off a first nightcap.
   * @param {Position} position
   */
  function hint({ gone, stirred }) {
    let best = null;
    let bestRank = 0;
    for (let i = 0; i < n && bestRank < 3; i++) {
      if (!canDrive(compiled, gone, i)) continue;
      const next = move(compiled, gone, stirred, i);
      if (!solvable(next.gone, next.stirred)) continue;
      let rank = 1;
      if (next.gone & ~gone & sleepers) rank = 3;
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
    isSolvable: ({ gone, stirred }) => solvable(gone, stirred),
    analyse,
    hint,
  };
}
