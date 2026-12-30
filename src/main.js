/**
 * @file Wiring only: build every module and connect the screens.
 */

import './polyfills.js';
import './ui/base/index.css';
import { createAudio } from './audio/index.js';
import { createReader } from 'pips-engine/audio/read-aloud.js';
import 'pips-engine/feel/passage.css';
import 'pips-engine/feel/touch.css';
import { createPassage } from 'pips-engine/feel/passage.js';
import { createTouchMarks } from 'pips-engine/feel/touch.js';
import { createTapInput } from './input/TapInput.js';
import { getLocale } from './i18n/index.js';
import { LEVELS } from './levels/index.js';
import { createBackNavigation } from 'pips-engine/platform/back-navigation.js';
import { createInstall } from 'pips-engine/platform/shell.js';
import { registerPwa } from './platform/pwa.js';
import { createEngine } from './render/engine/Engine.js';
import { roomFor } from './render/rooms/index.js';
import { createBoard } from './render/scene/BoardScene.js';
import { visitOf } from './shared/campaign.js';
import { onSystemContrast } from 'pips-engine/ui/base/contrast.js';
import { isCalm, onSystemCalm } from './ui/base/calm.js';
import { isDialogOpen } from './ui/base/dialog.js';
import { watchTurn } from './ui/base/turn.js';
import { guardGhostTaps } from './ui/base/ghost-taps.js';
import { countSlidTaps } from './ui/base/slid-taps.js';
import { guardZoom } from 'pips-engine/ui/base/zoom.js';
import { watchButtons } from './app/button-sound.js';
import { createAnswer } from './app/answer.js';
import { createBoardStops } from './app/board-stops.js';
import { createGame } from './app/game.js';
import { createLoop } from 'pips-engine/app/loop.js';
import { onNewSize } from 'pips-engine/app/on-new-size.js';
import { createMake } from './app/make.js';
import { createMenus } from './app/menus.js';
import { createPlayTime } from 'pips-engine/app/play-time.js';
import { applyPreferences, applyToBoard } from 'pips-engine/app/preferences.js';
import { watchContext } from './app/recovery.js';
import { showStartupError } from './app/startup-error.js';
import { createState } from './app/state.js';
import { attachTestHook } from 'pips-engine/app/test-hook.js';
import { createWarmUp, prepareNext } from './app/warm-up.js';
import { readInsets } from './ui/base/layout.js';

/** The room of a level, in the light of this visit to it. */
const roomAt = (room, levelId) => roomFor(room, visitOf(levelId));
/** The wave between two screens, and the foam that goes before it: two colours of the confetti. */
const WAVE = /** @type {const} */ (['#2ec4b6', '#ffc53d']);

