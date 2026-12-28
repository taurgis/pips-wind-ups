import test from 'node:test';
import assert from 'node:assert/strict';
import { exportSave, importSave, loadStore, resetProgress, saveStore, storageWorks } from '../../src/platform/store.js';

const KEY = 'pip-wind-ups.v1';
const BACKUP = 'pip-wind-ups.v1.backup';
const FORTS = {
  'pip-pocket-forts.v2': '{"version":2,"checksum":"x","data":{"beaten":[1,2]}}',
  'pip-pocket-forts.v2.backup': '{"beaten":[1]}',
  'towertactics.v1': '{"beaten":[3]}',
};

/** An in-memory localStorage that records which keys are touched. */
function installStorage(entries = {}) {
  const map = new Map(Object.entries(entries));
  const storage = {
    map,
    touched: new Set(),
    failWrites: false,
    blocked: false,
    getItem(key) {
      if (storage.blocked) throw new Error('SecurityError');
      storage.touched.add(key);
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      if (storage.blocked || storage.failWrites) throw new Error('QuotaExceededError');
      storage.touched.add(key);
      map.set(key, String(value));
    },
    removeItem() {
      throw new Error('the store never removes a key');
    },
    clear() {
      throw new Error('the store never clears storage');
    },
  };
  globalThis.window = { localStorage: storage };
  return storage;
}

const withSolved = (solved) => ({ ...loadStore(), solved });

test('a missing save gives the defaults and writes nothing', () => {
  const storage = installStorage();
  assert.deepEqual(loadStore(), {
    solved: [],
    feats: [],
    kept: [],
    newest: null,
    halfway: null,
    mats: [null, null, null, null, null, null],
    muted: true,
    soundChosen: false,
    mix: { master: 1, music: 1, sfx: 0.8 },
    locale: 'en',
    localeChosen: false,
    quality: 'auto',
    calm: false,
    extraClear: false,
    readAloud: true,
    leftHanded: false,
    parental: { limitMin: 0, breakEvery: 0 },
    playToday: { day: '', seconds: 0, bonus: 0, levels: 0, sinceBreak: 0 },
    crashReports: false,
    crashPromptDismissed: false,
  });
  assert.equal(storage.map.size, 0);
});

test('every field survives saving and loading', () => {
  installStorage();
  const save = {
    solved: [1, 2, 5],
    feats: ['think', 'again'],
    kept: [1, 2],
    newest: { feat: 'again' },
    halfway: { level: 6, taps: [2, 0], wished: true, seen: { stuck: true, slept: false, pointed: true, wished: ['wish'] } },
    mats: [null, { cols: 4, rows: 5, toys: [{ kind: 'mouse', at: [1, 2], dir: 'L', color: 1, sleep: 1 }] }, null, null, null, null],
    muted: false,
    soundChosen: true,
    mix: { master: 0.5, music: 0, sfx: 1 },
    locale: 'ar',
    localeChosen: true,
    quality: 'saver',
    calm: true,
    extraClear: true,
    readAloud: false,
    leftHanded: true,
    parental: { limitMin: 30, breakEvery: 5 },
    playToday: { day: '2026-12-21', seconds: 90, bonus: 15, levels: 4, sinceBreak: 2 },
    crashReports: true,
    crashPromptDismissed: true,
  };
  assert.equal(saveStore(save), true);
  assert.deepEqual(loadStore(), save);
});

test('a half-written save loads the backup, and saving again keeps that backup', () => {
  const storage = installStorage();
  saveStore(withSolved([1]));
  saveStore(withSolved([1, 2]));
  const backup = storage.map.get(BACKUP);
  storage.map.set(KEY, storage.map.get(KEY).slice(0, 40));

  assert.deepEqual(loadStore().solved, [1]);
  assert.equal(storage.map.get(BACKUP), backup, 'loading writes nothing');
  saveStore(withSolved([1, 3]));
  assert.equal(storage.map.get(BACKUP), backup, 'the damaged save did not replace the backup');
  assert.deepEqual(loadStore().solved, [1, 3]);
});

test('a changed or foreign envelope is not trusted', () => {
  const storage = installStorage();
  saveStore(withSolved([1]));
  const envelope = JSON.parse(storage.map.get(KEY));
  for (const damaged of [
    { ...envelope, data: { ...envelope.data, solved: [1, 2, 3] } },
    { ...envelope, version: 2 },
    { ...envelope, data: null },
  ]) {
    storage.map.set(KEY, JSON.stringify(damaged));
    assert.deepEqual(loadStore().solved, []);
  }
});

