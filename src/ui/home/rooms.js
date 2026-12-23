/**
 * @file The rooms screen: a tab per set of levels, with the room it is played
 * in. It shows one page of five sets at a time; with more than one page, a large
 * arrow leads to the next and the one before. It opens on the page with Next.
 */

import { t } from '../../i18n/index.js';
import { SETS, SETS_PER_PAGE, roomOfSet } from '../../shared/campaign.js';
import { el } from '../base/dom.js';
import { bindTablist } from '../base/focus-manager.js';
import { icon } from '../base/icons.js';
import { matName, miniMat } from '../base/mini-mat.js';
import { nextLevel, setOfLevel, setSlots } from './progress.js';

/** Making mats of your own opens once this level is solved (docs/fun-plan.md, F6b). */
const MATS_AFTER = 8;

const STATE_KEYS = { done: 'home.levelDone', locked: 'home.levelLocked' };

/** A room that comes back has the same name with a number: "Kitchen 2". */
function setName(set) {
  const { light } = SETS[set - 1];
  const name = t(`home.room.${roomOfSet(set)}`);
  return light > 1 ? `${name} ${light}` : name;
}

/** An open level shows its mat in small, with its dots; `level` is its data. */
function levelButton({ id, state }, level, onPlay) {
  const button = el('button', {
    // Three figures need a smaller size on a narrow phone.
    class: `btn home-level is-${state}${id > 99 ? ' home-level--long' : ''}`, 'data-key': `level-${id}`,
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
  const current = setOfLevel(levels, nextLevel(levels, solved));
  const pages = Math.ceil(sets.length / SETS_PER_PAGE);
  const pageOf = (set) => Math.ceil(set / SETS_PER_PAGE);

  const panel = el('div', { class: 'home-levels', role: 'tabpanel' });
  const name = el('h2', {});
  const list = el('div', { class: 'home-tabs', role: 'tablist', 'aria-label': t('home.rooms') });
  let page = 0;
  let tabs = [];
  let tablist = null;

  function show(set) {
    name.textContent = setName(set);
    panel.className = `home-levels home-room--${roomOfSet(set)}`;
    panel.setAttribute('aria-label', name.textContent);
    panel.replaceChildren(...sets[set - 1].map((slot) => levelButton(slot, levels.find((level) => level.id === slot.id), callbacks.onPlay)));
  }

  function tabOf(set) {
    const room = roomOfSet(set);
    const locked = sets[set - 1].every((slot) => slot.state === 'locked');
    return el('button', {
      class: `btn home-tab home-room--${room}${locked ? ' is-locked' : ''}`,
      'data-key': `room-${set}`, role: 'tab', 'aria-label': setName(set), 'aria-selected': 'false',
    }, [icon(/** @type {import('../base/icons.js').IconName} */ (`room${room}`), 'home')]);
  }

  /** The tabs of a page, on the set with Next when it is there, else on its first. */
  function turn(to) {
    page = to;
    const first = (page - 1) * SETS_PER_PAGE + 1;
    const set = pageOf(current) === page ? current : first;
    tabs = Array.from({ length: SETS_PER_PAGE }, (_, i) => tabOf(first + i));
    tabs[set - first].setAttribute('aria-selected', 'true');
    list.replaceChildren(...tabs);
    tablist?.sync(set - first);
    show(set);
  }

  /** One of the two large arrows; where there is no page it keeps its place, unseen. */
  function arrow(step, key, label, drawing) {
    const button = el('button', { class: 'btn home-page', 'data-key': key, 'aria-label': t(label) }, [icon(drawing, 'home')]);
    button.classList.add(`home-page--${step > 0 ? 'next' : 'back'}`);
    button.addEventListener('click', () => {
      turn(page + step);
      mark();
      // The arrow may be gone now: the focus must not be lost.
      if (button.classList.contains('is-off')) tabs.find((tab) => tab.getAttribute('aria-selected') === 'true').focus();
    });
    return button;
  }

  const arrows = pages > 1
    ? [arrow(-1, 'page-back', 'home.pageBack', 'chevronBack'), arrow(1, 'page-next', 'home.pageNext', 'chevronNext')]
    : [];
  function mark() {
    arrows[0]?.classList.toggle('is-off', page === 1);
    arrows[1]?.classList.toggle('is-off', page === pages);
  }

  turn(pageOf(current));
  mark();
  tablist = bindTablist(list, { activeClass: 'is-current', onSelect: (tab) => show(Number(tab.getAttribute('data-key').slice(5))) });

  // From level 8 on, without any announcement: the way to mats of your own.
  const mats = solved.includes(MATS_AFTER) && el('button', {
    class: 'btn home-mats', 'data-key': 'mats', 'aria-label': t('home.mats'), onClick: callbacks.onMats,
  }, [icon('mats', 'home')]);
  const head = [back, el('h1', { text: t('home.rooms') }), ...(mats ? [mats] : [])];

  const node = el('main', { class: 'home home--rooms' }, [
    el('header', { class: `home-head${mats ? ' home-head--mats' : ''}` }, head),
    el('div', { class: `home-nav${pages > 1 ? ' home-nav--paged' : ''}` }, [list, ...arrows.slice(0, 1), name, ...arrows.slice(1)]),
    panel,
  ]);
  return { node, focus: tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') };
}
