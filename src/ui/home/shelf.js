/**
 * @file The shelf (docs/fun-plan.md, DS4): a cabinet with the toys of tidied
 * rooms, each with the picture of its room on the plank, and one with those of
 * clever moments, each with what the child did beside it. After the last room
 * comes one empty niche with the picture of the room that is next: which room,
 * not which toy. Of clever moments nothing says what else there is. A tap winds a
 * toy up. The toys from before are one step further, behind a button that is only
 * there for a child who has them.
 */

import './shelf.css';
import { t } from '../../i18n/index.js';
import { SETS, roomOfSet } from '../../shared/campaign.js';
import { el, nameToRead } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { sign } from '../base/signs.js';
import { createBefore } from './before.js';
import { createLine } from './shelf-line.js';
import { setName } from './set-name.js';
import { createPlace, createSpots, createStand, createToyStand, createWood } from './toys.js';

/** Rooms on one plank, and the few toys on the button. */
const ROOMS_ACROSS = 5;
const ON_BUTTON = 4;
/** With so few planks of rooms, or so few moments, the toys may be large. */
const FEW_PLANKS = 2;
const FEW_MOMENTS = 5;

const roomPicture = (set) => icon(/** @type {import('../base/icons.js').IconName} */ (`room${roomOfSet(set)}`), 'home');

/** What is on the plank under the toy of a room: its picture, and which visit it was. */
function plateOf(set) {
  const { light } = SETS[set - 1];
  return light > 1 ? [roomPicture(set), el('span', { text: String(light) })] : [roomPicture(set)];
}

/**
 * What a toy's place is called: its line, and the number on its plank, which is said too.
 * @param {import('../../contracts.js').ShelfToy} toy
 */
function placeName({ line, set }) {
  const { light } = SETS[set - 1];
  return light > 1 ? `${line}, ${light}` : line;
}

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').HomeCallbacks} deps.callbacks
 * @param {HTMLElement} deps.back the button to the start screen
 * @param {ReturnType<typeof import('pips-engine/ui/home/stage.js').createStageHost>} deps.stage
 */
export function createShelf({ callbacks, back, stage }) {
  const { rooms, moments, before, next, newest } = callbacks.getState().shelf;
  const spots = createSpots();
  const line = createLine(callbacks);
  const title = el('h1', { text: t('home.shelf') });
  const head = el('header', { class: 'home-head' }, [back, title]);
  const node = el('main', { class: 'home home--shelf' }, [head]);
  let body = null;
  /** The page of toys from before, while it is open. */
  let older = null;
  /** Takes that page off the device's back button. */
  let leaveOlder = null;

  function wind(toy) {
    stage.act(toy.key);
    callbacks.onSfx('wind', { kind: toy.kind });
  }

  const mark = (place, toy) => {
    if (toy.key === newest) place.classList.add('is-newest');
    return place;
  };

  const part = (name, heading, children) => el('section', { class: `home-part home-part--${name}` }, [
    ...(heading ? [el('h2', { text: heading })] : []), el('div', { class: 'home-cabinet' }, children),
  ]);

  /** The niche that waits for the next room. A tap says which one that is. */
  function nextPlace() {
    const name = setName(next);
    const niche = el('button', { class: 'home-place home-place--next', 'data-key': 'next', 'aria-label': name }, [
      createStand(null, [roomPicture(next)]), createWood(),
    ]);
    niche.addEventListener('click', () => line.show(name, niche));
    return niche;
  }

  /** The planks of tidied rooms, and the one that comes next. */
  function roomPlanks() {
    const places = rooms.map((toy) => mark(createPlace({
      spots, toy, label: placeName(toy), plate: plateOf(toy.set),
      onClick: (place) => {
        wind(toy);
        line.show(toy.line, place);
      },
    }), toy));
    if (next) places.push(nextPlace());
    return Array.from({ length: Math.ceil(places.length / ROOMS_ACROSS) }, (_, row) => el('div', { class: 'home-plank' },
      places.slice(row * ROOMS_ACROSS, (row + 1) * ROOMS_ACROSS)));
  }

  /** A clever moment: its toy, and beside it what the child did, read aloud on a tap. */
  function moment(toy) {
    const place = createPlace({ spots, toy, label: toy.line, onClick: () => wind(toy) });
    const readable = callbacks.canReadAloud();
    const parts = [sign(toy.key), el('span', { class: 'home-did', text: toy.line })];
    const told = readable
      ? el('button', { class: 'home-told', 'data-key': `read-${toy.key}`, onClick: () => callbacks.onReadAloud(toy.line) }, [...parts, icon('soundOn', 'home')])
      : el('p', { class: 'home-told' }, parts);
    nameToRead(told, readable ? t('home.readAloud') : null);
    return mark(el('div', { class: 'home-moment' }, [place, told]), toy);
  }

  /** Nothing yet: Pip sits by the plank and looks at it. */
  function pipSeat() {
    const seat = el('div', { class: 'home-seat' });
    spots.spot({ key: 'pip', pip: true }, seat);
    return seat;
  }

  function olderButton() {
    const stands = before.slice(-ON_BUTTON).map((toy) => createToyStand(spots, toy));
    return el('button', { class: 'btn home-before', 'data-key': 'before', onClick: openBefore }, [
      el('span', { class: 'home-few' }, stands),
      el('span', { text: t('home.shelfBefore') }),
      icon('chevronNext', 'home'),
    ]);
  }

  function shelfBody() {
    const planks = roomPlanks();
    const parts = [part('rooms', rooms.length ? t('home.shelfRooms') : null, planks)];
    if (moments.length) {
      const told = part('moments', t('home.shelfMoments'), moments.map(moment));
      told.classList.toggle('home-part--many', moments.length > FEW_MOMENTS);
      parts.push(told);
    }
    if (!rooms.length && !moments.length) parts.push(pipSeat());
    if (before.length) parts.push(olderButton());
    const kinds = `${planks.length > FEW_PLANKS ? 'many' : 'few'}${moments.length ? ' moments' : ''}`;
    return el('div', { class: 'home-shelf', 'data-parts': kinds }, parts);
  }

  /** Put a page under the header, and the canvas over it. */
  function show(page) {
    body?.remove();
    line.hide();
    body = page;
    body.append(line.node);
    node.append(body);
    const canvas = stage.mount(body, (view) => view.show(spots.places(body)));
    if (!canvas) return;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.removeAttribute('tabindex');
    canvas.removeAttribute('role');
    canvas.removeAttribute('aria-label');
    canvas.onclick = null;
  }

  /** The shelf itself. The toy that was earned last dances, without its sound: the button that led here has one. */
  function showShelf() {
    older = null;
    title.textContent = t('home.shelf');
    spots.clear();
    show(shelfBody());
    const last = [...rooms, ...moments].find((toy) => toy.key === newest);
    if (last) stage.act(last.key);
  }

  function openBefore() {
    spots.clear();
    older = createBefore({ before, spots, wind });
    title.textContent = t('home.shelfBefore');
    leaveOlder = callbacks.onLayer('before', () => {
      leaveOlder = null;
      closeBefore();
    });
    show(older);
    back.focus();
  }

  function closeBefore() {
    leaveOlder?.();
    leaveOlder = null;
    showShelf();
    back.focus();
  }

  return {
    node,
    /** Call once the node is on the page. @returns {HTMLElement} what to focus */
    draw() {
      showShelf();
      return back;
    },
    /** The back button: from the toys from before to the shelf. @returns {boolean} whether it did */
    back() {
      if (!older) return false;
      closeBefore();
      return true;
    },
    close() {
      leaveOlder?.();
      leaveOlder = null;
    },
  };
}