test('a missing save with a backup loads the backup', () => {
  const storage = installStorage();
  saveStore(withSolved([4]));
  saveStore(withSolved([4, 5]));
  storage.map.delete(KEY);
  assert.deepEqual(loadStore().solved, [4]);
});

test('asking whether storage works never hides a backup behind an empty save', () => {
  const storage = installStorage();
  saveStore(withSolved([4]));
  saveStore(withSolved([4, 5]));
  storage.map.delete(KEY);
  assert.equal(storageWorks(), true);
  assert.deepEqual(loadStore().solved, [4]);
  saveStore(withSolved([4, 6]));
  assert.deepEqual(JSON.parse(storage.map.get(BACKUP)).data.solved, [4]);
});

test('junk in both places gives the defaults and never throws', () => {
  for (const junk of ['}{', 'null', '42', '"text"', '[1,2]', '{}', '']) {
    installStorage({ [KEY]: junk, [BACKUP]: junk });
    assert.deepEqual(loadStore().solved, [], junk);
  }
});

test('a bad field falls back on its own and the progress stays', () => {
  installStorage({
    [KEY]: JSON.stringify({
      solved: [3, 1, 1, 2.5, -1, 0, '4', null, 1000],
      muted: false,
      mix: { master: 9, music: -1, sfx: 'loud' },
      locale: 'xx',
      localeChosen: true,
      quality: 'ultra',
      calm: 'yes',
      parental: { limitMin: 7, breakEvery: 3 },
      playToday: { day: 'today', seconds: -5, bonus: 1e9, levels: 2.7 },
      crashReports: 'true',
    }),
  });
  const save = loadStore();
  assert.deepEqual(save.solved, [1, 3]);
  assert.equal(save.muted, true, 'sound only plays when someone switched it on');
  assert.deepEqual(save.mix, { master: 1, music: 0, sfx: 0.8 });
  assert.equal(save.localeChosen, false);
  assert.equal(save.quality, 'auto');
  assert.equal(save.calm, false);
  assert.deepEqual(save.parental, { limitMin: 0, breakEvery: 3 });
  assert.deepEqual(save.playToday, { day: '', seconds: 0, bonus: 1440, levels: 2, sinceBreak: 0 });
  assert.equal(save.crashReports, false);
});

test('a browser that blocks storage still plays, and export holds this visit', () => {
  const storage = installStorage();
  storage.blocked = true;
  assert.deepEqual(loadStore().solved, []);
  assert.equal(saveStore(withSolved([1, 2])), false);
  const text = exportSave();
  installStorage();
  assert.deepEqual(importSave(text).save.solved, [1, 2]);
});

test('a full storage keeps the previous save', () => {
  const storage = installStorage();
  saveStore(withSolved([1]));
  storage.failWrites = true;
  assert.equal(saveStore(withSolved([1, 2])), false);
  assert.deepEqual(loadStore().solved, [1]);
  storage.failWrites = false;
  saveStore(withSolved([1]));
});

test('a copy that the browser will not store is not reported as restored', () => {
  installStorage();
  const copy = exportSave({ ...loadStore(), solved: [5, 6] });
  const storage = installStorage();
  saveStore(withSolved([1]));
  storage.failWrites = true;
  assert.deepEqual(importSave(copy), { status: 'storage_failed' });
  assert.deepEqual(loadStore().solved, [1]);
  assert.deepEqual(JSON.parse(exportSave()).data.solved, [1], 'the refused copy is not this visit’s progress');
});

test('the store says whether the browser keeps the progress', () => {
  const storage = installStorage();
  assert.equal(storageWorks(), true);
  saveStore(withSolved([1]));
  const kept = storage.map.get(KEY);
  assert.equal(storageWorks(), true);
  assert.equal(storage.map.get(KEY), kept, 'asking changes nothing');
  storage.failWrites = true;
  assert.equal(storageWorks(), false);
  saveStore(withSolved([1, 2]));
  storage.failWrites = false;
  assert.equal(storageWorks(), false, 'the last write failed');
  saveStore(withSolved([1, 2]));
  assert.equal(storageWorks(), true);
  storage.blocked = true;
  assert.equal(storageWorks(), false);
});

