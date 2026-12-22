/** The settings dialog on the fake browser, with callbacks that note what was asked. */
import { getLocale, setLocale } from '../../../src/i18n/index.js';
import { challengeWords } from '../../../src/ui/base/parental-gate.js';
import { createSettings } from '../../../src/ui/settings/index.js';
import { installDom } from './fake-dom.js';

export const freshSave = () => ({
  solved: [1, 2], muted: true, soundChosen: false, mix: { master: 1, music: 1, sfx: 0.8 },
  locale: 'en', localeChosen: false, quality: 'auto', calm: false, readAloud: true, leftHanded: false,
  parental: { limitMin: 0, breakEvery: 0 }, playToday: { day: '', seconds: 0, bonus: 0, levels: 0, sinceBreak: 0 },
  crashReports: false, crashPromptDismissed: false,
});

/**
 * The right answer to a sum as it stands on the screen, found by trying every
 * sum the game can ask. The open question survives a closed dialog, so a test
 * cannot choose it with `Math.random`.
 */
export function solveSum(asked) {
  for (const [kind, from, to] of [['times', 6, 9], ['plus', 13, 58]]) {
    for (let a = from; a <= to; a += 1) {
      for (let b = from; b <= to; b += 1) {
        if (asked === `${challengeWords({ kind, a, b }, getLocale()).words} =\u00a0?`) {
          return String(kind === 'times' ? a * b : a + b);
        }
      }
    }
  }
  throw new Error(`no sum reads "${asked}"`);
}

/** Press the digits and OK on the sum's own keys. */
export function typeSum(document, typed) {
  const nodes = [...document.body.walk()];
  const key = (name) => nodes.find((node) => node.getAttribute('data-key') === `gate-${name}`);
  for (const digit of typed) key(digit).click();
  key('ok').click();
}

export function setUp({
  save = freshSave(), crash = true, locale = 'en', dom = {}, imports = true, stores = true, voice = true,
  way = 'browser', offline = false,
} = {}) {
  const document = installDom(dom);
  setLocale(locale);
  const app = { save, voice, way, offline, asked: 0, changes: [], layers: [], sounds: [], closed: 0, resets: 0, extra: 0 };
  let voicesArrive = () => {};
  let installChanges = () => {};
  const settings = createSettings(document.body, {
    getSave: () => app.save,
    onChange(patch) {
      app.changes.push(patch);
      app.save = { ...app.save, ...patch };
      if (patch.locale) setLocale(patch.locale);
    },
    onReset() { app.resets += 1; },
    onExport: () => 'the copy',
    onImport(text) {
      if (!imports || text !== 'the copy') return 'invalid';
      return stores ? 'ok' : 'storage_failed';
    },
    storageWorks: () => stores,
    hasVoice: () => app.voice,
    onVoices(listener) { voicesArrive = listener; },
    onSfx(name) { app.sounds.push(name); },
    installWay: () => app.way,
    offlineReady: () => app.offline,
    onInstall() { app.asked += 1; },
    onInstallChange(listener) { installChanges = listener; },
    crashAvailable: () => crash,
    onExtraTime() {
      app.extra += 1;
      app.save.playToday.bonus += 15;
    },
    onLayer(kind, onBack) {
      const layer = { kind, onBack };
      app.layers.push(layer);
      return () => { app.layers = app.layers.filter((other) => other !== layer); };
    },
    onClose() { app.closed += 1; },
  });

  const all = () => [...document.body.walk()];
  const find = (key) => all().find((node) => node.getAttribute('data-key') === key) ?? null;
  const text = () => all().map((node) => node.textContent).join(' ');

  const ui = {
    app, settings, document, find, all, text,
    voicesChanged: () => voicesArrive(),
    installChanged: () => installChanges(),
    press(key) {
      const node = find(key);
      if (!node) throw new Error(`no button "${key}" on this screen`);
      // As a finger or a key would: the button takes the focus first.
      node.focus();
      node.click();
    },
    dialogs: () => document.body.children.length,
    /** The device's back button: the top layer goes. */
    async back() {
      app.layers.pop()?.onBack();
      await Promise.resolve();
    },
    async escape() {
      document.dispatch('keydown', { key: 'Escape' });
      await Promise.resolve();
    },
    gateOpen: () => all().some((node) => node.className === 'gate-question'),
    /** Type on the real sum. */
    answer(typed) { typeSum(document, typed); },
    answerRight() {
      ui.answer(solveSum(all().find((node) => node.className === 'gate-sum').textContent));
    },
    /** From the first page, through the sum, into the grown-ups corner, at `part`. */
    enterCorner(part) {
      ui.press('grownups');
      ui.answerRight();
      if (part) ui.press(`tab-${part}`);
    },
  };
  return ui;
}
