/**
 * @file Wiring only: build every module and connect the screens.
 */

import './polyfills.js';
import './ui/base/index.css';
import { createAudio } from './audio/index.js';
import { createReader } from './audio/read-aloud.js';
import { createTapInput } from './input/TapInput.js';
import { getLocale } from './i18n/index.js';
import { LEVELS } from './levels/index.js';
import { createBackNavigation } from './platform/back-navigation.js';
import { registerPwa } from './platform/pwa.js';
import { createEngine } from './render/engine/Engine.js';
import { roomFor } from './render/rooms/index.js';
import { createBoard } from './render/scene/BoardScene.js';
import { onSystemCalm } from './ui/base/calm.js';
import { isDialogOpen } from './ui/base/dialog.js';
import { createGame } from './app/game.js';
import { createLoop } from './app/loop.js';
import { createMenus } from './app/menus.js';
import { createPlayTime } from './app/play-time.js';
import { applyPreferences } from './app/preferences.js';
import { watchContext } from './app/recovery.js';
import { showStartupError } from './app/startup-error.js';
import { createState } from './app/state.js';
import { attachTestHook } from './app/test-hook.js';
import { createWarmUp, prepareNext } from './app/warm-up.js';

function boot() {
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
  const root = document.getElementById('ui-root');
  let pwa = null;
  let playing = false;
  let leaveLevel = () => {};
  let state = null;

  const engine = createEngine(canvas, {});
  const board = createBoard(engine);
  const audio = createAudio();
  const reader = createReader({ getLocale, isEnabled: () => state.save.readAloud });
  const parts = { audio, board };
  const back = createBackNavigation();
  const playTime = createPlayTime(() => state);
  const warmUp = createWarmUp(() => prepareNext(board, LEVELS, state.save.solved, roomFor));

  const loop = createLoop({
    motion: () => board,
    board(dt, lively) {
      board.update(dt);
      engine.render(lively);
    },
    always(dt) {
      game.update(dt);
      if (playing && game.running) playTime.add(dt);
    },
    onHidden: () => audio.suspend(),
    onVisible: () => audio.resume(),
  });

  const menus = createMenus({
    root, back, reader, loop, levels: LEVELS,
    state: () => state,
    playing: () => playing,
    onPlay(levelId) {
      warmUp.stop();
      playing = true;
      loop.cover('home', false);
      input.setEnabled(true);
      leaveLevel = back.push('level', () => leaveGame());
      game.start(levelId);
    },
    onUpdate: () => pwa?.applyUpdate(),
    onSettingsClosed: () => showHome(),
    sfx: (name) => audio.sfx(name),
  });

  const game = createGame({
    root, board, audio, reader, levels: LEVELS, roomFor,
    onSolved(levelId) {
      if (state.save.solved.includes(levelId)) return false;
      state.change({ solved: [...state.save.solved, levelId] });
      return true;
    },
    restNow: () => playTime.levelDone(),
    leftHanded: () => state.save.leftHanded,
    onHome: leaveGame,
    onShelf: () => leaveGame('shelf'),
  });

  const input = createTapInput(canvas, board, { onTap: game.tap });

  /** @param {'start'|'shelf'} [name] */
  function showHome(name) {
    playing = false;
    input.setEnabled(false);
    loop.cover('home', true);
    audio.scene('menu');
    menus.showHome(name);
  }

  /** From a level to the start screen or the shelf, by a button or the device's back. */
  function leaveGame(to) {
    leaveLevel();
    playTime.store();
    game.close();
    showHome(to);
  }

  state = createState(parts, { onApplied: menus.applied, onCrash: menus.crashed, onTakenOver: menus.takenOver });
  watchContext(canvas, {
    onLost: () => loop.cover('lost', true),
    // Three.js uploads models and materials again by itself.
    onRestored: () => {
      loop.cover('lost', false);
      board.stir();
    },
  });
  window.addEventListener('resize', () => {
    engine.resize();
    game.relayout();
  });
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  onSystemCalm(() => applyPreferences(state.save, state.save, parts));

  state.apply();
  showHome();
  loop.start();
  document.getElementById('loading')?.classList.add('is-hidden');
  warmUp.start();
  attachTestHook({
    screenOf: board.screenOf,
    busy: () => game.busy,
    drawn: () => ({ ...engine.renderer.info.render, quality: engine.preset }),
    marked: () => board.marked,
    setQuality: board.setQuality,
  });

  // A reload would lose the level, or what a grown-up is typing in a dialog.
  registerPwa({ canApply: () => !playing && !isDialogOpen(), onUpdateReady: menus.updateReady })
    .then((registered) => {
      pwa = registered;
    })
    .catch((error) => console.warn('No offline support this time', error));
}

// public/unsupported.js sets the flag on a browser that cannot run the game.
if (!window.__PIP_UNSUPPORTED__) {
  try {
    boot();
  } catch (error) {
    showStartupError(error);
  }
}
