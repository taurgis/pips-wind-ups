/** @file Accessibility: the four switches the child has too, each with what it does. */

import { t } from '../../i18n/index.js';
import { help, switchRow } from './parts.js';
import { childSwitches } from './switches.js';

/** @param {Parameters<typeof childSwitches>[0]} screen */
export function accessPart(screen) {
  const { sound, readAloud, calm, leftHanded } = childSwitches(screen);
  return [help(t('settings.accessHelp')), ...[sound, readAloud, calm, leftHanded].map(switchRow)];
}
