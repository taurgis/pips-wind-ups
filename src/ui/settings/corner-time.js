/** @file Play time: the limit per day and the break reminder. */

import { t } from '../../i18n/index.js';
import { BREAK_CHOICES, EXTRA_MINUTES, LIMIT_CHOICES, limitReached, minutesToday } from '../../shared/play-time.js';
import { button, choices, help, subheading } from './parts.js';

/** @param {{ save(): Object, change(patch: Object): void, extraTime(): void }} screen */
export function timePart(screen) {
  const save = screen.save();
  const setParental = (field) => (value) => screen.change({ parental: { ...screen.save().parental, [field]: value } });
  const pick = (key, label, field, values, text) => choices({
    key,
    label,
    value: save.parental[field],
    options: values.map((value) => ({ value, text: value ? text(value) : t('settings.off') })),
    onPick: setParental(field),
  });
  return [
    subheading(t('settings.limit')),
    pick('limit', t('settings.limit'), 'limitMin', LIMIT_CHOICES, (count) => t('settings.minutes', { count })),
    help(t('settings.playTimeHelp')),
    help(t('settings.played', { count: minutesToday(save) })),
    ...(limitReached(save) ? [
      help(t('settings.usedUp')),
      button({ key: 'extra', text: t('settings.extra', { count: EXTRA_MINUTES }), onClick: screen.extraTime }),
    ] : []),
    subheading(t('settings.breakEvery')),
    // What the numbers count: the choices are bare numbers.
    help(t('settings.breaks')),
    pick('break', t('settings.breakEvery'), 'breakEvery', BREAK_CHOICES, String),
    help(t('settings.breaksHelp')),
  ];
}
