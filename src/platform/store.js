/**
 * @file The save, kept in the browser under one key with a backup copy.
 * The only file that touches browser storage.
 * Pip's Pocket Forts lives on the same origin: only the two keys below are ever
 * read or written, and storage is never cleared.
 *
 * A field that is not listed in `sanitize()` is not stored.
 */

import { FEATS } from '../core/feats.js';
import { cleanMat, MAT_PLACES } from '../core/mats.js';
import { LOCALE_IDS } from '../i18n/index.js';
import { LEVELS_PER_SET } from '../shared/campaign.js';
import { BREAK_CHOICES, LIMIT_CHOICES } from '../shared/play-time.js';
import { DEFAULT_VOLUMES, QUALITY_CHOICES } from '../shared/settings.js';

const KEY = 'pip-wind-ups.v1';
const BACKUP_KEY = 'pip-wind-ups.v1.backup';
const VERSION = 1;
/** Far above the number of levels, so a newer save is not cut short. */
const HIGHEST_LEVEL = 999;
const HIGHEST_SET = Math.ceil(HIGHEST_LEVEL / LEVELS_PER_SET);
/** Far above the toys of any mat. */
const MOST_TOYS = 64;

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
 * @property {boolean} crashReports an adult switched crash reports on
 * @property {boolean} crashPromptDismissed an adult said no to the invitation
 */

/** A save that could not be written, so that export still holds this visit's progress. */
let unwritten = null;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const count = (value, max) => (Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : 0);

/** @returns {Save['mix']} */
function mix(input) {
  const raw = isObject(input) ? input : {};
  const out = /** @type {Save['mix']} */ ({});
  for (const [name, fallback] of Object.entries(DEFAULT_VOLUMES)) {
    out[name] = Number.isFinite(raw[name]) ? Math.max(0, Math.min(1, raw[name])) : fallback;
  }
  return out;
}

function parental(input) {
  const raw = isObject(input) ? input : {};
  return {
    limitMin: LIMIT_CHOICES.includes(raw.limitMin) ? raw.limitMin : 0,
    breakEvery: BREAK_CHOICES.includes(raw.breakEvery) ? raw.breakEvery : 0,
  };
}

function playToday(input) {
  const raw = isObject(input) ? input : {};
  return {
    day: typeof raw.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.day) ? raw.day : '',
    seconds: count(raw.seconds, 86400),
    bonus: count(raw.bonus, 1440),
    levels: count(raw.levels, 9999),
    sinceBreak: count(raw.sinceBreak, 9999),
  };
}

/** Level numbers, each once and in order. */
function levelList(input) {
  const list = Array.isArray(input) ? input : [];
  return [...new Set(list.filter((id) => Number.isInteger(id) && id >= 1 && id <= HIGHEST_LEVEL))]
    .sort((a, b) => a - b);
}

function achievement(input) {
  if (!isObject(input)) return null;
  if (Number.isInteger(input.set) && input.set >= 1 && input.set <= HIGHEST_SET) return { set: input.set };
  return FEATS.includes(input.feat) ? { feat: input.feat } : null;
}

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

/** Any value in, a complete and safe save out. A bad field falls back on its own. */
function sanitize(input) {
  const raw = isObject(input) ? input : {};
  const solved = levelList(raw.solved);
  const feats = Array.isArray(raw.feats) ? raw.feats : [];
  const chosen = raw.localeChosen === true && LOCALE_IDS.includes(raw.locale);
  return {
    solved,
    feats: [...new Set(feats.filter((name) => FEATS.includes(name)))],
    // A save of before this field gave a toy for every solved level: those toys stay.
    kept: Array.isArray(raw.kept) ? levelList(raw.kept) : [...solved],
    newest: achievement(raw.newest),
    halfway: halfPlayed(raw.halfway),
    mats: matPlaces(raw.mats),
    muted: raw.soundChosen === true ? raw.muted === true : true,
    soundChosen: raw.soundChosen === true,
    mix: mix(raw.mix),
    locale: chosen ? raw.locale : 'en',
    localeChosen: chosen,
    quality: QUALITY_CHOICES.includes(raw.quality) ? raw.quality : 'auto',
    calm: raw.calm === true,
    extraClear: raw.extraClear === true,
    readAloud: raw.readAloud !== false,
    leftHanded: raw.leftHanded === true,
    parental: parental(raw.parental),
    playToday: playToday(raw.playToday),
    crashReports: raw.crashReports === true,
    crashPromptDismissed: raw.crashPromptDismissed === true,
  };
}

