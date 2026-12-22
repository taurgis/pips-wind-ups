/**
 * @file What the card says about resting. A break is a nudge: a stretch and some
 * water, and playing goes on. A used-up day is "Pip is tired", with a grown-up's
 * way to more time.
 */

import { t } from '../../i18n/index.js';
import { EXTRA_MINUTES } from '../../shared/play-time.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';

/**
 * The drawing tells the two apart for a child who cannot read. Where the device
 * can read aloud, a tap on the line does it, as on the line of an achievement.
 *
 * @param {'limit'|'break'} rest
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 */
export function createRest(rest, callbacks) {
  const text = t(rest === 'limit' ? 'play.tired' : 'play.restBreak');
  const row = [icon(rest === 'limit' ? 'moon' : 'water', 'play'), el('span', { text })];
  const look = `play-rest play-rest--${rest}`;
  if (!callbacks.canReadAloud()) return el('p', { class: look }, row);
  return el('button', {
    class: `${look} play-line--read`, 'data-key': 'read-aloud', title: t('play.readAloud'),
    onClick: () => callbacks.onReadAloud(text),
  }, [...row, icon('soundOn', 'play')]);
}

/** After the sum: what the grown-up just did. */
export function createAdded() {
  return el('p', { class: 'play-added', text: t('base.rest.added', { count: EXTRA_MINUTES }) });
}

/** @param {() => void} onClick asks the sum */
export function createMoreTime(onClick) {
  return el('button', { class: 'btn btn--small play-more', 'data-key': 'more-time', onClick }, [
    icon('lock', 'play'), el('span', { text: t('base.rest.more') }),
  ]);
}
