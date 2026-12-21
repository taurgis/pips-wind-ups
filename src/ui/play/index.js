/**
 * @file STUB for package B2: buttons, Pip's line, the hand and the solved card.
 * B2 moves the logic of when Pip helps into `coach.js`.
 */

import './play.css';
import { registerMessages, t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import messages from './messages.js';

registerMessages('play', messages);

const HAND = 'M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4a1.5 1.5 0 0 1 3 0v7m0-5.5a1.5 1.5 0 0 1 3 0V13m0-4a1.5 1.5 0 0 1 3 0v5c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-2.5-4a1.5 1.5 0 0 1 2.5-1.5L8 14';

function handIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'play-hand');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', HAND);
  svg.append(path);
  return svg;
}

/**
 * @param {HTMLElement} root
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {import('../../contracts.js').PlayUi}
 */
export function createPlayUi(root, callbacks) {
  let level = null;
  let view = null;
  let hands = [];

  const button = (key, onClick, extra = '') => el('button', { class: `btn ${extra}`, text: t(key), onClick });

  function build() {
    const title = el('h1', { class: 'card play-title', text: t('play.level', { n: level.id }) });
    const count = el('output', { class: 'card play-title' });
    const undo = button('play.undo', callbacks.onUndo);
    const line = el('p', { 'aria-live': 'polite' });
    const read = el('button', {
      class: 'btn btn--small', text: '♪', 'aria-label': t('play.readAloud'),
      onClick: () => callbacks.onReadAloud(line.textContent),
    });
    read.hidden = !callbacks.canReadAloud();
    const bubble = el('div', { class: 'card play-bubble' }, [line, read]);
    bubble.hidden = true;
    const hand = handIcon();
    hand.style.display = 'none';
    const node = el('div', { class: 'play' }, [
      el('div', { class: 'play-top' }, [
        el('button', { class: 'btn btn--small', text: '⌂', 'aria-label': t('play.home'), onClick: callbacks.onHome }),
        title,
        count,
      ]),
      bubble,
      el('div', { class: 'play-bottom' }, [undo, button('play.restart', callbacks.onRestart)]),
      hand,
    ]);
    root.append(node);
    view = { node, count, undo, line, bubble, hand, card: null };
  }

  const ui = {
    start(next) {
      ui.close();
      level = next;
      hands = [...(level.hand ?? [])];
      build();
      if (level.teach) ui.pipSays(level.teach);
      if (hands.length) ui.hand(callbacks.locate(hands[0]));
    },
    sync({ inChest, total, canUndo, stuck }) {
      view.count.textContent = `${inChest}/${total}`;
      view.count.setAttribute('aria-label', t('play.inChest', { count: inChest, total }));
      view.undo.disabled = !canUndo;
      view.undo.classList.toggle('is-glowing', stuck);
      view.card?.remove();
      view.card = null;
      if (stuck) ui.pipSays('play.stuck', 'oops');
    },
    tapped(toy, type) {
      if (type !== 'drive' || toy !== hands[0]) return;
      hands.shift();
      ui.hand(hands.length ? callbacks.locate(hands[0]) : null);
    },
    pipSays(key) {
      view.line.textContent = t(key);
      view.bubble.hidden = false;
    },
    pipAt() {},
    hand(point) {
      if (!view) return;
      view.hand.style.display = point ? '' : 'none';
      if (!point) return;
      view.hand.style.left = `${point.x}px`;
      view.hand.style.top = `${point.y}px`;
    },
    solved({ last, rest }) {
      view.bubble.hidden = true;
      ui.hand(null);
      const children = [el('h2', { text: t('play.hooray') })];
      if (rest) children.push(el('p', { text: t('play.tired') }));
      else if (!last) children.push(button('play.next', callbacks.onNext, 'btn--primary'));
      children.push(button('play.again', callbacks.onAgain));
      view.card = el('div', { class: 'card play-solved', role: 'dialog' }, children);
      view.node.append(view.card);
      view.card.querySelector('button').focus();
    },
    update() {},
    close() {
      view?.node.remove();
      view = null;
    },
  };
  return ui;
}
