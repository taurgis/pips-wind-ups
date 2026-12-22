/**
 * @file The game screen: it connects the session (what happens), the board (the
 * picture), the play buttons and the sound.
 *
 * While the board plays, one next tap is remembered. Undo and restart act at
 * once: the board snaps to the new position and the old animation is forgotten.
 */

import { createSession } from '../core/session.js';
import { isCalm } from '../ui/base/calm.js';
import { readInsets } from '../ui/base/layout.js';
import { createPlayUi } from '../ui/play/index.js';
import { shelfToy } from './shelf.js';

const countBits = (mask) => mask.toString(2).replaceAll('0', '').length;

/** How long the full chest and the confetti are seen before the card covers them. */
const CHEER_MS = 900;

/** Moods of Pip that the board cannot see for itself. */
const BOARD_MOODS = ['point', 'tired'];

/**
 * A broken animation or sound must not end the level. The error is thrown again
 * on its own, so that the crash reports still see it.
 */
function report(error) {
  window.setTimeout(() => {
    throw error;
  });
}

function guard(action) {
  try {
    action();
  } catch (error) {
    report(error);
  }
}

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {import('../contracts.js').Board} deps.board
 * @param {import('../contracts.js').Audio} deps.audio
 * @param {import('../contracts.js').Reader} deps.reader
 * @param {import('../contracts.js').Level[]} deps.levels
 * @param {(room: number) => import('../contracts.js').Room} deps.roomFor
 * @param {(levelId: number) => boolean} deps.onSolved stores it; true when it is new
 * @param {() => boolean} deps.restNow asked after a solved level: is it time to rest?
 * @param {() => boolean} deps.leftHanded the buttons stand at the other side
 * @param {() => void} deps.onHome
 * @param {() => void} deps.onShelf the shelf, after the last level
 * @param {typeof createPlayUi} [deps.createUi] a test passes its own, so that it needs no page
 */
export function createGame({
  root, board, audio, reader, levels, roomFor, onSolved, restNow, leftHanded, onHome, onShelf, createUi = createPlayUi,
}) {
  let level = null;
  let session = null;
  let busy = false;
  let queued = null;
  let run = 0;

  const following = () => levels[levels.indexOf(level) + 1] ?? null;

  const sfx = (name, detail) => guard(() => audio.sfx(name, detail));

  const ui = createUi(root, {
    onUndo: undo,
    onRestart: restart,
    onNext: () => start(following().id),
    onAgain: () => start(level.id),
    onHome: () => onHome(),
    onShelf: () => onShelf(),
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
    leftHanded,
    getHint: () => session.hint(),
    locate: (toy) => board.screenOf(toy),
    onPipSay(text, mood) {
      guard(() => audio.pipSay(text, mood));
      if (BOARD_MOODS.includes(mood)) board.pipMood(mood);
    },
  });

  function setBusy(next) {
    busy = next;
    ui.busy(next);
  }

  /** Forget the animation that is running and the tap that waits for it. */
  function cancel() {
    run += 1;
    setBusy(false);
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
    guard(() => audio.scene(level.room));
    ui.start(level);
    ui.pipAt(board.screenOf('pip'));
    refresh();
  }

  function finish() {
    const toy = shelfToy(level.id);
    const isNew = onSolved(level.id);
    const rest = restNow();
    sfx('solved');
    // Drawn now, while the confetti has hardly begun: drawn later it makes the confetti stutter.
    let picture = null;
    guard(() => {
      picture = board.portrait(toy.kind, toy.color);
    });
    const mine = run;
    const card = () => {
      // Step back, Start over or Home in the meantime: the card is no longer wanted.
      if (mine !== run) return;
      ui.solved({ toy, picture, isNew, last: !following(), rest });
    };
    window.setTimeout(card, isCalm() ? 0 : CHEER_MS);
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
    setBusy(true);
    let failed = false;
    try {
      await board.play(outcome, sfx);
    } catch (error) {
      failed = true;
      report(error);
    }
    if (mine !== run) return;
    setBusy(false);
    // The session has the tap already: after a failed animation, refresh() snaps the toys right.
    if (failed || outcome.type === 'drive') refresh();
    if (outcome.type === 'drive') {
      if (outcome.stuck) sfx('stuck');
      if (outcome.solved) finish();
    }
    const next = queued;
    queued = null;
    if (next !== null) tap(next);
  }

  function undo() {
    cancel();
    if (!session.undo()) return;
    sfx('undo');
    refresh();
  }

  function restart() {
    cancel();
    session.restart();
    sfx('button');
    ui.start(level);
    refresh();
  }

  return {
    start,
    tap,
    close() {
      cancel();
      session = null;
      level = null;
      ui.close();
    },
    update: (dt) => ui.update(dt),
    /** A level is open and not yet solved: this is the time that counts as play. */
    get running() { return Boolean(session) && !session.solved; },
    /** The board is still moving. */
    get busy() { return busy; },
    /** After a resize or a rotation. */
    relayout() {
      if (!level) return;
      board.setInsets(readInsets());
      ui.pipAt(board.screenOf('pip'));
    },
  };
}
