/**
 * @file The screens before a level: start, rooms and shelf. Rooms and shelf sit
 * on the device's back button, which leads to the start screen.
 */

import './home.css';
import 'pips-engine/ui/update/update.css';
import { createStageHost } from 'pips-engine/ui/home/stage.js';
import { registerMessages, t } from '../../i18n/index.js';
import { isDialogOpen } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import messages from './messages.js';
import { frontToys } from './progress.js';
import { createRooms } from './rooms.js';
import { createShelf } from './shelf.js';
import { createStart } from './start.js';

registerMessages('home', messages);

/**
 * @param {HTMLElement} root
 * @param {import('../../contracts.js').HomeCallbacks} callbacks
 * @returns {{ open(name?: string, from?: string): void, refresh(): void, syncSound(): void, close(): void }}
 *   `from`: the screen left, for the focus
 */
export function createHome(root, callbacks) {
  // Where it cannot draw, the pages show drawings of their own (shelf.css).
  const stage = createStageHost(callbacks.createShelfView, undefined, { flat: true });
  let screen = null;
  let showing = null;
  let leaveLayer = null;

  function clear() {
    // The toys from before are a layer on top of the shelf's: that one comes off first.
    screen?.close?.();
    stage.stop();
    screen?.node.remove();
    screen = null;
    showing = null;
  }

  function leave() {
    leaveLayer?.();
    leaveLayer = null;
  }

  function backButton(from) {
    return el('button', {
      class: 'btn home-back', 'data-key': 'back', 'aria-label': t('home.back'),
      // A screen with a page of its own goes back to itself first.
      onClick: () => {
        if (!screen.back?.()) open('start', from);
      },
    }, [icon('back', 'home')]);
  }

  /** Pip and his toys in the canvas of the start screen: a tap winds up what it hits. */
  function showCorner() {
    const toys = frontToys(callbacks.getState().shelf);
    const { node, stage: area, open: wide, behind, quality } = screen;
    // The wall meets the floor where the picture has it.
    const placed = (view) => node.style.setProperty('--floor', `${Math.round(view.floor)}px`);
    const canvas = stage.mount(wide, (view) => view.showPip(toys, behind), { placed, room: area, quality });
    if (!canvas) return;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.removeAttribute('tabindex');
    canvas.removeAttribute('role');
    canvas.removeAttribute('aria-label');
    canvas.onkeydown = null;
    area.onclick = (event) => {
      const box = canvas.getBoundingClientRect();
      const key = stage.at(event.clientX - box.left, event.clientY - box.top);
      const toy = toys.find((entry) => entry.key === key);
      // Pip too: he jumps, and with calm motion there is still the sound.
      stage.act(toy?.key);
      callbacks.onSfx('wind', toy && { kind: toy.kind });
    };
  }

  function open(name = 'start', from = null) {
    clear();
    if (name === 'start') leave();
    else if (!leaveLayer) {
      leaveLayer = callbacks.onLayer(name, () => {
        leaveLayer = null;
        open('start', name);
      });
    }

    if (name === 'rooms') screen = createRooms({ callbacks, back: backButton(name) });
    else if (name === 'shelf') screen = createShelf({ callbacks, back: backButton(name), stage });
    else screen = createStart({ callbacks, go: open });
    root.append(screen.node);
    showing = name;

    let focus;
    if (name === 'start') {
      showCorner();
      focus = screen.focus[from] ?? screen.focus.play;
    } else focus = screen.draw();
    // Back from the mats of your own: on the button that led there.
    if (from === 'mats') focus = screen.node.querySelector('[data-key="mats"]') ?? focus;
    // Behind a dialog the focus stays where it is.
    if (!isDialogOpen()) focus.focus();
  }

  return {
    open,
    refresh() {
      if (showing === 'start') open('start');
    },
    /** The sound button shows the save as it is now. */
    syncSound() {
      screen?.syncSound?.();
    },
    close() {
      leave();
      clear();
      // A level is up: the picture of the room is not needed until the child comes back.
      stage.release();
    },
  };
}
