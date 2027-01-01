/**
 * @file The screens around a level: start, settings and the cards over them.
 * What lies over any Pip game is pips-engine's `app/around.js`.
 */

import { t } from '../i18n/index.js';
import { createAround } from 'pips-engine/app/around.js';
import { levelLimits } from 'pips-engine/platform/play-limits.js';
import { crashReportsAvailable } from '../platform/crash-reports.js';
import { exportSave, importSave, resetProgress, storageWorks } from '../platform/store.js';
import { chooseMats } from '../ui/home/progress.js';
import { progressOf } from './progress.js';
import { createShelfView } from '../render/shelf/ShelfView.js';
import { createHome } from '../ui/home/index.js';
import { createPrompts } from '../ui/prompts/index.js';
import { createSettings } from '../ui/settings/index.js';
import { dawn, isEvening } from './evening.js';
import { shelfPage } from './shelf.js';

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {{ push(kind: string, onBack: () => void): () => void }} deps.back
 * @param {import('../contracts.js').Reader} deps.reader
 * @param {ReturnType<typeof import('pips-engine/platform/shell.js').createInstall>} deps.install
 * @param {import('../contracts.js').Level[]} deps.levels
 * @param {() => ReturnType<typeof import('./state.js').createState>} deps.state
 * @param {{ cover(name: string, covered: boolean): void }} deps.loop
 * @param {(levelId: number) => void} deps.onPlay
 * @param {(swap: () => void) => unknown} [deps.pass] goes over to the level with no hard cut
 * @param {() => void} deps.onMake the mats of the child's own
 * @param {() => boolean} deps.playing a level is on the screen
 * @param {() => void} deps.onUpdate
 * @param {() => void} deps.onForget progress was reset or restored
 * @param {() => void} deps.onSettingsClosed
 * @param {import('../contracts.js').Audio['sfx']} deps.sfx
 */
export function createMenus({
  root, back, reader, install, levels, state, loop, onPlay, onMake, playing, onUpdate, onForget, onSettingsClosed, sfx, pass = (swap) => swap(),
}) {
  const around = createAround({
    back,
    reader,
    install,
    state,
    playing,
    sfx,
    onForget,
    createPrompts,
    createSettings,
    limits: levelLimits,
    store: { exportSave, importSave, resetProgress, storageWorks },
    crashAvailable: crashReportsAvailable,
    more: { progress: () => progressOf(state().save, levels.length, chooseMats(levels, state().save.solved).next) },
    // Switching the sound on is answered at once: Pip says hello. Chirps only: the words give his line its
    // rhythm and are not shown.
    onSoundOn: () => sfx('wake', { keep: true, then: { text: t('home.soundOn'), mood: 'cheer' } }),
    onOpenSettings: () => loop.cover('settings', true),
    onSettingsClosed() {
      loop.cover('settings', false);
      onSettingsClosed();
    },
  });
  const { allow, openSettings, askAboutCrash } = around;

  const answerSound = (muted) => around.choose({ muted, soundChosen: true });

  /** The shelf, with what each toy was for in the language on screen. */
  function shelf() {
    const page = shelfPage(state().save);
    const told = (toy) => ({ ...toy, line: t(toy.line) });
    return { ...page, rooms: page.rooms.map(told), moments: page.moments.map(told) };
  }

  /** From the start screen or the rooms to what is played. `through` hides the cut. */
  const enter = (go, through = (swap) => swap()) => allow(() => through(() => {
    dawn();
    home.close();
    go();
  }));

  const home = createHome(root, {
    getState: () => {
      const { solved, muted, soundChosen, quality } = state().save;
      return {
        quality,
        solved,
        muted,
        soundChosen,
        updateReady: around.updateReady,
        evening: isEvening(),
        levels,
        get shelf() { return shelf(); },
      };
    },
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
    onPlay(levelId) {
      around.noIfUnasked();
      enter(() => onPlay(levelId), pass);
    },
    onMats: () => enter(onMake),
    onSettings: () => openSettings('settings'),
    onLanguage: () => openSettings('language'),
    onSfx: sfx,
    onSound: answerSound,
    onUpdate,
    onLayer: back.push,
    createShelfView,
  });
  around.mountSettings();

  return {
    moreTime: around.moreTime,
    allow,
    /** @param {'start'|'shelf'|'rooms'} [name] @param {string} [from] the screen left, for the focus */
    showHome(name = 'start', from = undefined) {
      home.open(name, from);
      askAboutCrash();
    },
    /** A choice was applied, maybe one that the start screen shows. */
    applied() {
      home.syncSound();
    },
    crashed: around.crashed,
    updateReady() {
      around.newVersion();
      if (!playing()) home.refresh();
    },
    /** Another tab stored a save: the start screen shows its progress. */
    takenOver() {
      if (!playing()) home.refresh();
    },
  };
}
