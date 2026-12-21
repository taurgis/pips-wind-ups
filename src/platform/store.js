/**
 * @file STUB for package A3. The only file that touches browser storage.
 * A3 adds the checksum, the backup copy and repair field by field.
 * Pip's Pocket Forts lives on the same origin: never call `localStorage.clear()`.
 */

const KEY = 'pip-wind-ups.v1';

const defaults = () => ({
  solved: [],
  muted: true,
  soundChosen: false,
  volumes: { master: 1, music: 0.6, sfx: 0.8 },
  locale: 'en',
  localeChosen: false,
  quality: 'auto',
  calm: false,
  readAloud: true,
  leftHanded: false,
  parental: {},
  playToday: {},
  crashReports: false,
  crashPromptDismissed: false,
});

function parse(text) {
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || !Array.isArray(data.solved)) return null;
    return { ...defaults(), ...data };
  } catch {
    return null;
  }
}

export function loadStore() {
  try {
    return parse(window.localStorage.getItem(KEY)) ?? defaults();
  } catch {
    return defaults();
  }
}

export function saveStore(save) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function exportSave() {
  return JSON.stringify(loadStore());
}

/** @returns {object|null} the imported save, or null when the text is not one. */
export function importSave(text) {
  const save = parse(text);
  if (save) saveStore(save);
  return save;
}

/** Progress is gone; the grown-up's choices stay. */
export function resetProgress(save) {
  const next = { ...save, solved: [] };
  saveStore(next);
  return next;
}
