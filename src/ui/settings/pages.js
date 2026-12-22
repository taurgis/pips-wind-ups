/**
 * @file The pages inside the grown-ups corner: copy, restore, start again,
 * installing on an iPhone or iPad, and the licences. Text to copy or paste sits in a one-line field, so that the card
 * stays the only thing that scrolls.
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { button, help } from './parts.js';

const NOTICES = './THIRD_PARTY_NOTICES.txt';

const status = () => el('p', { class: 'settings-status', role: 'status' });

const field = (label, attributes = {}) => el('input', {
  class: 'settings-field', type: 'text', 'aria-label': label, autocomplete: 'off', autocapitalize: 'off',
  spellcheck: 'false', dir: 'ltr', ...attributes,
});

/** @param {{ exportSave(): string }} screen */
function backup(screen) {
  const text = field(t('settings.backupTitle'), { readonly: '' });
  text.value = screen.exportSave();
  const said = status();
  const failed = () => {
    text.focus();
    text.select?.();
    said.textContent = t('settings.copyFailed');
  };
  return [
    help(t('settings.backupHelp')),
    text,
    button({
      key: 'copy',
      text: t('settings.copy'),
      className: 'btn--primary',
      onClick: () => {
        const clipboard = window.navigator?.clipboard;
        if (!clipboard) return failed();
        return clipboard.writeText(text.value).then(() => {
          said.textContent = t('settings.copied');
        }, failed);
      },
    }),
    said,
  ];
}

const REFUSED = { invalid: 'settings.restoreFailed', storage_failed: 'settings.importStorageFailed' };

/** @param {{ importSave(text: string): string, done(note: string): void }} screen */
function restore(screen) {
  const text = field(t('settings.restoreField'));
  const said = status();
  return [
    help(t('settings.restoreHelp')),
    text,
    button({
      key: 'restore-now',
      text: t('settings.restoreNow'),
      className: 'btn--primary',
      onClick: () => {
        const result = screen.importSave(String(text.value ?? '').trim());
        if (result === 'ok') screen.done('restored');
        else said.textContent = t(REFUSED[result]);
      },
    }),
    said,
  ];
}

/** @param {{ reset(): void, up(): void, done(note: string): void }} screen */
function reset(screen) {
  return [
    help(t('settings.resetQuestion')),
    button({ key: 'reset-no', text: t('settings.resetNo'), className: 'btn--primary', onClick: screen.up }),
    button({
      key: 'reset-yes',
      text: t('settings.resetYes'),
      className: 'settings-danger',
      onClick: () => {
        screen.reset();
        screen.done('resetDone');
      },
    }),
  ];
}

/** The full texts ship with the game and are cached with it: no link leads out. */
function licenses() {
  const text = el('pre', { class: 'settings-licenses', lang: 'en', dir: 'ltr', text: t('settings.loading') });
  window.fetch(NOTICES)
    .then((response) => {
      if (!response.ok) throw new Error(`${response.status}`);
      return response.text();
    })
    .then((body) => {
      text.textContent = body;
    })
    .catch(() => {
      text.textContent = t('settings.licensesFailed');
    });
  return [text];
}

const step = (number, title, text) => el('li', { class: 'settings-step' }, [
  el('span', { class: 'settings-step-number', 'aria-hidden': 'true', text: String(number) }),
  el('div', {}, [el('h3', { text: t(title) }), help(t(text))]),
]);

/**
 * iOS has no question of its own: these are the steps, in the words of Pip's
 * Pocket Forts. The installed app starts empty, so they name the backup.
 *
 * @param {{ up(): void }} screen
 */
function installSteps(screen) {
  return [
    help(t('settings.installSubtitle')),
    el('ol', { class: 'settings-steps' }, [
      step(1, 'settings.installStep1', 'settings.installStep1Text'),
      step(2, 'settings.installStep2', 'settings.installStep2Text'),
    ]),
    el('p', { class: 'settings-keep', text: t('settings.installKeep') }),
    button({ key: 'install-done', text: t('settings.installDone'), className: 'btn--primary', onClick: screen.up }),
  ];
}

export const PAGES = {
  install: { title: 'settings.installTitle', view: installSteps },
  backup: { title: 'settings.backupTitle', view: backup },
  restore: { title: 'settings.restoreTitle', view: restore },
  reset: { title: 'settings.reset', view: reset },
  licenses: { title: 'settings.licenses', view: licenses },
};
