/** @file Colours of the toys, and how a toy is turned. */

/** The dark ink of eyes, noses and lines, the same as Pip's. */
export { INK } from 'pips-engine/look/ink.js';
export const CREAM = '#fff1d6';
export const GOLD = '#ffc53d';
export const PINK = '#ff8595';
export const STEEL = '#3f5c70';
/** What a deep sleeper has twice: its second cap and the second border of its cushion. */
export const SECOND = '#e8265f';

/** `rotation.y` that makes a model, built facing +z, face a direction of the rules. */
export const TURN = Object.freeze({ D: 0, R: Math.PI / 2, U: Math.PI, L: -Math.PI / 2 });
