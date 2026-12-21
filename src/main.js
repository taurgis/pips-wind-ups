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
import { exportSave, importSave, loadStore, resetProgress, saveStore } from './platform/store.js';
import { registerPwa } from './platform/pwa.js';
import { createEngine } from './render/engine/Engine.js';
import { roomFor } from './render/rooms/index.js';
import { createBoard } from './render/scene/BoardScene.js';
import { createShelfView } from './render/shelf/ShelfView.js';
import { onSystemCalm } from './ui/base/calm.js';
import { createHome } from './ui/home/index.js';
import { createSettings } from './ui/settings/index.js';
import { createGame } from './app/game.js';
import { createLoop } from './app/loop.js';
import { applyPreferences } from './app/preferences.js';
import { watchContext } from './app/recovery.js';
import { shelfEntries } from './app/shelf.js';
import { showStartupError } from './app/startup-error.js';

function boot() {
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
  const root = document.getElementById('ui-root');
  let save = loadStore();
  let updateReady = false;
  let pwa = null;
  let playing = false;

  const engine = createEngine(canvas, { quality: save.quality === 'auto' ? undefined : save.quality });
  const board = createBoard(engine);
  const audio = createAudio();
  const reader = createReader({ getLocale, isEnabled: () => save.readAloud });
  const parts = { audio, board };

  const change = (patch) => {
    save = { ...save, ...patch };
    saveStore(save);
    applyPreferences(save, parts);
  };

  const game = createGame({
    root, board, audio, reader, levels: LEVELS, roomFor,
    onSolved(levelId) {
      if (save.solved.includes(levelId)) return false;
      change({ solved: [...save.solved, levelId] });
      return true;
    },
    onHome: showHome,
  });

  const input = createTapInput(canvas, board, { onTap: game.tap });

  const home = createHome(root, {
    getState: () => ({
      solved: save.solved,
      muted: save.muted,
      updateReady,
      levels: LEVELS.map(({ id, room }) => ({ id, room })),
      shelf: shelfEntries(LEVELS, save.solved),
    }),
    onPlay(levelId) {
      playing = true;
      home.close();
      loop.cover('home', false);
      input.setEnabled(true);
      game.start(levelId);
    },
    onSettings() {
      loop.cover('settings', true);
      input.setEnabled(false);
      settings.open('settings');
    },
    onSound: (muted) => change({ muted, soundChosen: true }),
    onUpdate: () => pwa?.applyUpdate(),
    createShelfView,
  });

  const settings = createSettings(root, {
    getSave: () => save,
    onChange: change,
    onReset() {
      save = resetProgress(save);
    },
    onExport: exportSave,
    onImport(text) {
      const imported = importSave(text);
      if (!imported) return false;
      save = imported;
      applyPreferences(save, parts);
      return true;
    },
    crashAvailable: () => Boolean(import.meta.env?.VITE_SENTRY_DSN),
    onClose() {
      loop.cover('settings', false);
      input.setEnabled(playing);
      if (!playing) showHome();
    },
  });

  function showHome() {
    playing = false;
    input.setEnabled(false);
    loop.cover('home', true);
    audio.scene('menu');
    home.open('start');
  }

  const loop = createLoop({
    board(dt) {
      board.update(dt);
      engine.render();
    },
    always: (dt) => game.update(dt),
    onHidden: () => audio.suspend(),
    onVisible: () => audio.resume(),
  });

  watchContext(canvas, {
    onLost: () => loop.cover('lost', true),
    // Three.js uploads models and materials again by itself.
    onRestored: () => loop.cover('lost', false),
  });
  window.addEventListener('resize', () => {
    engine.resize();
    game.relayout();
  });
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  onSystemCalm(() => applyPreferences(save, parts));

  applyPreferences(save, parts);
  showHome();
  loop.start();
  document.getElementById('loading')?.classList.add('is-hidden');

  registerPwa({
    canApply: () => !playing,
    onUpdateReady() {
      updateReady = true;
      if (!playing) home.open('start');
    },
  }).then((registered) => {
    pwa = registered;
  }).catch((error) => console.warn('No offline support this time', error));
}

// public/unsupported.js sets the flag on a browser that cannot run the game.
if (!window.__PIP_UNSUPPORTED__) {
  try {
    boot();
  } catch (error) {
    showStartupError(error);
  }
}
