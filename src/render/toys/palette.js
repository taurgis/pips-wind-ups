/** @file Colours of the toys, and how a toy is turned. */

export const INK = '#173f45';
export const CREAM = '#fff1d6';
export const GOLD = '#ffc53d';
export const PINK = '#ff8595';
export const STEEL = '#3f5c70';
/** What a deep sleeper has twice: its second cap and the second border of its cushion. */
export const SECOND = '#e8265f';

/** The toy palette of `ToyDef.color` and `ShelfEntry.color`. */
export const TOY_COLOURS = Object.freeze([
  '#3a86ff', // 0 blue
  '#ff6f61', // 1 coral
  '#2ec4b6', // 2 teal
  '#a98ae8', // 3 lilac
  '#ffc53d', // 4 sun
  '#57b868', // 5 green
]);

/** `rotation.y` that makes a model, built facing +z, face a direction of the rules. */
export const TURN = Object.freeze({ D: 0, R: Math.PI / 2, U: Math.PI, L: -Math.PI / 2 });
