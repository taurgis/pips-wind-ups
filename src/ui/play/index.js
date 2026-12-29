/**
 * @file The play screen: level and chest count at the top, Step back and Start
 * over at the bottom, Pip's bubble, the hand and the card after a level. Pip
 * himself is a button: a child who taps him is helped one step further.
 * `coach.js` decides what Pip says and where the hand points. After a tidied
 * room the card stands at an edge, and the evening falls behind it. While a
 * wish is on, its strip stands under the bubble (`wish.js`).
 */

import './play.css';
import './card-side.css';
import { registerMessages, t } from '../../i18n/index.js';
import { handGrow } from '../../shared/hand.js';
import { el, nameToRead } from '../base/dom.js';
import { createCard } from './card.js';
import { createSettle } from 'pips-engine/ui/play/settle.js';
import { createCoach } from './coach.js';
import { icon } from '../base/icons.js';
import messages from './messages.js';
import { besideMat } from '../base/layout.js';
import { cardBetween, cardTop } from './card-place.js';
import { bubbleOver, bubbleSide, bubbleTop } from './place.js';
import { createWishStrip } from './wish.js';
import 'pips-engine/ui/play/sound-offer.css';
import { createSoundOffer } from 'pips-engine/ui/play/sound-offer.js';

registerMessages('play', messages);

/** Between the top bar and the card. */
const CARD_GAP = 6;
/** Between Pip's bubble and the strip under it. */
const STACK_GAP = 4;
/** How far around its middle a toy is not to be covered, in CSS pixels. */
const TOY_EDGE = 22;

function buildView(level, callbacks, onBubble, onPip) {
  const count = el('span', { dir: 'ltr' });
  const counter = el('output', { class: 'card play-label play-count' }, [icon('chest', 'play'), count]);
  const undo = el('button', { class: 'btn', 'data-key': 'undo', onClick: callbacks.onUndo }, [
    icon('undo', 'play'), el('span', { text: t('play.undo') }),
  ]);
  const restart = el('button', { class: 'btn', 'data-key': 'restart', onClick: callbacks.onRestart }, [
    icon('again', 'play'), el('span', { text: t('play.restart') }),
  ]);
  const line = el('span', { 'aria-live': 'polite' });
  const speaker = icon('soundOn', 'play');
  const speakerOff = icon('soundOff', 'play');
  const soundOffer = createSoundOffer(callbacks);
  // The whole bubble reads aloud: a large target that takes no extra room.
  const bubble = el('button', { class: 'card play-bubble', 'data-key': 'bubble', onClick: onBubble },
    [speaker, speakerOff, line, soundOffer.node]);
  bubble.hidden = true;
  // Nothing to see: it lies over the Pip that the board draws.
  const pipButton = el('button', { class: 'play-pip', 'data-key': 'pip', 'aria-label': t('play.askPip'), onClick: onPip });
  pipButton.hidden = true;
  const wish = createWishStrip(onPip);
  const hand = el('div', { class: 'play-hand', 'aria-hidden': 'true' }, []);
  hand.append(icon('hand', 'play'));
  hand.hidden = true;
  const bar = el('div', { class: 'play-bottom' }, [restart, undo]);
  // Under everything else on the screen: at the end of a room the buttons stay as bright as by day.
  const dusk = el('div', { class: 'play-dusk', 'aria-hidden': 'true' });
  dusk.hidden = true;
  const top = el('div', { class: 'play-top' }, [
    // On a mat of the child's own this goes back to making it.
    el('button', {
      class: 'btn btn--small', 'data-key': 'home', 'aria-label': t(level.own ? 'play.change' : 'play.home'),
      onClick: level.own ? callbacks.onChange : callbacks.onHome,
    }, [icon(level.own ? 'back' : 'home', 'play')]),
    el('h1', { class: 'card play-label', text: level.own ? t('play.mine') : t('play.level', { n: level.id }) }),
    counter,
  ]);
  const node = el('main', { class: 'play' }, [
    dusk,
    top,
    pipButton,
    bubble,
    wish.node,
    bar,
    hand,
  ]);
  return { node, top, level, counter, count, undo, bar, bubble, wish, line, speaker, speakerOff, soundOffer, hand, pipButton, card: null, dusk };
}

