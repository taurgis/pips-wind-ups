/**
 * @file The screens before a level: start, rooms and shelf. Rooms and shelf sit
 * on the device's back button, which leads to the start screen.
 */

import './home.css';
import { registerMessages, t } from '../../i18n/index.js';
import { isDialogOpen } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import messages from './messages.js';
import { createRooms } from './rooms.js';
import { createShelf } from './shelf.js';
import { createStage } from './stage.js';
import { createStart } from './start.js';

registerMessages('home', messages);

/**
 * @param {HTMLElement} root
 * @param {import('../../contracts.js').HomeCallbacks} callbacks
 * @returns {import('../../contracts.js').Screen & { refresh(): void, setQuestion(open: boolean): void }}
 */
export function createHome(root, callbacks) {
  const stage = createStage(callbacks.createShelfView);
  let screen = null;
  let showing = null;
  let leaveLayer = null;
  /** The sound question lies over the screen. */
  let asked = false;

  /**
   * The sound question lies over the screen until it is answered: keep its place
   * free, and show the answer on the sound button once it is gone.
   */
  function makeRoom() {
    if (!screen) return;
    const had = screen.node.classList.contains('has-question');
    screen.node.classList.toggle('has-question', asked);
    if (had && !asked) screen.syncSound?.();
  }

  function clear() {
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
      class: 'btn home-back', 'data-key': 'back', 'aria-label': t('home.back'), onClick: () => open('start', from),
    }, [icon('back', 'home')]);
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

    makeRoom();

    if (name === 'shelf') screen.draw();
    else if (name === 'start') {
      const canvas = stage.mount(screen.stage, (view) => view.showPip());
      if (canvas) {
        canvas.setAttribute('aria-hidden', 'true');
        canvas.removeAttribute('tabindex');
        canvas.removeAttribute('role');
        canvas.removeAttribute('aria-label');
        canvas.onkeydown = null;
        canvas.onclick = () => stage.dance(0);
      }
    }
    const focus = name === 'start' ? screen.focus[from] ?? screen.focus.play : screen.focus;
    // Behind a dialog the focus stays where it is.
    if (!isDialogOpen()) focus.focus();
  }

  return {
    open,
    refresh() {
      if (showing === 'start') open('start');
    },
    setQuestion(next) {
      asked = next;
      makeRoom();
    },
    close() {
      leave();
      clear();
    },
  };
}
