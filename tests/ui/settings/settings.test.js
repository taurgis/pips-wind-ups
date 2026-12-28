/** Every setting works at once, and the dialog keeps the device's back button right. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCALE_IDS } from '../../../src/i18n/locale-list.js';
import { localDay } from '../../../src/shared/play-time.js';
import { freshSave, setUp } from './harness.js';

test('the four switches change the save at once and show it in a word', () => {
  const ui = setUp();
  ui.settings.open('settings');
  const expected = {
    sound: { muted: false, soundChosen: true },
    calm: { calm: true },
    readAloud: { readAloud: false },
    leftHanded: { leftHanded: true },
  };
  for (const [key, patch] of Object.entries(expected)) {
    const before = ui.find(key).getAttribute('aria-checked');
    ui.press(key);
    assert.deepEqual(ui.app.changes.at(-1), patch);
    assert.notEqual(ui.find(key).getAttribute('aria-checked'), before, key);
    assert.equal(ui.document.activeElement, ui.find(key), 'the focus stays on the switch');
  }
});

test('when the device asks for calm, the switch says so and stands still', () => {
  const ui = setUp({ dom: { reducedMotion: true } });
  ui.settings.open('settings');
  assert.equal(ui.find('calm').getAttribute('aria-checked'), 'true');
  assert.ok(ui.find('calm').disabled);
  assert.match(ui.text(), /Set by this device/);
});

test('a device without a voice greys out reading aloud and says why', () => {
  const ui = setUp({ voice: false });
  ui.settings.open('settings');
  assert.ok(ui.find('readAloud').disabled);
  assert.equal(ui.find('readAloud').getAttribute('aria-checked'), 'false');
  assert.match(ui.text(), /no voice for this language/);
  ui.press('readAloud');
  assert.deepEqual(ui.app.changes, []);

  ui.app.voice = true;
  ui.voicesChanged();
  assert.ok(!ui.find('readAloud').disabled);
  assert.equal(ui.find('readAloud').getAttribute('aria-checked'), 'true', 'the choice was kept');
  assert.doesNotMatch(ui.text(), /no voice/);
});

test('the three volumes show the save and change it in tenths', () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.press('volume');
  assert.match(ui.text(), /Sound is off right now/);
  const slider = (name) => ui.find(`vol-${name}`);
  assert.deepEqual(['master', 'music', 'sfx'].map((name) => slider(name).getAttribute('value')), ['10', '10', '8']);
  assert.match(ui.text(), /80%/);

  const move = (name, step) => {
    slider(name).value = step;
    slider(name).dispatch('input');
  };
  const before = slider('music');
  move('music', '3');
  assert.deepEqual(ui.app.save.mix, { master: 1, music: 0.3, sfx: 0.8 });
  assert.equal(slider('music'), before, 'the slider stays under the finger');
  assert.equal(before.getAttribute('aria-valuetext'), '30%');
  assert.deepEqual(ui.app.sounds, [], 'the music is heard by itself');
  move('sfx', '0');
  move('master', '5');
  assert.deepEqual(ui.app.save.mix, { master: 0.5, music: 0.3, sfx: 0 });
  assert.deepEqual(ui.app.sounds, ['button', 'button']);

  ui.press('unmute');
  assert.deepEqual(ui.app.changes.at(-1), { muted: false, soundChosen: true });
  assert.doesNotMatch(ui.text(), /Sound is off right now/);
});

test('the picker shows all sixteen languages and switches at once', () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.press('language');
  const tiles = ui.all().filter((node) => node.getAttribute('data-lang'));
  assert.deepEqual(tiles.map((node) => node.getAttribute('data-lang')), LOCALE_IDS);
  assert.equal(ui.find('lang-en').getAttribute('aria-current'), 'true');
  ui.press('lang-nl');
  assert.deepEqual(ui.app.changes.at(-1), { locale: 'nl', localeChosen: true });
  assert.match(ui.text(), /Instellingen/);
  assert.equal(ui.app.layers.length, 0, 'the picker is closed again');
});

test('the grown-up choices change the save', () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner();
  ui.press('limit-30');
  assert.deepEqual(ui.app.save.parental, { limitMin: 30, breakEvery: 0 });
  ui.press('break-5');
  assert.deepEqual(ui.app.save.parental, { limitMin: 30, breakEvery: 5 });
  ui.press('tab-game');
  ui.press('quality-saver');
  assert.equal(ui.app.save.quality, 'saver');
  assert.equal(ui.find('quality-saver').getAttribute('aria-pressed'), 'true');
});

test('a used-up day can be given more time, a fresh day has no such button', () => {
  const save = freshSave();
  save.parental = { limitMin: 15, breakEvery: 0 };
  save.playToday = { day: localDay(), seconds: 900, bonus: 0, levels: 3, sinceBreak: 3 };
  const ui = setUp({ save });
  ui.settings.open('settings');
  ui.enterCorner();
  assert.match(ui.text(), /Played today: 15 minutes/);
  ui.press('extra');
  assert.equal(ui.app.extra, 1);
  assert.equal(ui.find('extra'), null);
});

test('a copy can be made and restored, and a wrong text changes nothing', async () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner('saves');
  ui.press('backup');
  const field = () => ui.all().find((node) => node.className === 'settings-field');
  assert.equal(field().value, 'the copy');
  await ui.back();
  ui.press('restore');
  field().value = 'nonsense';
  ui.press('restore-now');
  assert.match(ui.text(), /Nothing changed/);
  field().value = '  the copy\n';
  ui.press('restore-now');
  assert.match(ui.text(), /Restored/);
});

test('a browser that keeps nothing says so, and does not say Restored', () => {
  const ui = setUp({ stores: false });
  ui.settings.open('settings');
  ui.enterCorner('saves');
  assert.match(ui.text(), /cannot save progress right now/);
  ui.press('restore');
  ui.all().find((node) => node.className === 'settings-field').value = 'the copy';
  ui.press('restore-now');
  assert.match(ui.text(), /could not save it right now/);
  assert.doesNotMatch(ui.text(), /Restored/);
});

test('a browser that stores has no warning', () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner('saves');
  assert.doesNotMatch(ui.text(), /cannot save progress/);
});

test('the corner has five parts, one open at a time', async () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner();
  const tabs = () => ui.all().filter((node) => node.getAttribute('role') === 'tab');
  const chosen = () => tabs().filter((node) => node.getAttribute('aria-selected') === 'true').map((node) => node.getAttribute('data-key'));
  assert.deepEqual(tabs().map((node) => node.getAttribute('data-key')), ['tab-time', 'tab-game', 'tab-saves', 'tab-access', 'tab-about']);
  assert.deepEqual(chosen(), ['tab-time']);
  assert.ok(ui.find('limit-off') || ui.find('limit-0'));
  ui.press('tab-saves');
  assert.deepEqual(chosen(), ['tab-saves']);
  assert.equal(ui.find('limit-30'), null);
  assert.equal(ui.document.activeElement, ui.find('tab-saves'));

  // Arrow keys open the part they reach, round from the last to the first.
  ui.find('tab-saves').dispatch('keydown', { key: 'ArrowRight' });
  assert.deepEqual(chosen(), ['tab-access']);
  assert.equal(ui.document.activeElement, ui.find('tab-access'));
  ui.find('tab-access').dispatch('keydown', { key: 'End' });
  ui.find('tab-about').dispatch('keydown', { key: 'ArrowDown' });
  assert.deepEqual(chosen(), ['tab-time']);

  // Leaving a page inside the corner comes back to the same part; a new visit starts at the first.
  ui.press('tab-saves');
  ui.press('backup');
  await ui.back();
  assert.deepEqual(chosen(), ['tab-saves']);
  await ui.back();
  ui.enterCorner();
  assert.deepEqual(chosen(), ['tab-time']);
});

test('accessibility holds the switches of the series, each with what it does', () => {
  const ui = setUp({ voice: false });
  ui.settings.open('settings');
  ui.enterCorner('access');
  const switches = ui.all().filter((node) => node.getAttribute('role') === 'switch');
  assert.deepEqual(switches.map((node) => node.getAttribute('data-key')), ['extraClear', 'sound', 'readAloud', 'calm', 'leftHanded']);
  assert.match(ui.text(), /no voice for this language/);
  assert.ok(ui.find('readAloud').disabled);
  ui.press('leftHanded');
  assert.deepEqual(ui.app.changes.at(-1), { leftHanded: true });
  assert.equal(ui.find('leftHanded').getAttribute('aria-checked'), 'true');
});

test('the licences are read from the game itself', async () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner('about');
  ui.press('licenses');
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(ui.text(), /The MIT License/);
});

test('About links to the privacy page in the language on screen', () => {
  for (const crash of [true, false]) {
    const ui = setUp({ crash, locale: 'nl' });
    ui.settings.open('settings');
    ui.enterCorner('about');
    const link = ui.find('privacy');
    assert.equal(link.getAttribute('href'), './privacy.html#nl');
    assert.equal(link.getAttribute('target'), '_blank');
    assert.equal(link.getAttribute('rel'), 'noopener');
  }
});

test('back goes one page at a time; closing takes every layer off', async () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner('saves');
  ui.press('backup');
  assert.deepEqual(ui.app.layers.map((layer) => layer.kind), ['settings-page', 'settings-page']);
  await ui.back();
  assert.ok(ui.find('backup'));
  await ui.back();
  assert.ok(ui.find('language'));
  assert.equal(ui.app.closed, 0);

  ui.enterCorner('about');
  ui.press('licenses');
  await ui.escape();
  assert.equal(ui.app.closed, 1);
  assert.equal(ui.app.layers.length, 0);
  assert.equal(ui.dialogs(), 0);
});

test('closing while the sum is open closes everything once', async () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.press('grownups');
  ui.settings.close();
  await Promise.resolve();
  assert.equal(ui.app.closed, 1);
  assert.equal(ui.app.layers.length, 0);
  assert.equal(ui.dialogs(), 0);
});

const HEADING = /App on this device/;

test('the game part offers the browser’s own question when there is one', () => {
  const ui = setUp({ way: 'prompt' });
  ui.settings.open('settings');
  ui.enterCorner('game');
  assert.match(ui.text(), HEADING);
  ui.press('install');
  assert.equal(ui.app.asked, 1);

  // The offer is used up: the button goes, and the focus stays in the dialog.
  ui.app.way = 'browser';
  ui.installChanged();
  assert.equal(ui.find('install'), null);
  assert.equal(ui.document.activeElement, ui.find('tab-game'));
  assert.match(ui.text(), /in the browser’s menu/);
});

test('an iPhone or iPad gets the two steps, with the backup and the first start online', () => {
  const ui = setUp({ way: 'ios' });
  ui.settings.open('settings');
  ui.enterCorner('game');
  assert.match(ui.text(), /a week without playing/);
  ui.press('install');
  assert.equal(ui.app.asked, 0);
  assert.match(ui.text(), /Tap Share .*⋯.* leave it on/);
  assert.match(ui.text(), /copy the backup .* once with internet/);
  ui.press('install-done');
  assert.ok(ui.find('tab-game'), 'back in the game part');
});

test('installed: no steps, only that it plays without internet once it does', () => {
  const ui = setUp({ way: 'installed' });
  ui.settings.open('settings');
  ui.enterCorner('game');
  assert.doesNotMatch(ui.text(), HEADING);
  ui.app.offline = true;
  ui.installChanged();
  assert.match(ui.text(), /App on this device .*Ready to play offline/);
  assert.equal(ui.find('install'), null);
});