test('export and import make a round trip, and other text changes nothing', () => {
  installStorage();
  saveStore({ ...withSolved([1, 2]), feats: ['again', 'think'] });
  const text = exportSave();
  const storage = installStorage();
  for (const wrong of ['', 'not json', '{"solved":', '{"beaten":[1]}', FORTS['pip-pocket-forts.v2']]) {
    assert.deepEqual(importSave(wrong), { status: 'invalid' }, wrong);
  }
  assert.equal(storage.map.size, 0);
  assert.deepEqual(importSave(`  ${text}\n`).save.solved, [1, 2]);
  assert.deepEqual(loadStore().feats, ['again', 'think']);
  assert.deepEqual(loadStore().solved, [1, 2]);
});

test('an import never switches crash reports on', () => {
  installStorage();
  const yes = exportSave({ ...loadStore(), crashReports: true });
  installStorage();
  assert.equal(importSave(yes).save.crashReports, false);
  assert.equal(loadStore().crashReports, false);
  saveStore({ ...loadStore(), crashReports: true });
  assert.equal(importSave(yes).save.crashReports, true, 'a yes on this device stays');
});

test('reset takes the progress and leaves the choices and the play time', () => {
  installStorage();
  const save = {
    ...loadStore(),
    solved: [1, 2],
    feats: ['think'],
    kept: [1],
    newest: { set: 1 },
    mats: [{ cols: 4, rows: 5, toys: [{ kind: 'robot', at: [0, 0], dir: 'U' }] }, null, null, null, null, null],
    leftHanded: true,
    parental: { limitMin: 15, breakEvery: 0 },
    playToday: { day: '2026-12-21', seconds: 600, bonus: 0, levels: 3, sinceBreak: 3 },
  };
  const next = resetProgress(save);
  assert.deepEqual(next.solved, []);
  assert.deepEqual(next.feats, []);
  assert.deepEqual(next.kept, []);
  assert.equal(next.newest, null);
  assert.deepEqual(next.mats, Array(6).fill(null));
  assert.deepEqual(loadStore(), next);
  assert.equal(loadStore().playToday.seconds, 600);
});

test('a save of Pip’s Pocket Forts is never read, changed or removed', () => {
  const storage = installStorage(FORTS);
  loadStore();
  saveStore(withSolved([1]));
  saveStore(withSolved([1, 2]));
  importSave(exportSave());
  resetProgress(loadStore());
  storage.map.set(KEY, 'damaged');
  loadStore();
  assert.deepEqual([...storage.touched].sort(), [KEY, BACKUP]);
  for (const [key, value] of Object.entries(FORTS)) assert.equal(storage.map.get(key), value, key);
});

test('a save written before the shared facts still loads, with its progress and play time', () => {
  // Written by the game of 2026-12-22 (commit c0b4dba), checksum and all.
  const before = '{"version":1,"checksum":"580002d2","data":{"solved":[1,2,3,9],"muted":true,"soundChosen":false,"volumes":{"master":1,"music":0.6,"sfx":0.8},"locale":"en","localeChosen":false,"quality":"auto","calm":false,"readAloud":true,"leftHanded":false,"parental":{"limitMin":30,"breakEvery":5},"playToday":{"day":"2026-12-21","seconds":125,"bonus":15,"levels":2,"sinceBreak":2},"crashReports":false,"crashPromptDismissed":false}}';
  installStorage({ [KEY]: before });
  const save = loadStore();
  assert.deepEqual(save.solved, [1, 2, 3, 9]);
  assert.deepEqual(save.parental, { limitMin: 30, breakEvery: 5 });
  assert.deepEqual(save.playToday, { day: '2026-12-21', seconds: 125, bonus: 15, levels: 2, sinceBreak: 2 });
  assert.deepEqual(save.mix, { master: 1, music: 1, sfx: 0.8 }, 'the old volumes are not read');
  // The same save, with the sliders of today in place of the old `volumes`, no clever moment yet, and
  // the toys of its solved levels kept, no level left half played, six empty places for mats,
  // and "Extra clear" off.
  const after = '{"version":1,"checksum":"be4e6b25","data":{"solved":[1,2,3,9],"feats":[],"kept":[1,2,3,9],"newest":null,"halfway":null,"mats":[null,null,null,null,null,null],"muted":true,"soundChosen":false,"mix":{"master":1,"music":1,"sfx":0.8},"locale":"en","localeChosen":false,"quality":"auto","calm":false,"extraClear":false,"readAloud":true,"leftHanded":false,"parental":{"limitMin":30,"breakEvery":5},"playToday":{"day":"2026-12-21","seconds":125,"bonus":15,"levels":2,"sinceBreak":2},"crashReports":false,"crashPromptDismissed":false}}';
  assert.equal(exportSave(save), after);
});

