/**
 * @file The start screen: Pip in his corner of the room the child is in, the
 * name, one large Play button and the small ones. The top row is the same as in Pip's Pocket Forts: the language, then
 * sound and settings. Until it is answered, the sound button asks about sound.
 * After a tidied room it is evening here until Play is tapped.
 */

import {
  languageButton, placeButton, playButton, playLine, settingsButton, soundButton, titleOf, topRow,
} from 'pips-engine/ui/home/parts.js';
import { updateBanner } from 'pips-engine/ui/update/index.js';
import { t } from '../../i18n/index.js';
import { visitOf } from '../../shared/campaign.js';
import { wordmark } from '../base/brand.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { nextLevel } from './progress.js';
import { waySign } from './way-sign.js';

/** @param {{ id: number, room: number }} level the level that Play opens */
const playsTo = (level) => playLine(
  icon(/** @type {import('../base/icons.js').IconName} */ (`room${level.room}`), 'home'),
  el('span', { text: t('home.level', { n: level.id }) }),
);
/**
 * @param {Object} deps
 * @param {import('../../contracts.js').HomeCallbacks} deps.callbacks
 * @param {(name: 'rooms'|'shelf') => void} deps.go
 */
export function createStart({ callbacks, go }) {
  const { levels, solved, updateReady, evening, quality } = callbacks.getState();
  const next = nextLevel(levels, solved);
  // With every level solved there is no next one: the child picks.
  const allDone = levels.every((level) => solved.includes(level.id));
  // Behind Pip: the room of the next level, or of the last one when all are solved.
  const here = allDone ? levels.at(-1) : levels.find((level) => level.id === next);
  const { room } = here;
  const behind = { number: room, visit: visitOf(here.id), evening: Boolean(evening) };

  const play = playButton({
    sign: icon(allDone ? 'rooms' : 'play', 'home'),
    words: allDone ? null : playsTo(levels.find((level) => level.id === next)),
    onClick: () => (allDone ? go('rooms') : callbacks.onPlay(next)),
  });
  const place = (name, sign) => placeButton(name, sign, t(`home.${name}`), () => go(name), { kind: 'go' });
  const places = { rooms: place('rooms', waySign()), shelf: place('shelf', icon('shelf', 'home')) };
  const sound = soundButton(callbacks, { hello: false });

  const stage = el('div', { class: 'home-stage' });
  const open = el('div', { class: 'home-open', 'aria-hidden': 'true' });
  const node = el('main', { class: `home home--start home-room--${room}${evening ? ' home--evening' : ''}` }, [
    open,
    topRow(languageButton(callbacks.onLanguage), sound.node, settingsButton(callbacks.onSettings)),
    // The name is drawn, the same on every device; its words are for a screen reader.
    titleOf({ mark: el('span', { class: 'wordmark' }, wordmark()), words: t('home.title'), dir: null }),
    stage,
    el('div', { class: 'home-actions' }, [play, el('div', { class: 'home-places' }, [places.rooms, places.shelf])]),
    ...(updateReady ? [updateBanner({ onUpdate: () => callbacks.onUpdate() })] : []),
  ]);
  return { node, stage, open, behind, quality, focus: { play, ...places }, syncSound: sound.sync };
}
