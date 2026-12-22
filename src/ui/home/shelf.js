/**
 * @file The shelf (docs/fun-plan.md, DS4): the toys of tidied rooms above, those
 * of clever moments below with their small picture. A plank is there only when
 * something stands on it, and nothing says what could still be earned. A tap
 * winds a toy up and shows what it was for. The toys from before are one step
 * further, behind a button that is only there for a child who has them.
 */

import './shelf.css';
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { sign } from '../base/signs.js';
import { createBefore } from './before.js';
import { createLine } from './shelf-line.js';
import { createPlace, createSpots, createStand } from './toys.js';

/** Places on one plank: tidied rooms, clever moments, and the few toys on the button. */
const ROOMS_ACROSS = 5;
const MOMENTS_ACROSS = 4;
const ON_BUTTON = 4;

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').HomeCallbacks} deps.callbacks
 * @param {HTMLElement} deps.back the button to the start screen
 * @param {ReturnType<typeof import('./stage.js').createStage>} deps.stage
 */
export function createShelf({ callbacks, back, stage }) {
  const { rooms, moments, before, newest } = callbacks.getState().shelf;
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

  function wind(toy, place) {
    stage.dance(toy.key);
    callbacks.onSfx('wind', { kind: toy.kind });
    if (place && toy.line) line.show(toy.line, place);
  }

  /** The planks of one part of the shelf, `across` places to a plank. */
  function part(name, heading, toys, across, under) {
    const planks = Math.ceil(toys.length / across);
    const rows = Array.from({ length: planks }, (_, row) => el('div', { class: 'home-plank' }, toys
      .slice(row * across, (row + 1) * across)
      .map((toy) => createPlace({
        spots, toy, label: toy.line, under: under?.(toy), onClick: (place) => wind(toy, place),
      }))));
    const section = el('section', { class: `home-part home-part--${name}` }, [el('h2', { text: heading }), ...rows]);
    section.style.setProperty('--planks', String(planks));
    section.style.setProperty('--across', String(across));
    return section;
  }

  /** Nothing yet: one empty plank, and Pip looking at it. */
  function empty() {
    const seat = el('div', { class: 'home-seat' });
    spots.spot({ key: 'pip', pip: true }, seat);
    return el('div', { class: 'home-part home-part--empty' }, [
      el('div', { class: 'home-plank' }, [el('div', { class: 'home-place' }, [createStand(), el('span', { class: 'home-wood' })])]),
      seat,
    ]);
  }

  function olderButton() {
    const stands = before.slice(-ON_BUTTON).map((toy) => {
      const stand = createStand(toy.tone);
      spots.spot({ key: toy.key, kind: toy.kind, color: toy.color, finish: toy.finish }, stand);
      return stand;
    });
    return el('button', { class: 'btn home-before', 'data-key': 'before', onClick: openBefore }, [
      el('span', { class: 'home-few' }, stands),
      el('span', { text: t('home.shelfBefore') }),
      icon('chevronNext', 'home'),
    ]);
  }

  function shelfBody() {
    const parts = [];
    if (rooms.length) parts.push(part('rooms', t('home.shelfRooms'), rooms, ROOMS_ACROSS));
    if (moments.length) parts.push(part('moments', t('home.shelfMoments'), moments, MOMENTS_ACROSS, (toy) => sign(toy.key)));
    if (!parts.length) parts.push(empty());
    if (before.length) parts.push(olderButton());
    const kinds = [rooms.length ? 'rooms' : '', moments.length ? 'moments' : ''].join(' ').trim();
    return el('div', { class: 'home-shelf', 'data-parts': kinds }, parts);
  }

  /** Put a page under the header, and the canvas over it. */
  function show(next) {
    body?.remove();
    line.hide();
    body = next;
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
    if (last) stage.dance(last.key);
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
    /** Call once the node is on the page. */
    draw: showShelf,
    focus: back,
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
