/**
 * @file The save: what this game keeps, and under which key. The storage itself, with its backup copy,
 * export and restore, is the engine's (`pips-engine/platform/store.js`).
 * Pip's Pocket Forts lives on the same origin: only the key below and its backup are ever read or
 * written, and storage is never cleared.
 *
 * A field that is not listed in `sanitize()` is not stored.
 */

import { createFields, isObject } from 'pips-engine/platform/save-fields.js';
import { cleanLog } from 'pips-engine/platform/play-log.js';
import { createStore } from 'pips-engine/platform/store.js';
import { FEATS } from '../core/feats.js';
import { cleanMat, MAT_PLACES } from '../core/mats.js';
import { LOCALE_IDS } from '../i18n/index.js';
import { LEVELS_PER_SET } from '../shared/campaign.js';
import { BREAK_CHOICES, LIMIT_CHOICES } from '../shared/play-time.js';
import { DEFAULT_VOLUMES, QUALITY_CHOICES } from '../shared/settings.js';

const KEY = 'pip-wind-ups.v1';
const VERSION = 1;
/** Far above the number of levels, so a newer save is not cut short. */
const HIGHEST_LEVEL = 999;
/** Far above the toys of any mat. */
const MOST_TOYS = 64;

/** The fields that every Pip game keeps in the same way. */
const fields = createFields({
  volumes: DEFAULT_VOLUMES, locales: LOCALE_IDS, qualities: QUALITY_CHOICES, limits: LIMIT_CHOICES, breaks: BREAK_CHOICES,
  feats: FEATS, highestLevel: HIGHEST_LEVEL,
});

/**
 * @typedef {Object} Save
 * @property {number[]} solved solved level numbers; the next level, the tidied sets and the shelf follow from it
 * @property {string[]} feats the clever moments the child has had (`FEATS` in `core/feats.js`), in the order of the first time
 * @property {number[]} kept the levels whose toy the child had before a toy came only for an achievement;
 *   nothing is ever added by playing
 * @property {{ set: number } | { feat: string } | null} newest the achievement whose toy came last
 * @property {import('../contracts.js').Halfway | null} halfway the level that was left half played
 * @property {(import('../contracts-mats.js').Mat | null)[]} mats the mats the child made, one to each
 *   of the `MAT_PLACES` places (`core/mats.js`)
 * @property {boolean} muted sound starts off, so that nothing plays unasked
 * @property {boolean} soundChosen someone switched the sound on or off themselves
 * @property {{ master: number, music: number, sfx: number }} mix the volume sliders, each from 0 to 1
 *   (`DEFAULT_VOLUMES` in `shared/settings.js`). Saves of before 2026-12-22 held `volumes`, on
 *   another curve; no screen ever changed it, so it is not read.
 * @property {string} locale only used when `localeChosen`
 * @property {boolean} localeChosen someone picked a language
 * @property {'auto'|'high'|'balanced'|'saver'} quality graphics
 * @property {boolean} calm less motion
 * @property {boolean} extraClear a room that steps further back, and thicker lines
 * @property {boolean} readAloud show the read-aloud buttons
 * @property {boolean} leftHanded buttons on the other side
 * @property {{ limitMin: number, breakEvery: number }} parental daily limit and break reminder, 0 = off
 * @property {{ day: string, seconds: number, bonus: number, levels: number, sinceBreak: number }} playToday today's counters
 * @property {import('pips-engine/platform/play-log.js').PlayLog} playLog the days before today, the last 28 with play
 * @property {boolean} crashReports an adult switched crash reports on
 * @property {boolean} crashPromptDismissed an adult said no to the invitation
 */

/** The half-played level: the toys that were tapped, in order, and what that visit had seen. */
function halfPlayed(input) {
  if (!isObject(input) || !Number.isInteger(input.level) || input.level < 1 || input.level > HIGHEST_LEVEL) return null;
  const taps = Array.isArray(input.taps) ? input.taps : [];
  const toy = (i) => Number.isInteger(i) && i >= 0 && i < MOST_TOYS;
  if (!taps.length || taps.length > MOST_TOYS || !taps.every(toy)) return null;
  const seen = isObject(input.seen) ? input.seen : {};
  return {
    level: input.level,
    taps: [...taps],
    wished: input.wished === true,
    seen: {
      stuck: seen.stuck === true,
      slept: seen.slept === true,
      pointed: seen.pointed === true,
      wished: ['parade', 'wish'].filter((name) => Array.isArray(seen.wished) && seen.wished.includes(name)),
    },
  };
}

/** Every place, each with its mat or null. Anything past the last place is not looked at. */
function matPlaces(input) {
  const list = Array.isArray(input) ? input : [];
  return Array.from({ length: MAT_PLACES }, (_, place) => cleanMat(list[place]));
}

/**
 * Any value in, a complete and safe save out. A bad field falls back on its own. The order of the fields
 * is part of the checksum of a save: never sort them.
 *
 * @param {unknown} input
 * @returns {Save}
 */
function sanitize(input) {
  const raw = isObject(input) ? input : {};
  const solved = fields.levels(raw.solved);
  return {
    solved,
    feats: fields.feats(raw.feats),
    // A save of before this field gave a toy for every solved level: those toys stay.
    kept: Array.isArray(raw.kept) ? fields.levels(raw.kept) : [...solved],
    newest: fields.newest(raw.newest, 'set', LEVELS_PER_SET),
    halfway: halfPlayed(raw.halfway),
    mats: matPlaces(raw.mats),
    ...fields.settings(raw),
    playLog: cleanLog(raw.playLog),
  };
}

/** The eight things the game does with its save: `pips-engine/platform/store.js` says what each does. */
export const {
  loadStore, readStored, watchStore, saveStore, storageWorks, exportSave, importSave, resetProgress,
} = createStore({
  key: KEY,
  // No name of the game in a save or in its checksum: the saves that are out there have none.
  game: null,
  version: VERSION,
  sanitize,
  // What starting again empties; the grown-up's choices and today's play time stay.
  fresh: () => ({ solved: [], feats: [], kept: [], newest: null, halfway: null, mats: matPlaces([]), playLog: {} }),
  // The first test build stored the save without an envelope.
  beforeEnvelopes: (parsed) => Array.isArray(parsed.solved),
});
