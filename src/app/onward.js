/**
 * @file Where the card after a level leads (docs/fun-plan.md, F4): the mat that
 * Next opens, and the other one when two are open.
 */

import { chooseMats } from '../ui/home/progress.js';

/** @typedef {import('../contracts.js').Level} Level */

/**
 * With nothing left to solve, a replay goes on to the level after it, and the
 * solve that finished the game leads to the shelf.
 *
 * @param {Level[]} levels in playing order
 * @param {Level} level the one that was just solved
 * @param {{ isNew: boolean, solved: number[] }} result with every solved level, this one too
 * @returns {{ next: Level | null, other: Level | null }}
 */
export function onwardFrom(levels, level, { isNew, solved }) {
  const { next, other } = chooseMats(levels, solved);
  const byId = (id) => levels.find((candidate) => candidate.id === id) ?? null;
  if (next === null) return { next: isNew ? null : levels[levels.indexOf(level) + 1] ?? null, other: null };
  return { next: byId(next), other: byId(other) };
}
