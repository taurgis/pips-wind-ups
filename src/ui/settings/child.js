/**
 * @file The settings a child may change: language, sound, calm motion,
 * read-aloud and left-handed buttons. Nothing here changes a rule or sends data.
 */

import { getLocale, t } from '../../i18n/index.js';
import { LOCALES } from '../../i18n/locale-list.js';
import { deviceIsCalm } from '../base/calm.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { endonym } from './language.js';
import { button, toggle } from './parts.js';

/**
 * @param {{ save(): Object, change(patch: Object): void,
 *           openLanguages(): void, openGrownups(): void }} screen
 * @returns {HTMLElement[]}
 */
export function childView(screen) {
  const save = screen.save();
  const current = LOCALES.find((locale) => locale.id === getLocale());
  const state = (on) => t(on ? 'settings.on' : 'settings.off');
  const onOff = (key, drawing, on, patch) => toggle({
    key, drawing, on, state: state(on), label: t(`settings.${key}`), onToggle: () => screen.change(patch),
  });
  const device = deviceIsCalm();
  const calm = device || Boolean(save.calm);

  return [
    button({
      key: 'language',
      className: 'settings-row',
      'aria-haspopup': 'true',
      onClick: screen.openLanguages,
      children: [
        icon('globe', 'settings'),
        el('span', { class: 'settings-row-label' }, [
          el('small', { text: t('settings.language') }),
          endonym(current, ''),
        ]),
        icon('chevronNext', 'settings', 'settings-arrow'),
      ],
    }),
    el('div', { class: 'settings-grid' }, [
      onOff('sound', save.muted ? 'soundOff' : 'soundOn', !save.muted, { muted: !save.muted, soundChosen: true }),
      toggle({
        key: 'calm',
        drawing: 'calm',
        label: t('settings.calm'),
        on: calm,
        state: device ? t('settings.device') : state(calm),
        fixed: device,
        onToggle: () => screen.change({ calm: !save.calm }),
      }),
      onOff('readAloud', 'read', save.readAloud, { readAloud: !save.readAloud }),
      onOff('leftHanded', 'leftHand', save.leftHanded, { leftHanded: !save.leftHanded }),
    ]),
    button({
      key: 'grownups',
      className: 'settings-row settings-grownups',
      onClick: screen.openGrownups,
      children: [icon('lock', 'settings'), el('span', { class: 'settings-row-label', text: t('base.grownups') })],
    }),
  ];
}
