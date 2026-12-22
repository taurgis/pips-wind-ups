/** @file The game: how much the picture asks of the device. */

import { t } from '../../i18n/index.js';
import { QUALITY_CHOICES } from '../../shared/settings.js';
import { choices, help, subheading } from './parts.js';

const QUALITY_TEXTS = { auto: 'qualityAuto', high: 'qualityHigh', balanced: 'qualityBalanced', saver: 'qualitySaver' };

/** @param {{ save(): Object, change(patch: Object): void }} screen */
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
  ];
}
