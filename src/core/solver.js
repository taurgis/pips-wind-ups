/**
 * @file STUB for package A1: a plain search that is only fit for tiny levels.
 */

import { road } from './rules.js';

/** @param {ReturnType<typeof import('./rules.js').compile>} compiled */
export function createSolver(compiled) {
  const movable = (gone) => {
    const list = [];
    for (let i = 0; i < compiled.n; i++) {
      if (!((gone >> i) & 1) && road(compiled, gone, i).by < 0) list.push(i);
    }
    return list;
  };
  const solvableFrom = (gone) => gone === compiled.all
    || movable(gone).some((i) => solvableFrom(gone | (1 << i)));

  return {
    /** @param {import('../contracts.js').Position} position */
    isSolvable: (position) => solvableFrom(position.gone),
    analyse: () => ({ solvable: solvableFrom(0), randomWin: 1, minTaps: compiled.n, longestChain: 1 }),
    /** A tap that keeps the level solvable, or null. */
    hint: (position) => movable(position.gone)
      .find((i) => solvableFrom(position.gone | (1 << i))) ?? null,
  };
}