/**
 * @param {HTMLElement} root
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {import('../../contracts.js').PlayUi}
 */
export function createPlayUi(root, callbacks) {
  const coach = createCoach({
    getHint: () => callbacks.getHint(),
    getHelp: () => callbacks.getHelp?.() ?? null,
  });
  const settle = createSettle(globalThis.document);
  let view = null;
  let pip = null;
  let moving = false;
  /** The toys are still arriving: the hand and Pip's line come after them. */
  let held = false;

  /** Pip's chirps, for a caller that has sound. */
  const pipVoice = (text, mood) => callbacks.onPipSay?.(text, mood);

  /**
   * Pip's bubble and, under it, the strip of a wish: beside him, above the
   * buttons. Where both would lie over a toy, the bubble takes the strip's place
   * for as long as it speaks.
   */
  function placeBubble() {
    const { bubble, wish } = view;
    wish.node.classList.remove('is-tucked');
    // From the bottom up.
    const shown = [wish.node, bubble].filter((node) => !node.hidden);
    if (!shown.length) return;
    const fits = stack(shown);
    // Without Pip's place the board has drawn nothing to cover yet.
    if (shown.length < 2 || !pip || (fits && !covers(shown))) return;
    wish.node.classList.add('is-tucked');
    stack([bubble]);
  }

  /** @returns {boolean} whether any of these lies over a toy of the mat, or over the labels at the top */
  function covers(nodes) {
    const spots = view.level.toys.map((_, i) => callbacks.locate(i));
    const labels = [...view.top.children].map((label) => label.getBoundingClientRect());
    return nodes.some((node) => {
      const box = node.getBoundingClientRect();
      return spots.some(({ x, y }) => x > box.left - TOY_EDGE && x < box.right + TOY_EDGE
        && y > box.top - TOY_EDGE && y < box.bottom + TOY_EDGE)
        || labels.some((label) => box.left < label.right && box.right > label.left && box.top < label.bottom);
    });
  }

  /** Stand these above each other, the first one lowest. @returns {boolean} whether they fit over Pip */
  function stack(shown) {
    const { bubble, bar } = view;
    const { clientWidth, clientHeight } = view.node;
    // A phone on its side: Pip stands beside the mat, and speaks from over his head.
    const sideButtons = Boolean(besideMat());
    const tablet = clientWidth >= 700 && clientHeight >= 700;
    let side = null;
    if (pip && sideButtons) {
      const { cols } = view.level;
      side = bubbleOver(pip, clientWidth, [0, 1, cols - 1].map((col) => callbacks.locate([col, 0])));
    } else if (pip) {
      // On a wide screen nothing is at Pip's left, and the chest is on his right.
      side = bubbleSide(pip, clientWidth, clientWidth > clientHeight ? 'left' : null, tablet ? 96 : undefined);
    }
    for (const node of shown) {
      node.classList.toggle('is-beside', Boolean(side));
      node.removeAttribute('style');
    }
    if (!side) {
      // In the middle, above the buttons: the bubble makes room for the strip.
      if (shown.length > 1) bubble.style.marginBottom = `${shown[0].offsetHeight + STACK_GAP}px`;
      return true;
    }
    for (const node of shown) {
      node.style.left = side.left === null ? 'auto' : `${side.left}px`;
      node.style.right = side.right === null ? 'auto' : `${side.right}px`;
      node.style.maxWidth = `${side.maxWidth}px`;
    }
    const floor = bar.getBoundingClientRect().top;
    // Upright, they rest on the buttons, below the chest.
    const upright = clientHeight > clientWidth;
    const heights = shown.map((node) => node.offsetHeight);
    const total = heights.reduce((sum, height) => sum + height, STACK_GAP * (shown.length - 1));
    let top = sideButtons ? Math.max(STACK_GAP, side.bottom - total) + total
      : bubbleTop(upright ? { y: floor } : pip, total, floor) + total;
    shown.forEach((node, i) => {
      top -= heights[i];
      node.style.top = `${top}px`;
      top -= STACK_GAP;
    });
    return !sideButtons || total <= side.bottom - STACK_GAP;
  }

  /** Put the hand's fingertip on a point; from above when it points at a button. */
  function placeHand(point, fromAbove = false) {
    view.hand.hidden = !point;
    if (!point) return;
    view.hand.classList.toggle('play-hand--above', fromAbove);
    view.hand.style.left = `${point.x}px`;
    view.hand.style.top = `${point.y}px`;
    const [a, b] = [callbacks.locate([0, 0]), callbacks.locate([1, 0])];
    view.hand.style.setProperty('--grow', String(handGrow(Math.hypot(b.x - a.x, b.y - a.y))));
  }

  /** Every frame, because a toy moves on the screen when the phone turns. */
  function followTarget() {
    // The hand stays away while toys move, so the child can watch them.
    const target = moving || held ? null : coach.target;
    if (!target) {
      view.hand.hidden = true;
    } else if (target.undo) {
      const box = view.undo.getBoundingClientRect();
      // From above and at the top edge, so the button's drawing stays visible.
      placeHand({ x: box.left + box.width / 2, y: box.top + 6 }, true);
    } else {
      placeHand(callbacks.locate(target.toy));
    }
  }

  /** Pip is where the board draws him, and so is the button on him. */
  function placePip() {
    view.pipButton.hidden = !pip || Boolean(view.card);
    if (!pip) return;
    view.pipButton.style.left = `${pip.x}px`;
    view.pipButton.style.top = `${pip.y}px`;
  }

  /** A tap on Pip: he perks up, and says the next thing or the same once more. */
  function askPip() {
    if (!view || view.card) return;
    // First, so that a line with a pose of its own has the last word.
    callbacks.onPip?.();
    const before = view.line.textContent;
    coach.askPip();
    render();
    if (view.line.textContent !== before) return;
    // A new line chirps by itself; this is for the same one, or for none.
    if (before) pipVoice(before, coach.line?.mood);
    else pipVoice(t('play.hooray'), 'cheer');
  }

  function tapBubble() {
    view.soundOffer.tap(view.line.textContent, coach.line?.mood);
    render();
  }

  function render() {
    const line = held ? null : coach.line;
    const text = line ? t(line.key, line.vars) : '';
    if (view.line.textContent !== text) {
      view.line.textContent = text;
      if (text) pipVoice(text, line.mood);
    }
    view.bubble.hidden = !text;
    const readable = callbacks.canReadAloud();
    nameToRead(view.bubble, readable ? t('play.readAloud') : null);
    view.speaker.style.display = readable ? '' : 'none';
    // Sound off: the speaker stays, struck through, until a tap offers the sound.
    const offered = view.soundOffer.show(view.bubble, text);
    view.speakerOff.style.display = !readable && callbacks.readingSilenced?.() && !offered ? '' : 'none';
    view.undo.classList.toggle('is-glowing', coach.stuck || coach.missed);
    callbacks.onLight?.(coach.light);
    placeBubble();
    followTarget();
  }

  /** The card of a tidied room: the style sheet puts it at an edge. */
  const atEdge = () => Boolean(view?.card?.classList.contains('play-end'));

  function placeCard() {
    if (!view.card || atEdge()) return;
    const { card, top, node } = view;
    // Upright the top bar is a row over the card; on a phone on its side it stands beside the mat.
    const ceiling = node.clientHeight > node.clientWidth ? top.offsetTop + top.offsetHeight + CARD_GAP : 0;
    card.style.left = card.style.right = card.style.maxWidth = '';
    if (besideMat()) {
      const [first, second] = [callbacks.locate([0, 0]), callbacks.locate([1, 0])];
      const labels = [...top.children].map((label) => label.getBoundingClientRect()).filter((box) => box.width);
      const { left, right, maxWidth } = cardBetween(callbacks.locate('pip'), node.clientWidth, second.x - first.x, labels);
      Object.assign(card.style, { left: `${left}px`, right: `${right}px`, maxWidth: `${maxWidth}px` });
    }
    card.style.setProperty('--card-top', `${cardTop(card, callbacks.locate('pip'), callbacks.locate('chest'), ceiling)}px`);
  }

  function removeCard() {
    view.dusk.hidden = true;
    if (!view.card) return;
    view.card.remove();
    view.card = null;
    view.bar.hidden = false;
    placePip();
  }

  /** The strip comes and goes with the wish, and gives way to a card. */
  let wished = null;
  function showWish() {
    view.wish.show(view.card ? null : wished);
  }

  return {
    start(level, resumed) {
      view?.node.remove();
      moving = false;
      wished = null;
      view = buildView(level, callbacks, tapBubble, askPip);
      settle.guard(view.node);
      settle.wait([...view.bar.children, view.bubble, view.pipButton]);
      root.append(view.node);
      coach.start(level, resumed);
      placePip();
      render();
    },
    wish(next) {
      if (!view) return;
      wished = next;
      coach.wish(next);
      showWish();
      render();
    },
    looking(on) {
      if (view) coach.looking(on);
    },
    sync({ inChest, total, canUndo, stuck, asleep }) {
      if (!view) return;
      removeCard();
      showWish();
      view.count.textContent = `${inChest}/${total}`;
      view.counter.setAttribute('aria-label', t('play.inChest', { count: inChest, total }));
      view.undo.disabled = !canUndo;
      coach.sync({ inChest, stuck, asleep });
      render();
    },
    tapped(toy, type) {
      if (!view) return;
      coach.tapped(toy, type);
      render();
    },
    pipSaysAfter(key, mood) {
      // It shows at the next frame that has room for it (`update`).
      if (view) coach.sayAfter(key, mood);
    },
    pipAt(point) {
      pip = point;
      if (!view) return;
      placePip();
      placeBubble();
      placeCard();
    },
    busy(next) {
      moving = next;
      if (view) followTarget();
    },
    hold(next) {
      held = next;
      if (view) render();
    },
    solved(result) {
      if (!view) return;
      removeCard();
      coach.solved();
      render();
      // More time changes what the card holds, so it has to find its place again.
      const { node, primary } = createCard(result, callbacks, (next) => {
        if (view?.card !== node) return;
        placeCard();
        next.focus();
      });
      view.card = node;
      settle.wait(node.querySelectorAll('button'), { card: true });
      view.bar.hidden = true;
      showWish();
      placePip();
      view.node.append(node);
      placeCard();
      primary.focus();
      const tired = result.rest === 'limit';
      if (tired) pipVoice(t('play.tired'), 'tired');
      else if (atEdge()) pipVoice(t(result.prize.line), 'talk');
      else pipVoice(t('play.hooray'), 'cheer');
    },
    covers() {
      if (!atEdge()) return null;
      // Without the pop: offsets do not change while the card scales up.
      const { offsetLeft, offsetTop, offsetWidth } = view.card;
      const { clientWidth, clientHeight } = view.node;
      // Across the middle it lies under the mat, otherwise it stands beside it.
      const middle = clientWidth / 2;
      if (offsetLeft > middle) return { right: clientWidth - offsetLeft };
      if (offsetLeft + offsetWidth < middle) return { left: offsetLeft + offsetWidth };
      return { bottom: clientHeight - offsetTop };
    },
    evening(point) {
      if (!view) return;
      view.dusk.hidden = false;
      view.dusk.style.setProperty('--bed-x', `${Math.round(point.x)}px`);
      view.dusk.style.setProperty('--bed-y', `${Math.round(point.y)}px`);
    },
    update(dt) {
      if (!view) return;
      if (coach.update(dt)) render();
      else if (coach.target) followTarget();
    },
    close() {
      view?.node.remove();
      view = null;
      held = false;
      coach.stop();
    },
  };
}