/** FNV-1a. It notices a half-written or damaged save; it is not for security. */
function checksum(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function envelope(save) {
  const data = sanitize(save);
  return JSON.stringify({ version: VERSION, checksum: checksum(JSON.stringify(data)), data });
}

/** @returns {Save|null} null when the text cannot be trusted. */
function parse(text) {
  if (typeof text !== 'string' || text === '') return null;
  try {
    const parsed = JSON.parse(text);
    if (!isObject(parsed)) return null;
    if ('checksum' in parsed) {
      if (parsed.version !== VERSION || !isObject(parsed.data)) return null;
      return parsed.checksum === checksum(JSON.stringify(parsed.data)) ? sanitize(parsed.data) : null;
    }
    // The first test build stored the save without an envelope.
    return Array.isArray(parsed.solved) ? sanitize(parsed) : null;
  } catch {
    return null;
  }
}

function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** The save, else the backup, else a fresh one. Never throws and never writes. */
export function loadStore() {
  return parse(read(KEY)) ?? parse(read(BACKUP_KEY)) ?? sanitize({});
}

/**
 * What is under the save's key right now, which another tab may have written.
 *
 * @returns {{ text: string|null, save: Save|null }} the text, to notice a change,
 *   and what it says; `save` is null when it cannot be trusted
 */
export function readStored() {
  const text = read(KEY);
  return { text, save: parse(text) };
}

/** Call `onWrite` when another tab may have stored a save. */
export function watchStore(onWrite) {
  window.addEventListener('storage', (event) => {
    if (event.key === KEY) onWrite();
  });
  // A page that comes back from the browser's page cache heard nothing while away.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) onWrite();
  });
}

/**
 * The previous save becomes the backup, but only when it is sound, so a damaged
 * save never replaces a good backup.
 *
 * @returns {boolean} false when the browser would not store it
 */
export function saveStore(save) {
  const text = envelope(save);
  try {
    const previous = window.localStorage.getItem(KEY);
    if (parse(previous)) {
      try {
        window.localStorage.setItem(BACKUP_KEY, previous);
      } catch {
        // No room for the backup: the save itself matters more.
      }
    }
    window.localStorage.setItem(KEY, text);
    unwritten = null;
    return true;
  } catch {
    unwritten = save;
    return false;
  }
}

/**
 * False when this browser does not keep the progress: the last write failed, or
 * a write fails now. The write puts back what is there, so it changes nothing.
 * With no save under the key it stores what `loadStore()` gives: an empty one
 * there would hide the backup.
 */
export function storageWorks() {
  if (unwritten) return false;
  try {
    window.localStorage.setItem(KEY, window.localStorage.getItem(KEY) ?? envelope(loadStore()));
    return true;
  } catch {
    return false;
  }
}

/** Text that an adult can keep, and give to `importSave()` later. */
export function exportSave(save = unwritten ?? loadStore()) {
  return envelope(save);
}

/**
 * Crash reports need a yes on this device, so an import never switches them on.
 *
 * @returns {{ status: 'ok', save: Save } | { status: 'invalid'|'storage_failed', save?: undefined }}
 *   `invalid`: the text is not a copy. `storage_failed`: it is, but the browser
 *   would not store it, so nothing changes
 */
export function importSave(text) {
  const imported = parse(text);
  if (!imported) return { status: 'invalid' };
  const save = { ...imported, crashReports: imported.crashReports && loadStore().crashReports };
  const before = unwritten;
  if (saveStore(save)) return { status: 'ok', save };
  // The copy that was refused is not this visit's progress.
  unwritten = before;
  return { status: 'storage_failed' };
}

/** Progress and the child's own mats are gone; the grown-up's choices and today's play time stay. */
export function resetProgress(save) {
  const next = { ...save, solved: [], feats: [], kept: [], newest: null, halfway: null, mats: matPlaces([]) };
  saveStore(next);
  return next;
}
