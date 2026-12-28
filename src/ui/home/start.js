/**
 * @file The start screen: Pip in his corner of the room the child is in, the
 * name, one large Play button and the small ones. The top row is the same as in Pip's Pocket Forts: the language, then
 * sound and settings. Until it is answered, the sound button asks about sound.
 * After a tidied room it is evening here until Play is tapped.
 */

import { getLocale, t } from '../../i18n/index.js';
import { LOCALES } from '../../i18n/locale-list.js';
import { wordmark } from '../base/brand.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { visitOf } from '../../shared/campaign.js';
import { nextLevel } from './progress.js';
import { waySign } from './way-sign.js';

const labelled = (drawing, key) => [icon(drawing, 'home'), el('span', { text: t(key) })];

/** @param {{ id: number, room: number }} level the level that Play opens */
const playText = (level) => el('span', { class: 'home-play-text' }, [
  el('span', { text: t('home.play') }),
  ...(level ? [el('span', { class: 'home-play-level' }, [
    icon(/** @type {import('../base/icons.js').IconName} */ (`room${level.room}`), 'home'),
    el('span', { text: t('home.level', { n: level.id }) }),
  ])] : []),
]);

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').HomeCallbacks} deps.callbacks
 * @param {(name: 'rooms'|'shelf') => void} deps.go
 */
export function createStart({ callbacks, go }) {
  const { levels, solved, updateReady, evening } = callbacks.getState();
  const next = nextLevel(levels, solved);
  // With every level solved there is no next one: the child picks.
  const allDone = levels.every((level) => solved.includes(level.id));
  // Behind Pip: the room of the next level, or of the last one when all are solved.
  const here = allDone ? levels.at(-1) : levels.find((level) => level.id === next);
  const { room } = here;
  const behind = { number: room, visit: visitOf(here.id), evening: Boolean(evening) };

  const play = el('button', {
    class: 'btn btn--primary home-play', 'data-key': 'play', onClick: () => (allDone ? go('rooms') : callbacks.onPlay(next)),
  }, [
    icon(allDone ? 'rooms' : 'play', 'home'),
    playText(allDone ? null : levels.find((level) => level.id === next)),
  ]);
  const place = (name) => el('button', {
    class: `btn home-go home-go--${name}`, 'data-key': name, onClick: () => go(name),
  }, name === 'rooms' ? [waySign(), el('span', { text: t('home.rooms') })] : labelled(name, `home.${name}`));
  const places = { rooms: place('rooms'), shelf: place('shelf') };

  // The language in its own name, so that it is found by someone who reads no other.
  const language = LOCALES.find((locale) => locale.id === getLocale())?.name ?? '';
  const globe = el('button', {
    class: 'btn home-lang', 'data-key': 'language',
    'aria-label': `${t('home.language')}: ${language}`, onClick: callbacks.onLanguage,
  }, [icon('globe', 'home'), el('span', { class: 'home-lang-name', text: language })]);

  const sound = el('button', { class: 'btn home-sound', 'data-key': 'sound' });
  function syncSound() {
    const { muted, soundChosen } = callbacks.getState();
    const asking = !soundChosen;
    sound.classList.toggle('is-asking', asking);
    if (asking) {
      sound.removeAttribute('aria-pressed');
      sound.removeAttribute('aria-label');
      sound.replaceChildren(...labelled('soundOn', 'home.askSound'));
    } else {
      // A switch keeps its name; the drawing and `aria-pressed` show how it stands.
      sound.setAttribute('aria-pressed', String(!muted));
      sound.setAttribute('aria-label', t('home.soundOn'));
      sound.replaceChildren(icon(muted ? 'soundOff' : 'soundOn', 'home'));
    }
  }
  sound.addEventListener('click', () => {
    const { muted, soundChosen } = callbacks.getState();
    // A tap on the question is a yes.
    callbacks.onSound(soundChosen ? !muted : false);
    syncSound();
  });
  syncSound();

  const settings = el('button', {
    class: 'btn', 'data-key': 'settings', 'aria-label': t('home.settings'), onClick: callbacks.onSettings,
  }, [icon('settings', 'home')]);

  const actions = [play, el('div', { class: 'home-places' }, [places.rooms, places.shelf])];
  if (updateReady) {
    actions.push(el('button', { class: 'btn btn--small home-update', 'data-key': 'update', onClick: callbacks.onUpdate },
      labelled('restart', 'home.update')));
  }

  const stage = el('div', { class: 'home-stage' });
  const open = el('div', { class: 'home-open', 'aria-hidden': 'true' });
  const node = el('main', { class: `home home--start home-room--${room}${evening ? ' home--evening' : ''}` }, [
    open,
    el('div', { class: 'home-top' }, [globe, el('div', { class: 'home-tools' }, [sound, settings])]),
    // The name is drawn, the same on every device; its words are for a screen reader.
    el('h1', { class: 'home-title' }, [
      el('span', { class: 'brand-words', text: t('home.title') }),
      el('span', { class: 'wordmark' }, wordmark()),
    ]),
    stage,
    el('div', { class: 'home-actions' }, actions),
  ]);
  return { node, stage, open, behind, focus: { play, ...places }, syncSound };
}
