/**
 * @file The grown-ups corner: play time, breaks, picture, crash reports, the
 * save and what the game is. `index.js` shows it only after the sum in words.
 */

import { t } from '../../i18n/index.js';
import { BREAK_CHOICES, EXTRA_MINUTES, LIMIT_CHOICES, limitReached, minutesToday } from '../../shared/play-time.js';
import { QUALITY_CHOICES } from '../../shared/settings.js';
import { el } from '../base/dom.js';
import { button, choices, help, section, toggle } from './parts.js';

const QUALITY_TEXTS = { auto: 'qualityAuto', high: 'qualityHigh', balanced: 'qualityBalanced', saver: 'qualitySaver' };

/** Opened from the home screen, where Safari keeps the progress by its own count. */
const installed = () => Boolean(window.navigator?.standalone
  || window.matchMedia?.('(display-mode: standalone)').matches);

const numbers = (values) => values.map((value) => ({ value, text: value ? String(value) : t('settings.off') }));

function playTime(screen) {
  const save = screen.save();
  const minutes = minutesToday(save);
  const usedUp = limitReached(save);
  const setParental = (field) => (value) => screen.change({ parental: { ...screen.save().parental, [field]: value } });
  return [
    section(t('settings.playTime'), [
      choices({
        key: 'limit',
        label: t('settings.playTime'),
        value: save.parental.limitMin,
        options: numbers(LIMIT_CHOICES),
        onPick: setParental('limitMin'),
      }),
      help(t('settings.playTimeHelp')),
      help(t('settings.played', { count: minutes })),
      ...(usedUp ? [
        help(t('settings.usedUp')),
        button({ key: 'extra', text: t('settings.extra', { count: EXTRA_MINUTES }), onClick: screen.extraTime }),
      ] : []),
    ]),
    section(t('settings.breaks'), [
      choices({
        key: 'break',
        label: t('settings.breaks'),
        value: save.parental.breakEvery,
        options: numbers(BREAK_CHOICES),
        onPick: setParental('breakEvery'),
      }),
      help(t('settings.breaksHelp')),
    ]),
  ];
}

function crashReports(screen) {
  const on = Boolean(screen.save().crashReports);
  return section(t('settings.crash'), [
    toggle({
      key: 'crash',
      drawing: 'send',
      label: t('settings.crash'),
      on,
      state: t(on ? 'settings.on' : 'settings.off'),
      // An adult has decided either way, so the question after a crash is not asked.
      onToggle: () => screen.change({ crashReports: !on, crashPromptDismissed: true }),
    }),
    help(t('settings.crashHelp')),
  ]);
}

/**
 * @param {{ save(): Object, change(patch: Object): void, extraTime(): void,
 *           crashAvailable(): boolean, storageWorks(): boolean, open(view: string): void, openReset(): void }} screen
 * @returns {HTMLElement[]}
 */
export function grownupsView(screen) {
  const sends = screen.crashAvailable();
  return [
    ...playTime(screen),
    section(t('settings.quality'), [
      choices({
        key: 'quality',
        label: t('settings.quality'),
        value: screen.save().quality,
        options: QUALITY_CHOICES.map((value) => ({ value, text: t(`settings.${QUALITY_TEXTS[value]}`) })),
        onPick: (quality) => screen.change({ quality }),
        pairs: true,
      }),
      help(t('settings.qualityHelp')),
    ]),
    ...(sends ? [crashReports(screen)] : []),
    section(t('settings.saves'), [
      ...(screen.storageWorks() ? [] : [
        el('p', { class: 'settings-warning', role: 'status', text: t('settings.storageSessionOnly') }),
      ]),
      help(t('settings.savesHelp')),
      el('div', { class: 'settings-pair' }, [
        button({ key: 'backup', text: t('settings.backup'), onClick: () => screen.open('backup') }),
        button({ key: 'restore', text: t('settings.restore'), onClick: () => screen.open('restore') }),
      ]),
      button({ key: 'reset', text: t('settings.reset'), className: 'settings-danger', onClick: screen.openReset }),
    ]),
    section(t('settings.about'), [
      help(t('settings.privacy')),
      ...(sends ? [help(t('settings.privacyCrash'))] : []),
      ...(installed() ? [] : [help(t('settings.install'))]),
      button({ key: 'licenses', text: t('settings.licenses'), onClick: () => screen.open('licenses') }),
    ]),
  ];
}