function boot() {
  // Before anything else listens for taps.
  guardGhostTaps();
  countSlidTaps();
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
  const root = document.getElementById('ui-root');
  // First: the browser offers to install early, and only once.
  const install = createInstall();
  let pwa = null;
  let playing = false;
  let leaveLevel = () => {};
  let state = null;

  // The 3D side waits until the start screen is on the screen: the warm-up makes
  // it then, or the tap on Play if that comes first.
  let engine = null;
  /** @type {{ board: ReturnType<typeof createBoard>, game: ReturnType<typeof createGame>,
   *   input: ReturnType<typeof createTapInput>, make: ReturnType<typeof createMake>,
   *   stops: ReturnType<typeof createBoardStops> } | null} */
  let stage = null;
  const audio = createAudio();
  const reader = createReader({
    getLocale,
    isEnabled: () => state.save.readAloud,
    isMuted: () => state.save.muted,
  });
  const parts = { audio, board: null };
  const back = createBackNavigation();
  const playTime = createPlayTime(() => state);
  // From one level to the next behind a wave, and an answer to every touch.
  const passage = createPassage({ colours: WAVE, calm: isCalm });
  const marks = createTouchMarks({ sound: () => audio.sfx('tick'), calm: isCalm });
  const answer = createAnswer({ marks, board: () => stage.board });
  const pass = (swap) => passage.go(swap);
  const warmUp = createWarmUp(function* steps() {
    yield () => orExplain(openEngine);
    if (!engine) return;
    yield () => orExplain(openStage);
    if (!stage) return;
    stage.board.setInsets(readInsets()); // so that it builds the room for this screen
    yield* prepareNext(stage.board, LEVELS, state.save.solved, roomAt);
  });

  const loop = createLoop({
    motion: () => stage?.board ?? {},
    beat: () => engine?.beat ?? 0,
    board(dt, lively) {
      if (!stage) return;
      stage.board.update(dt);
      engine.render(lively);
    },
    always(dt) {
      stage?.game.update(dt);
      stage?.stops.update(dt);
      // Making a mat counts as play, as a level does.
      if (playing && (stage.game.running || stage.make.running) && playTime.add(dt)) {
        stage.game.timeUp();
        stage.make.timeUp();
      }
    },
    onHidden: () => audio.suspend(),
    onVisible: () => audio.resume(),
  });

  const menus = createMenus({
    root, back, reader, loop, install, levels: LEVELS, pass,
    state: () => state,
    playing: () => playing,
    onPlay(levelId) {
      warmUp.stop();
      const ready = orExplain(openStage);
      if (!ready) return;
      playing = true;
      loop.cover('home', false);
      ready.input.setEnabled(true);
      leaveLevel = back.push('level', () => leaveGame());
      ready.game.start(levelId);
    },
    onMake() {
      warmUp.stop();
      const ready = orExplain(openStage);
      if (!ready) return;
      playing = true;
      loop.cover('home', false);
      ready.make.open();
    },
    onUpdate: () => pwa?.applyUpdate(),
    onForget: () => stage?.game.forget(),
    onSettingsClosed: () => showHome(),
    sfx: (name, detail) => audio.sfx(name, detail),
  });
  // Kept while the sound wakes: the tap that asks for it is often the one that wakes it.
  watchButtons(document, () => audio.sfx('button', { keep: true }));

  const openEngine = () => (engine ??= createEngine(canvas, {}));

  /** The board, and what cannot be without it. */
  function openStage() {
    if (stage) return stage;
    const board = createBoard(openEngine());
    const game = createGame({
      root, board, audio, reader, levels: LEVELS, roomFor: roomAt,
      // With every solved level: the card says which mats are open now.
      onSolved: (levelId, moments) => ({ ...state.solved(levelId, moments), solved: state.save.solved }),
      restNow: () => playTime.done(),
      onMoreTime: menus.moreTime,
      leftHanded: () => state.save.leftHanded,
      onSoundOn: () => state.change({ muted: false, soundChosen: true }),
      onHome: leaveGame,
      onShelf: () => leaveGame('shelf'),
      releaseFingers: () => input.release(),
      restTaps: () => input.rest(),
      pass,
      dropped: answer.dropped,
      halfway: { get: () => state.save.halfway, set: (next) => state.keepHalfway(next) },
    });
    const input = createTapInput(canvas, board, { onTap: game.tap, onLook: game.look, onMiss: answer.miss });
    // A level on the screen switches it on.
    input.setEnabled(false);
    applyToBoard(state.save, board);
    parts.board = board;
    const make = createMake({
      root, canvas, board, audio, reader, game, back, loop, roomFor: roomAt, state: () => state,
      taps: input.setEnabled,
      allow: menus.allow,
      onLeave() {
        playTime.store();
        showHome('rooms', 'mats');
      },
    });
    stage = { board, game, input, make, stops: createBoardStops({ root, canvas, board, game, input }) };
    return stage;
  }

  /** A browser that cannot draw after all says so, as at a start that fails. */
  function orExplain(open) {
    try {
      return open();
    } catch (error) {
      showStartupError(error);
      return null;
    }
  }

  /** @param {'start'|'shelf'|'rooms'} [name] @param {string} [from] */
  function showHome(name, from) {
    passage.drop();
    playing = false;
    stage?.input.setEnabled(false);
    loop.cover('home', true);
    audio.scene('menu');
    menus.showHome(name, from);
  }

  /** From a level to the start screen or the shelf, by a button or the device's back. */
  function leaveGame(to) {
    leaveLevel();
    playTime.store();
    stage.game.close();
    // From a mat of the child's own, when the day is used up.
    stage.make.close();
    showHome(to);
  }

  state = createState(parts, { onApplied: menus.applied, onCrash: menus.crashed, onTakenOver: menus.takenOver });
  watchContext(canvas, {
    onLost: () => loop.cover('lost', true),
    // Three.js uploads models and materials again by itself.
    onRestored: () => {
      loop.cover('lost', false);
      stage?.board.stir();
    },
  });
  onNewSize(canvas, () => {
    engine?.resize();
    stage?.game.relayout();
    stage?.make.relayout();
  });
  guardZoom();
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  onSystemCalm(() => applyPreferences(state.save, state.save, parts));
  onSystemContrast(() => applyPreferences(state.save, state.save, parts));

  state.apply();
  showHome();
  loop.start();
  // On a phone on its side the game waits, after the language of the save is set.
  watchTurn({ hold: loop.hold, reader });
  // It fades away, except with calm motion (index.html, ui/base/base.css).
  document.getElementById('loading')?.classList.add('is-done');
  warmUp.start();
  attachTestHook({
    screenOf: (what) => stage.board.screenOf(what),
    busy: () => Boolean(stage?.game.busy) || passage.busy,
    drawn: () => ({ ...openEngine().renderer.info.render, quality: openEngine().preset }),
    fresh: () => Boolean(stage?.input.fresh),
    marked: () => stage?.board.marked ?? -1,
    setQuality: (preset) => openStage().board.setQuality(preset),
  });

  // A reload would lose the level, or what a grown-up is typing in a dialog.
  registerPwa({ canApply: () => !playing && !isDialogOpen(), onUpdateReady: menus.updateReady })
    .then((registered) => {
      pwa = registered;
    })
    .catch((error) => console.warn('No offline support this time', error));
}

// The engine's unsupported.js, which the build puts in front of the game, sets the flag on a browser that cannot run the game.
if (!window.__PIP_UNSUPPORTED__) {
  try {
    boot();
  } catch (error) {
    showStartupError(error);
  }
}
