/**
 * @file The four switches a child may change, as the first settings page and the
 * accessibility part of the grown-ups corner both show them.
 */

import { t } from '../../i18n/index.js';
import { deviceIsCalm } from '../base/calm.js';

/**
 * @param {{ save(): Object, change(patch: Object): void, hasVoice(): boolean }} screen
 * @returns {Record<'sound'|'readAloud'|'calm'|'leftHanded', { key: string,
 *   drawing: import('../base/icons.js').IconName, label: string, on: boolean, state: string,
 *   fixed: boolean, help: string, onToggle(): void }>} `fixed` cannot be changed here
 */
export function childSwitches(screen) {
  const save = screen.save();
  /** @type {(key: string, drawing: import('../base/icons.js').IconName, on: boolean, patch: object,
   *          more?: { fixed?: boolean, state?: string, help?: string }) => any} */
  const make = (key, drawing, on, patch, { fixed = false, state, help = `settings.${key}Help` } = {}) => ({
    key, drawing, on, fixed, help: t(help), label: t(`settings.${key}`),
    state: t(state ?? (on ? 'settings.on' : 'settings.off')),
    onToggle: () => screen.change(patch),
  });
  const device = deviceIsCalm();
  // Without a voice of its own for this language the device cannot read, whatever the switch says.
  const voice = screen.hasVoice();
  return {
    sound: make('sound', save.muted ? 'soundOff' : 'soundOn', !save.muted, { muted: !save.muted, soundChosen: true }),
    readAloud: make('readAloud', 'read', voice && save.readAloud, { readAloud: !save.readAloud },
      voice ? {} : { fixed: true, help: 'settings.noVoice' }),
    calm: make('calm', 'calm', device || Boolean(save.calm), { calm: !save.calm },
      device ? { fixed: true, state: 'settings.device' } : {}),
    leftHanded: make('leftHanded', 'leftHand', Boolean(save.leftHanded), { leftHanded: !save.leftHanded },
      { help: 'settings.leftHandHelp' }),
  };
}
