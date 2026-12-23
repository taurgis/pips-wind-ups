/**
 * @file Own mats (docs/fun-plan.md, F6b): the list of places and the screen
 * around the mat that is being made. `app/make.js` says what they show.
 */

import './make.css';
import { registerMessages } from '../../i18n/index.js';
import { isDialogOpen } from '../base/dialog.js';
import { createEditor } from './editor.js';
import { createList } from './list.js';
import messages from './messages.js';

registerMessages('make', messages);

/**
 * @param {HTMLElement} root
 * @param {Object} callbacks `onBack`, `onOpen(place)`, `onEmpty(place)`, `onTakeBack(place)`,
 *   `onTool(name)`, `onResize`, `onPlay`, `onTile(cell)`, `onReadAloud(text)`,
 *   `canReadAloud`, `onPipSay(text, mood)`
 */
export function createMakeUi(root, callbacks) {
  let screen = null;
  let editor = null;
  const pictures = new Map();

  function clear() {
    screen?.node.remove();
    screen = null;
    editor = null;
  }

  function put(next) {
    screen = next;
    root.append(screen.node);
    // Behind a dialog the focus stays where it is.
    if (!isDialogOpen()) screen.focus.focus();
  }

  return {
    /** @param {Parameters<typeof createList>[0]} shown */
    list(shown) {
      clear();
      put(createList(shown, callbacks));
    },
    /** @param {{ n: number, tool: string }} shown */
    editor(shown) {
      clear();
      editor = createEditor({ ...shown, pictures }, callbacks);
      put(editor);
    },
    /** A toy of the tray, drawn once. @param {string} name @param {Node | null} picture */
    picture(name, picture) {
      if (!picture) return;
      pictures.set(name, picture);
      editor?.picture(name, picture);
    },
    tool: (name) => editor?.tool(name),
    glow: (name) => editor?.glow(name),
    mat: (shown) => editor?.mat(shown),
    tiles: (spots, size) => editor?.tiles(spots, size),
    say: (line) => editor?.say(line),
    point: (point) => editor?.point(point),
    insets: (base) => editor?.insets(base) ?? base,
    /** While the mat is played. */
    hide: clear,
    close: clear,
  };
}
