/**
 * @file A tap on Pip's bubble. It reads the line where the device can. With sound
 * off the speaker is struck through: the first tap then offers the sound, with a
 * button's look, and the next one puts it on and reads the line. So no tap there
 * is dead, and no sound comes unasked. Without a voice there is no offer.
 */

import './sound-offer.css';
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';

/** A tap this soon after the offer is the same tap, from a jumpy finger. */
const SOON_MS = 600;

/**
 * One for every bubble: put `node` in it, after the line.
 *
 * @param {{ canReadAloud(): boolean, readingSilenced?(): boolean, onReadAloud(text: string): void,
 *   onSoundOn?(): void, onPipSay?(text: string, mood: import('../../contracts.js').PipMood): void }} callbacks
 * @param {() => number} [now] milliseconds, for the tests
 */
export function createSoundOffer(callbacks, now = () => globalThis.performance.now()) {
  const node = el('span', { class: 'play-sound-offer', 'aria-live': 'polite' });
  /** The line the offer stands under, and when it came. */
  let under = '';
  let since = 0;

  return {
    node,
    get open() { return under !== ''; },

    /**
     * @param {string} line what the bubble says
     * @param {import('../../contracts.js').PipMood} [mood]
     */
    tap(line, mood) {
      const silenced = !callbacks.canReadAloud() && Boolean(callbacks.readingSilenced?.());
      if (silenced && under === line && now() - since >= SOON_MS) {
        under = '';
        callbacks.onSoundOn?.();
        // Speech on iOS must start inside the tap itself.
        callbacks.onReadAloud(line);
        return;
      }
      if (silenced && under !== line) {
        under = line;
        since = now();
      }
      if (callbacks.canReadAloud()) callbacks.onReadAloud(line);
      // Without a voice Pip chirps the line again; with sound off that is silent too.
      else callbacks.onPipSay?.(line, mood);
    },

    /**
     * Draw the offer as things are now. It goes with its line, and with the sound coming on.
     * @param {HTMLElement} bubble
     * @param {string} line
     * @returns {boolean} whether it stands there
     */
    show(bubble, line) {
      if (under && (under !== line || !callbacks.readingSilenced?.())) under = '';
      if (!under) node.replaceChildren();
      else if (!node.children.length) node.append(icon('soundOn', 'play'), el('span', { text: t('play.soundOn') }));
      bubble.classList.toggle('play-bubble--offer', Boolean(under));
      return Boolean(under);
    },
  };
}
