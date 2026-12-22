/** @file The shelf: forty places in the canvas. A tap winds a toy up. */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { shelfPlaces } from './progress.js';

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').HomeCallbacks & { onSfx?(name: string): void }} deps.callbacks
 * @param {HTMLElement} deps.back the button to the start screen
 * @param {ReturnType<typeof import('./stage.js').createStage>} deps.stage
 */
export function createShelf({ callbacks, back, stage }) {
  const places = shelfPlaces(callbacks.getState().shelf);
  const holder = el('div', { class: 'home-stage' });
  const node = el('main', { class: 'home home--shelf' }, [
    el('header', { class: 'home-head' }, [back, el('h1', { text: t('home.shelf') })]),
    holder,
  ]);

  function wind(index) {
    if (index < 0) return;
    stage.dance(index);
    callbacks.onSfx?.('wind');
  }

  /** Call once the node is on the page. */
  function draw() {
    const canvas = stage.mount(holder, (view) => view.show(places));
    if (!canvas) return;
    canvas.setAttribute('tabindex', '0');
    canvas.setAttribute('role', 'button');
    canvas.setAttribute('aria-label', t('home.shelfToys'));
    canvas.onclick = (event) => wind(stage.at(event));
    // With the keyboard: every press winds the next toy.
    let turn = 0;
    canvas.onkeydown = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      const toys = places.flatMap((place, i) => (place.unlocked ? [i] : []));
      if (toys.length) wind(toys[turn++ % toys.length]);
    };
  }

  return { node, draw, focus: back };
}
