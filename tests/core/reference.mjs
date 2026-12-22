/** Shared by the core tests: the reference levels and a few hand-made ones. */
import { readFileSync } from 'node:fs';
import { find } from '../../tools/levels/find.mjs';

export const REFERENCE = JSON.parse(readFileSync(new URL('../../docs/reference/reference-levels.json', import.meta.url), 'utf8'));
export const reference = (name) => REFERENCE.find((level) => level.name === name);

export const toys = (mask) => [...Array(16).keys()].filter((i) => (mask >> i) & 1);

/** Good layouts of every kind of level, always the same ones. */
export const sampleLevels = (count) => [1, 6, 7, 10, 18, 24, 26, 33, 34, 40]
  .flatMap((level) => find({ level, count, seed: 7 }).map((result) => result.level));

/** A level on one row of data: `mat(5, 7, ['mouse', 0, 1, 'R', { sleep: 1 }], ...)`. */
export const mat = (cols, rows, ...list) => ({
  id: 1, room: 1, cols, rows,
  toys: list.map(([kind, c, r, dir, extra]) => ({ kind, at: [c, r], dir, ...extra })),
});

/** The drafts of levels 41 to 200 (docs/research/level-variety.md), with the answers of the prototype. */
export const DRAFTS = JSON.parse(readFileSync(new URL('../../docs/reference/level-variety/drafts.json', import.meta.url), 'utf8'));
export const draftLevels = () => DRAFTS.map(({ id, level }) => ({ id, room: 1, ...level }));
