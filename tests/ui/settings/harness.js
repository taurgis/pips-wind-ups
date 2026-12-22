/** The settings dialog on the fake browser, with callbacks that note what was asked. */
import { setLocale } from '../../../src/i18n/index.js';
import { createSettings } from '../../../src/ui/settings/index.js';
import { installDom } from './fake-dom.js';

export const freshSave = () => ({
  solved: [1, 2], muted: true, soundChosen: false, volumes: { master: 1, music: 0.6, sfx: 0.8 },
  locale: 'en', localeChosen: false, quality: 'auto', calm: false, readAloud: true, leftHanded: false,
  parental: { limitMin: 0, breakEvery: 0 }, playToday: { day: '', seconds: 0, bonus: 0, levels: 0, sinceBreak: 0 },
  crashReports: false, crashPromptDismissed: false,
});

export function setUp({ save = freshSave(), crash = true, locale = 'en', dom = {}, imports = true } = {}) {
  const document = installDom(dom);
  setLocale(locale);
  const app = { save, changes: [], layers: [], closed: 0, resets: 0, extra: 0 };
  const settings = createSettings(document.body, {
    getSave: () => app.save,
    onChange(patch) {
      app.changes.push(patch);
      app.save = { ...app.save, ...patch };
      if (patch.locale) setLocale(patch.locale);
    },
    onReset() { app.resets += 1; },
    onExport: () => 'the copy',
    onImport: (text) => imports && text === 'the copy',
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
    /** Answer the real sum. With `Math.random` held at 0.9 it is "type ninety". */
    answer(typed) {
      const input = all().find((node) => node.className === 'gate-input');
      input.value = typed;
      all().find((node) => node.className === 'gate').dispatch('submit');
    },
    /** From the first page, through the sum, into the grown-ups corner. */
    enterCorner() {
      const random = Math.random;
      Math.random = () => 0.9;
      try {
        ui.press('grownups');
        ui.answer('90');
      } finally {
        Math.random = random;
      }
    },
  };
  return ui;
}
