/**
 * @file The game: how much the picture asks of the device, and putting the game
 * on it, in the same place as in Pip's Pocket Forts.
 */

import { t } from '../../i18n/index.js';
import { icon } from '../base/icons.js';
import { el } from '../base/dom.js';
import { QUALITY_CHOICES } from '../../shared/settings.js';
import { button, choices, help, subheading } from './parts.js';

const QUALITY_TEXTS = { auto: 'qualityAuto', high: 'qualityHigh', balanced: 'qualityBalanced', saver: 'qualitySaver' };

const installButton = (onClick) => button({
  key: 'install',
  onClick,
  children: [icon('install', 'settings'), el('span', { text: t('settings.installButton') })],
});

/** What a grown-up can do to get the game on this device. */
const WAYS = {
  prompt: (screen) => [installButton(screen.install)],
  // Safari keeps the progress of a page by its own count, so say why it matters.
  ios: (screen) => [installButton(() => screen.open('install')), help(t('settings.installSafari'))],
  browser: () => [help(t('settings.installMenu'))],
  installed: () => [],
};

/** @param {Parameters<typeof gamePart>[0]} screen */
function appOnDevice(screen) {
  const does = WAYS[screen.installWay()](screen);
  const ready = screen.offlineReady() ? [help(t('settings.offlineReady'))] : [];
  if (!does.length && !ready.length) return [];
  return [subheading(t('settings.installApp')), ...does, ...ready];
}

/**
 * @param {{ save(): Object, change(patch: Object): void, installWay(): import('../../contracts.js').InstallWay,
 *           offlineReady(): boolean, install(): void, open(view: string): void }} screen
 */
export function gamePart(screen) {
  return [
    subheading(t('settings.quality')),
    choices({
      key: 'quality',
      label: t('settings.quality'),
      value: screen.save().quality,
      options: QUALITY_CHOICES.map((value) => ({ value, text: t(`settings.${QUALITY_TEXTS[value]}`) })),
      onPick: (quality) => screen.change({ quality }),
      pairs: true,
    }),
    help(t('settings.qualityHelp')),
    ...appOnDevice(screen),
  ];
}