test('only known clever moments are kept, each once, in the order they came', () => {
  for (const [feats, kept] of [
    [['again', 'nothing', 'think', 'again', 7, null, '__proto__'], ['again', 'think']],
    ['think', []],
    [{ think: true }, []],
    [undefined, []],
  ]) {
    installStorage({ [KEY]: JSON.stringify({ solved: [3], feats }) });
    assert.deepEqual(loadStore().feats, kept, JSON.stringify(feats));
    assert.deepEqual(loadStore().solved, [3], 'the progress stays');
  }
});

/** A save as the game wrote it before a toy came only for an achievement: no `kept`. */
const older = (count) => ({ [KEY]: JSON.stringify({ solved: Array.from({ length: count }, (_, i) => i + 1) }) });
const upTo = (count) => Array.from({ length: count }, (_, i) => i + 1);

test('a save of before keeps every toy it had, also after it is stored again and copied', () => {
  for (const count of [0, 12, 40]) {
    installStorage(count ? older(count) : {});
    const save = loadStore();
    assert.deepEqual(save.kept, upTo(count), `${count} solved`);
    // The next level solved adds nothing, however often it is stored and read.
    saveStore({ ...save, solved: upTo(count + 1) });
    assert.deepEqual(loadStore().kept, upTo(count));
    const copy = exportSave();
    installStorage();
    assert.deepEqual(importSave(copy).save.kept, upTo(count));
    assert.deepEqual(loadStore().kept, upTo(count));
  }
});

test('a copy of before brings its toys along', () => {
  installStorage();
  assert.deepEqual(importSave(JSON.stringify({ solved: [2, 7] })).save.kept, [2, 7]);
});

test('a damaged list of toys from before or a damaged last achievement never breaks a save', () => {
  for (const [kept, expected] of [[[3, 'x', 3, -1, 1000, 1], [1, 3]], ['all', [5]], [null, [5]], [[], []]]) {
    installStorage({ [KEY]: JSON.stringify({ solved: [5], kept }) });
    assert.deepEqual(loadStore().kept, expected, JSON.stringify(kept));
  }
  for (const [newest, expected] of [
    [{ set: 3 }, { set: 3 }], [{ feat: 'plan' }, { feat: 'plan' }], [{ set: 0 }, null], [{ set: 1.5 }, null],
    [{ set: 9999 }, null], [{ feat: '__proto__' }, null], [{}, null], ['plan', null], [[], null],
  ]) {
    installStorage({ [KEY]: JSON.stringify({ solved: [], newest }) });
    assert.deepEqual(loadStore().newest, expected, JSON.stringify(newest));
  }
});

test('a damaged or enormous list of mats never breaks a save', () => {
  const good = { cols: 4, rows: 5, toys: [{ kind: 'train', at: [0, 0], dir: 'R' }] };
  const crowd = { ...good, toys: Array.from({ length: 100_000 }, () => good.toys[0]) };
  for (const [mats, expected] of [
    [undefined, []],
    ['mats', []],
    [{ 0: good }, []],
    [[crowd, good, 7, null, [good], { cols: 4, rows: 5 }], [null, good]],
    [[{ ...good, toys: [good.toys[0], good.toys[0]] }, ...Array(5).fill(good), ...Array(20_000).fill(good)], [null, good, good, good, good, good]],
  ]) {
    installStorage({ [KEY]: JSON.stringify({ solved: [3], mats }) });
    const save = loadStore();
    assert.deepEqual(save.mats, Array.from({ length: 6 }, (_, place) => expected[place] ?? null));
    assert.deepEqual(save.solved, [3], 'the progress stays');
    assert.deepEqual(importSave(exportSave(save)).save.mats, save.mats);
  }
});
