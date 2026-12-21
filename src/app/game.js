/**
 * @file The game screen: it connects the session (what happens), the board (the
 * picture), the play buttons and the sound.
 *
 * While the board plays, one next tap is remembered. Undo and restart act at
 * once: the board snaps to the new position and the old animation is forgotten.
 */

import { createSession } from '../core/session.js';
import { readInsets } from '../ui/base/layout.js';
import { createPlayUi } from '../ui/play/index.js';
import { shelfToy } from './shelf.js';

const countBits = (mask) => mask.toString(2).replaceAll('0', '').length;

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {import('../contracts.js').Board} deps.board
 * @param {import('../contracts.js').Audio} deps.audio
 * @param {import('../contracts.js').Reader} deps.reader
 * @param {import('../contracts.js').Level[]} deps.levels
 * @param {(room: number) => import('../contracts.js').Room} deps.roomFor
 * @param {(levelId: number) => boolean} deps.onSolved stores it; true when it is new
 * @param {() => void} deps.onHome
 */
export function createGame({ root, board, audio, reader, levels, roomFor, onSolved, onHome }) {
  let level = null;
  let session = null;
  let busy = false;
  let queued = null;
  let run = 0;

  const following = () => levels[levels.indexOf(level) + 1] ?? null;

  const ui = createPlayUi(root, {
    onUndo: undo,
    onRestart: restart,
    onNext: () => start(following().id),
    onAgain: () => start(level.id),
    onHome: () => {
      close();
      onHome();
    },
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
    getHint: () => session.hint(),
    locate: (toy) => board.screenOf(toy),
  });

  /** Forget the animation that is running and the tap that waits for it. */
  function cancel() {
    run += 1;
    busy = false;
    queued = null;
    reader.stop();
  }

  function refresh() {
    board.show(session.position, session.canGo());
    ui.sync({
      inChest: countBits(session.position.gone),
      total: level.toys.length,
      canUndo: session.position.gone !== 0 || session.position.stirred !== 0,
      stuck: session.stuck,
    });
  }

  function start(levelId) {
    cancel();
    level = levels.find((candidate) => candidate.id === levelId) ?? levels[0];
    session = createSession(level);
    board.setInsets(readInsets());
    board.load(level, session.position, roomFor(level.room));
    audio.scene(level.room);
    ui.start(level);
    ui.pipAt(board.screenOf('pip'));
    refresh();
  }

  function finish() {
    const toy = shelfToy(level.id);
    const isNew = onSolved(level.id);
    audio.sfx('solved');
    ui.solved({ toy, picture: board.portrait(toy.kind, toy.color), isNew, last: !following(), rest: false });
  }

  async function tap(i) {
    if (!session || session.solved) return;
    if (busy) {
      queued = i;
      return;
    }
    const outcome = session.tap(i);
    ui.tapped(i, outcome.type);
    if (outcome.type === 'ignored') return;
    const mine = run;
    busy = true;
    await board.play(outcome, (cue, detail) => audio.sfx(cue, detail));
    if (mine !== run) return;
    busy = false;
    if (outcome.type === 'drive') {
      refresh();
      if (outcome.stuck) audio.sfx('stuck');
      if (outcome.solved) finish();
    }
    const next = queued;
    queued = null;
    if (next !== null) tap(next);
  }

  function undo() {
    cancel();
    if (!session.undo()) return;
    audio.sfx('undo');
    refresh();
  }

  function restart() {
    cancel();
    session.restart();
    audio.sfx('button');
    ui.start(level);
    refresh();
  }

  function close() {
    cancel();
    ui.close();
  }

  return {
    start,
    tap,
    close,
    update: (dt) => ui.update(dt),
    /** After a resize or a rotation. */
    relayout() {
      if (!level) return;
      board.setInsets(readInsets());
      ui.pipAt(board.screenOf('pip'));
    },
  };
}
