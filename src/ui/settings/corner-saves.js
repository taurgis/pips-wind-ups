/** @file Saves: copy the progress, restore it, and apart from those, start again. */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { button, help, subheading } from './parts.js';

/**
 * @param {{ storageWorks(): boolean, open(view: string): void, openReset(): void }} screen
 */
export function savesPart(screen) {
  return [
    ...(screen.storageWorks() ? [] : [
      el('p', { class: 'settings-warning', role: 'status', text: t('settings.storageSessionOnly') }),
    ]),
    help(t('settings.savesHelp')),
    button({ key: 'backup', text: t('settings.backup'), onClick: () => screen.open('backup') }),
    button({ key: 'restore', text: t('settings.restore'), onClick: () => screen.open('restore') }),
    el('div', { class: 'settings-danger-zone' }, [
      subheading(t('settings.danger')),
      help(t('settings.dangerHelp')),
      help(t('settings.resetQuestion')),
      button({ key: 'reset', text: t('settings.reset'), className: 'settings-danger', onClick: screen.openReset }),
    ]),
  ];
}
