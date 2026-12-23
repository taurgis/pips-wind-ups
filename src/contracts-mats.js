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
/** @typedef {{ ok: true, turn?: undefined, remove?: undefined }
 *   | { turn: number, at: Cell, dir: Dir, ok?: undefined, remove?: undefined }
 *   | { remove: number, ok?: undefined, turn?: undefined }} Advice */

/** A mat of the child's own as a level: no number that a level has, no set and nothing in `solved`. */
/** @typedef {import('./contracts.js').Level & { own: true }} OwnLevel */
/** What `app/game.js` needs to play one. `emptied` stores what it brought; `leave` goes back to the mat. */
/** @typedef {{ level: OwnLevel, emptied(moments: string[]): { earned: import('./contracts.js').Earned | null }, leave(): void }} OwnPlay */

export {}; // makes this file a module, so that its types can be imported
