/**
 * @file Real, named buttons over the mat (the engine's `ui/board-buttons`), for
 * a switch, a screen reader and Tab. A press is a tap on the toy, as from the
 * keyboard. A finger itself never meets them.
 */

import { createBoardButtons } from 'pips-engine/ui/board-buttons/board-buttons.js';
import 'pips-engine/ui/board-buttons/board-buttons.css';
import { t } from '../i18n/index.js';
import { boardStops, happened } from '../ui/play/board-names.js';
import { guard } from 'pips-engine/app/guard.js';

/** Seconds between two looks at the mat: often enough to follow a resize or a tap. */
const EVERY_S = 0.1;

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {HTMLCanvasElement} deps.canvas
 * @param {Pick<import('../contracts.js').Board, 'screenOf'|'mark'>} deps.board
 * @param {Pick<ReturnType<typeof import('./game.js').createGame>, 'open'|'told'|'busy'|'tap'|'look'>} deps.game
 * @param {{ readonly fresh: boolean }} deps.input a mat that has just opened takes no tap yet
 */
export function createBoardStops({ root, canvas, board, game, input }) {
  /** @type {import('../ui/play/board-names.js').BoardStop[]} */
  let stops = [];
  /** The level of the last press, to say what it did. */
  let pressed = null;
  let since = EVERY_S;

  function read() {
    const open = game.open;
    if (!open) return [];
    const { session, level } = open;
    return boardStops({ level, position: session.position, canGo: session.canGo(), at: (toy) => board.screenOf(toy) });
  }

  /** @param {string} id */
  function press(id) {
    const stop = stops.find((candidate) => candidate.id === id);
    const open = game.open;
    if (!stop || !open || input.fresh) return;
    pressed = { level: open.level, before: game.told };
    game.tap(stop.toy);
  }

  /** What the last press did, in one sentence. */
  function say() {
    if (!pressed) return '';
    const { level, before } = pressed;
    pressed = null;
    const told = game.told;
    return told && told !== before ? happened(level, told) : '';
  }

  /** The marker of the keyboard, on the toy of the button that has the focus.
   *  @param {import('../ui/play/board-names.js').BoardStop|null} stop */
  function ring(stop) {
    board.mark(stop ? stop.toy : null);
    game.look(stop ? stop.toy : -1);
  }

  const buttons = createBoardButtons({
    root,
    surface: canvas,
    label: () => t('board.board'),
    press,
    ring,
    busy: () => game.busy,
    say,
  });

  return {
    /** @param {number} dt */
    update(dt) {
      since += dt;
      if (since < EVERY_S) return;
      since = 0;
      // A button that fails never stops the game.
      guard(() => {
        stops = read();
        buttons.update(stops);
      });
    },
  };
}
