/**
 * @file The settings a child may change, in the order of Pip's Pocket Forts:
 * sound and voice, playing comfortably, language, and the way to the grown-ups
 * corner. Nothing here changes a rule or sends data.
 */

import { getLocale, t } from '../../i18n/index.js';
import { LOCALES } from '../../i18n/locale-list.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { endonym } from './language.js';
import { button, toggle } from './parts.js';
import { childSwitches } from './switches.js';

/**
 * A row that leads to another page.
 *
 * @param {{ key: string, drawing: import('../base/icons.js').IconName, label: Node[], onClick(): void,
 *           className?: string, arrow?: boolean }} options
 */
function row({ key, drawing, label, onClick, className = '', arrow = true }) {
  return button({
    key,
    className: `settings-row ${className}`.trim(),
    'aria-haspopup': 'true',
    onClick,
    children: [
      icon(drawing, 'settings'),
      el('span', { class: 'settings-row-label' }, label),
      ...(arrow ? [icon('chevronNext', 'settings', 'settings-arrow')] : []),
    ],
  });
}

const group = (name, title, children) => el('section', { class: `settings-group settings-group--${name}` }, [
  el('h3', { text: title }),
  ...children,
]);

/**
 * @param {{ save(): Object, change(patch: Object): void, hasVoice(): boolean,
 *           openVolume(): void, openLanguages(): void, openGrownups(): void }} screen
 * @returns {HTMLElement[]}
 */
export function childView(screen) {
  const current = LOCALES.find((locale) => locale.id === getLocale());
  const switches = childSwitches(screen);
  const tile = (name) => toggle(switches[name]);
  const read = tile('readAloud');
  const voice = screen.hasVoice();
  if (!voice) read.setAttribute('aria-describedby', 'settings-no-voice');

  return [
    group('sound', t('settings.soundGroup'), [
      el('div', { class: 'settings-grid' }, [
        tile('sound'),
        read,
      ]),
      ...(voice ? [] : [el('p', { class: 'settings-help', id: 'settings-no-voice', text: t('settings.noVoice') })]),
      row({ key: 'volume', drawing: 'sliders', label: [el('span', { text: t('settings.volume') })], onClick: screen.openVolume }),
    ]),
    group('comfort', t('settings.comfortGroup'), [
      el('div', { class: 'settings-grid' }, [tile('calm'), tile('leftHanded')]),
    ]),
    row({
      key: 'language',
      drawing: 'globe',
      label: [el('small', { text: t('settings.language') }), endonym(current, '')],
      onClick: screen.openLanguages,
    }),
    row({
      key: 'grownups',
      drawing: 'lock',
      className: 'settings-grownups',
      arrow: false,
      label: [el('span', { text: t('base.grownups') }), el('small', { text: t('settings.cornerHint') })],
      onClick: screen.openGrownups,
    }),
  ];
}
