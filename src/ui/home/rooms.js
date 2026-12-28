/**
 * @file The rooms screen: Pip's house, cut open like a doll's house. Every set of
 * levels is a storey with the room it is played in, the first at the bottom, and a
 * wooden toy track climbs from one to the next. A room that can be played has a
 * stop on the track, with Pip beside the one where the child is; in the rooms
 * above, the light is still off. A tap on a stop shows the levels of that room.
 */

import 'pips-engine/ui/walk/walk.css';
import './places/places.css';
import './house.css';
import { t } from '../../i18n/index.js';
import { LEVELS_PER_SET, SETS, levelAt, roomOfSet } from '../../shared/campaign.js';
import { keyEmblem } from '../base/brand.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { matName, miniMat } from '../base/mini-mat.js';
import { toyPicture } from '../base/toy-picture.js';
import { STOP_DOWN, holeAcross, roof, stopAcross, track, trackIn } from './house-art.js';
import { chooseMats, setOfLevel, setSlots } from './progress.js';
import { setName } from './set-name.js';

/** Making mats of your own opens once this level is solved (docs/fun-plan.md, F6b). */
const MATS_AFTER = 8;
/** The pictures of the rooms by number (tools/map-scenes.js). */
const PICTURES = ['playroom', 'bathroom', 'kitchen', 'garden', 'attic', 'pond', 'clockmaker', 'toyshop', 'bedroom', 'fairground'];
/** The light of a room that comes back. */
const HOURS = { 2: 'is-evening', 3: 'is-morning' };

const STATE_KEYS = { done: 'home.levelDone', locked: 'home.levelLocked' };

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

/** "57–64", the same in every language and direction. */
const range = (set) => `${levelAt(set, 0)}–${levelAt(set, LEVELS_PER_SET - 1)}`;
/** The classes that give a page or a storey the picture and the light of its room. */
const roomClass = (set) => `walk-at--${PICTURES[roomOfSet(set) - 1]} ${HOURS[SETS[set - 1].light] ?? ''}`.trim();
const at = (node, x) => {
  node.style.left = `${x}%`;
  return node;
};

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').HomeCallbacks} deps.callbacks
 * @param {HTMLElement} deps.back the button to the start screen
 */
export function createRooms({ callbacks, back }) {
  const { levels, solved, shelf } = callbacks.getState();
  const sets = setSlots(levels, solved);
  const next = chooseMats(levels, solved).next;
  const tidy = (set) => sets[set - 1].every((slot) => slot.state === 'done');
  const reached = (set) => sets[set - 1].some((slot) => slot.state !== 'locked');
  /** Where Pip is: in the room of Next, or in the last one when everything is solved. */
  const here = next === null ? sets.length : setOfLevel(levels, next);

  const title = el('h1', { text: t('home.rooms') });
  // From level 8 on, without any announcement: the way to mats of your own.
  const mats = solved.includes(MATS_AFTER) && el('button', {
    class: 'btn home-mats', 'data-key': 'mats', 'aria-label': t('home.mats'), onClick: callbacks.onMats,
  }, [icon('mats', 'home')]);
  const node = el('main', { class: 'home home--rooms' }, [
    el('header', { class: `home-head${mats ? ' home-head--mats' : ''}` }, [back, title, ...(mats ? [mats] : [])]),
  ]);
  /** @type {HTMLElement} the house, or one room of it */
  let body;
  /** The set whose room is open, and what takes it off the device's back button. */
  let open = null;
  let leaveRoom = null;

  /** A tidied room shows the toy that it gave, another one its sign. */
  function stop(set) {
    const done = tidy(set);
    const toy = done && shelf?.rooms.find((one) => one.set === set);
    const drawing = toy ? toyPicture(toy) : icon(/** @type {import('../base/icons.js').IconName} */ (`room${roomOfSet(set)}`), 'home');
    const name = `${range(set)}, ${setName(set)}`;
    return el('button', {
      class: `btn home-stop${done ? ' is-done' : ''}${set === here ? ' is-here' : ''}`, 'data-key': `room-${set}`,
      // It begins with the numbers one sees, so that somebody who speaks to the device can name it.
      'aria-label': done ? `${name}, ${t('home.levelDone', { n: range(set) })}` : name,
      onClick: () => {
        callbacks.onSfx('button');
        showRoom(set);
      },
    }, [drawing, el('span', { class: 'home-range', dir: 'ltr', text: range(set) }), ...(done ? [icon('check', 'home')] : [])]);
  }

  function storey(set) {
    const i = set - 1;
    const last = set === sets.length;
    const parts = [
      el('div', { class: 'home-beam' }, last ? [] : [at(el('span', { class: 'home-hole' }), holeAcross(i))]),
      track(i, { before: tidy(Math.max(1, set - 1)), after: tidy(set), last }),
    ];
    if (reached(set)) {
      const x = stopAcross(i);
      const spot = at(el('div', { class: 'home-spot' }, [stop(set)]), x);
      spot.style.top = `${STOP_DOWN}%`;
      parts.push(spot);
      if (set === here) {
        // On the side with the most room.
        const pip = at(el('span', { class: `home-pip home-pip--${x > 50 ? 'left' : 'right'} walk-pip`, 'aria-hidden': 'true' }), x);
        pip.style.top = `${STOP_DOWN}%`;
        parts.push(pip);
      }
    }
    return el('section', {
      class: `home-storey ${roomClass(set)}${reached(set) ? '' : ' is-dark'}`, 'aria-label': setName(set),
    }, parts);
  }

  const house = () => el('div', { class: 'home-field' }, [el('div', { class: 'home-house' }, [
    el('div', { class: 'home-lawn' }, [trackIn(tidy(1))]),
    ...sets.map((_, i) => storey(i + 1)),
    roof(),
    keyEmblem(),
  ])]);

  const room = (set) => el('div', { class: `home-field home-inside ${roomClass(set)}` }, [
    el('div', { class: 'home-levels' }, sets[set - 1].map((slot) => levelButton(slot, levels.find((level) => level.id === slot.id), callbacks.onPlay))),
  ]);

  function put(page) {
    body?.remove();
    body = page;
    node.append(body);
  }

  /** Bring the stop of a set into view. */
  function look(set) {
    const button = /** @type {HTMLElement | null} */ (body.querySelector(`[data-key="room-${set}"]`));
    button?.scrollIntoView?.({ block: 'center' });
    return button ?? back;
  }

  function showRoom(set) {
    open = set;
    title.textContent = setName(set);
    title.className = 'is-long';
    put(room(set));
    leaveRoom = callbacks.onLayer('room', () => {
      leaveRoom = null;
      closeRoom();
    });
    back.focus();
  }

  function closeRoom() {
    leaveRoom?.();
    leaveRoom = null;
    const left = open;
    open = null;
    title.textContent = t('home.rooms');
    title.className = '';
    put(house());
    look(left).focus();
  }

  put(house());
  return {
    node,
    /** Call once the node is on the page. @returns {HTMLElement} what to focus */
    draw: () => look(here),
    /** The back button: from a room to the house. @returns {boolean} whether it did */
    back() {
      if (open === null) return false;
      closeRoom();
      return true;
    },
    close() {
      leaveRoom?.();
      leaveRoom = null;
    },
  };
}
