/** @file About: crash reports, what is kept private, the privacy page, installing and the licences. */

import { getLocale, t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { button, help, switchRow } from './parts.js';

/** Opened from the home screen, where Safari keeps the progress by its own count. */
const installed = () => Boolean(window.navigator?.standalone
  || window.matchMedia?.('(display-mode: standalone)').matches);

function crashReports(screen) {
  const on = Boolean(screen.save().crashReports);
  // Too long to stand inside the switch.
  return [switchRow({
    key: 'crash',
    drawing: 'send',
    label: t('settings.crash'),
    on,
    state: t(on ? 'settings.on' : 'settings.off'),
    // An adult has decided either way, so the question after a crash is not asked.
    onToggle: () => screen.change({ crashReports: !on, crashPromptDismissed: true }),
  }), help(t('settings.crashHelp'))];
}

/**
 * The whole privacy page, in the language on screen. A new tab, so that the game
 * stays as it was. The language is a hash, not a query: the offline copy of the
 * page must still match.
 */
const privacyLink = () => el('a', {
  class: 'btn settings-link',
  'data-key': 'privacy',
  href: `./privacy.html#${getLocale()}`,
  target: '_blank',
  rel: 'noopener',
}, [el('span', { text: t('settings.privacyLink') })]);

/**
 * @param {{ save(): Object, change(patch: Object): void, crashAvailable(): boolean,
 *           open(view: string): void }} screen
 */
export function aboutPart(screen) {
  const sends = screen.crashAvailable();
  return [
    ...(sends ? crashReports(screen) : []),
    help(t('settings.privacy')),
    ...(sends ? [help(t('settings.privacyCrash'))] : []),
    privacyLink(),
    ...(installed() ? [] : [help(t('settings.install'))]),
    button({ key: 'licenses', text: t('settings.licenses'), onClick: () => screen.open('licenses') }),
  ];
}
