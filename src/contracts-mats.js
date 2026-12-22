/**
 * @file The shapes of a mat that a child makes (docs/fun-plan.md, F6). Apart from
 * contracts.js, which is full. Types only.
 */

/** @typedef {import('./contracts.js').ToyDef} ToyDef */
/** @typedef {import('./contracts.js').Cell} Cell */
/** @typedef {import('./contracts.js').Dir} Dir */

/** A mat as it is made and saved: no number, room or plates. `core/mats.js` holds its limits.
 *  A toy here has at most `kind`, `at`, `dir`, `color` and `sleep: 1`. */
/** @typedef {{ cols: number, rows: number, toys: ToyDef[] }} Mat */

/** What Pip says of a mat (`core/repair.js`): it can be solved; or turn toy `turn` until it
 *  faces `dir` with its rear at `at`; or take toy `remove` away. */
/** @typedef {{ ok: true } | { turn: number, at: Cell, dir: Dir } | { remove: number }} Advice */
