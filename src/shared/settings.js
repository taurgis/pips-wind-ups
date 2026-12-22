/** @file The names of the settings and what they start at. */

/** The picture qualities, from the lightest to the richest (`render/engine/quality.js`). */
export const QUALITY_PRESETS = Object.freeze(['saver', 'balanced', 'high']);
/** What a grown-up can choose, in the order shown; 'auto' lets the game pick a preset. */
export const QUALITY_CHOICES = Object.freeze(['auto', ...[...QUALITY_PRESETS].reverse()]);

/** Each from 0 to 1. */
export const DEFAULT_VOLUMES = Object.freeze({ master: 1, music: 0.6, sfx: 0.8 });
