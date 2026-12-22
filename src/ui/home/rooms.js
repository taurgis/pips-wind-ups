/** @file The rooms screen: a tab per set of levels, with the room it is played in. */

import { t } from '../../i18n/index.js';
import { roomOfSet } from '../../shared/campaign.js';
import { el } from '../base/dom.js';
import { bindTablist } from '../base/focus-manager.js';
import { icon } from '../base/icons.js';
import { matName, miniMat } from '../base/mini-mat.js';
import { nextLevel, setOfLevel, setSlots } from './progress.js';

const STATE_KEYS = { done: 'home.levelDone', locked: 'home.levelLocked' };

/** An open level shows its mat in small, with its dots; `level` is its data. */
function levelButton({ id, state }, level, onPlay) {
  const button = el('button', {
    class: `btn home-level is-${state}`, 'data-key': `level-${id}`,
    'aria-label': state === 'open' ? matName(level) : t(STATE_KEYS[state], { n: id }),
  }, [el('span', { text: String(id) })]);
  if (state === 'open') button.append(miniMat(level));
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
  const sets = setSlots(levels, solved);
  const current = setOfLevel(nextLevel(levels, solved));

  const panel = el('div', { class: 'home-levels', role: 'tabpanel' });
  const name = el('h2', {});
  function show(set) {
    const room = roomOfSet(set);
    name.textContent = t(`home.room.${room}`);
    panel.className = `home-levels home-room--${room}`;
    panel.setAttribute('aria-label', name.textContent);
    panel.replaceChildren(...sets[set - 1].map((slot) => levelButton(slot, levels.find((level) => level.id === slot.id), callbacks.onPlay)));
  }

  const tabs = sets.map((slots, i) => {
    const room = roomOfSet(i + 1);
    const locked = slots.every((slot) => slot.state === 'locked');
    return el('button', {
      class: `btn home-tab home-room--${room}${locked ? ' is-locked' : ''}`,
      'data-key': `room-${i + 1}`, role: 'tab', 'aria-label': t(`home.room.${room}`), 'aria-selected': String(i + 1 === current),
    }, [icon(`room${room}`, 'home')]);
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
