/** @file The five rooms: a tab per room and its eight levels. */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { bindTablist } from '../base/focus-manager.js';
import { icon } from '../base/icons.js';
import { nextLevel, roomOfLevel, roomSlots } from './progress.js';

const STATE_KEYS = { done: 'home.levelDone', open: 'home.level', locked: 'home.levelLocked' };

function levelButton({ id, state }, onPlay) {
  const button = el('button', {
    class: `btn home-level is-${state}`, 'data-key': `level-${id}`, 'aria-label': t(STATE_KEYS[state], { n: id }),
  }, [el('span', { text: String(id) })]);
  if (state === 'locked') button.disabled = true;
  else button.addEventListener('click', () => onPlay(id));
  if (state === 'done') button.append(icon('check', 'home'));
  if (state === 'locked') button.append(icon('lock', 'home'));
  return button;
}

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').HomeCallbacks} deps.callbacks
 * @param {HTMLElement} deps.back the button to the start screen
 */
export function createRooms({ callbacks, back }) {
  const { levels, solved } = callbacks.getState();
  const rooms = roomSlots(levels, solved);
  const current = roomOfLevel(nextLevel(levels, solved));

  const panel = el('div', { class: 'home-levels', role: 'tabpanel' });
  const name = el('h2', {});
  function show(room) {
    name.textContent = t(`home.room.${room}`);
    panel.className = `home-levels home-room--${room}`;
    panel.setAttribute('aria-label', name.textContent);
    panel.replaceChildren(...rooms[room - 1].map((slot) => levelButton(slot, callbacks.onPlay)));
  }

  const tabs = rooms.map((slots, i) => {
    const locked = slots.every((slot) => slot.state === 'locked');
    return el('button', {
      class: `btn home-tab home-room--${i + 1}${locked ? ' is-locked' : ''}`,
      'data-key': `room-${i + 1}`, role: 'tab', 'aria-label': t(`home.room.${i + 1}`), 'aria-selected': String(i + 1 === current),
    }, [icon(`room${i + 1}`, 'home')]);
  });
  const list = el('div', { class: 'home-tabs', role: 'tablist', 'aria-label': t('home.rooms') }, tabs);
  show(current);
  bindTablist(list, { activeClass: 'is-current', onSelect: (tab) => show(tabs.indexOf(tab) + 1) });

  const node = el('main', { class: 'home home--rooms' }, [
    el('header', { class: 'home-head' }, [back, el('h1', { text: t('home.rooms') })]),
    list,
    name,
    panel,
  ]);
  return { node, focus: tabs[current - 1] };
}
