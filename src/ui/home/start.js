/** @file The start screen: Pip, the name, one large Play button and the small ones. */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { nextLevel } from './progress.js';

const labelled = (drawing, key) => [icon(drawing, 'home'), el('span', { text: t(key) })];

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').HomeCallbacks} deps.callbacks
 * @param {(name: 'rooms'|'shelf') => void} deps.go
 */
export function createStart({ callbacks, go }) {
  const { levels, solved, updateReady } = callbacks.getState();
  const next = nextLevel(levels, solved);
  // With every level solved there is no next one: the child picks.
  const allDone = levels.every((level) => solved.includes(level.id));

  const play = el('button', {
    class: 'btn btn--primary home-play', 'data-key': 'play', onClick: () => (allDone ? go('rooms') : callbacks.onPlay(next)),
  }, labelled('play', 'home.play'));
  const place = (name) => el('button', {
    class: `btn home-place home-place--${name}`, 'data-key': name, onClick: () => go(name),
  }, labelled(name, `home.${name}`));
  const places = { rooms: place('rooms'), shelf: place('shelf') };

  const sound = el('button', { class: 'btn btn--small home-sound', 'data-key': 'sound' });
  function syncSound() {
    const { muted } = callbacks.getState();
    sound.replaceChildren(...labelled(muted ? 'soundOff' : 'soundOn', muted ? 'home.soundOn' : 'home.soundOff'));
  }
  sound.addEventListener('click', () => {
    callbacks.onSound(!callbacks.getState().muted);
    syncSound();
  });
  syncSound();

  const row = [sound, el('button', { class: 'btn btn--small', 'data-key': 'settings', onClick: callbacks.onSettings },
    labelled('settings', 'home.settings'))];
  if (updateReady) {
    row.push(el('button', { class: 'btn btn--small', 'data-key': 'update', onClick: callbacks.onUpdate },
      labelled('restart', 'home.update')));
  }

  const stage = el('div', { class: 'home-stage' });
  const node = el('main', { class: 'home home--start' }, [
    el('h1', { text: t('home.title') }),
    stage,
    el('div', { class: 'home-actions' }, [
      play,
      el('div', { class: 'home-places' }, [places.rooms, places.shelf]),
      el('div', { class: 'home-row' }, row),
    ]),
  ]);
  return { node, stage, focus: { play, ...places }, syncSound };
}
