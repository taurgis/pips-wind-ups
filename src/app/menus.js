/**
 * @file The screens around a level: start, settings and the cards over them.
 */

import { t } from '../i18n/index.js';
import { levelLimits } from 'pips-engine/platform/play-limits.js';
import { crashReportsAvailable } from '../platform/crash-reports.js';
import { exportSave, importSave, resetProgress, storageWorks } from '../platform/store.js';
import { createShelfView } from '../render/shelf/ShelfView.js';
import { limitReached } from '../shared/play-time.js';
import { openLayer } from '../ui/base/layer.js';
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
 * @param {() => void} deps.onSettingsClosed
 * @param {import('../contracts.js').Audio['sfx']} deps.sfx
 */
export function createMenus({
  root, back, reader, install, levels, state, loop, onPlay, onMake, playing, onUpdate, onSettingsClosed, sfx, pass = (swap) => swap(),
}) {
  let updateReady = false;
  let crashed = false;
  let leaveSettings = () => {};

  const prompts = createPrompts({
    onLayer: back.push,
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
  });

  /** A choice from a screen. Switching the sound on is answered at once: Pip says hello. */
  function choose(patch) {
    const wasMuted = state().save.muted;
    state().change(patch);
    if (wasMuted && patch.muted === false) {
      // Chirps only: the words give Pip's line its rhythm and are not shown.
      sfx('wake', { keep: true, then: { text: t('home.soundOn'), mood: 'cheer' } });
    }
  }

  const answerSound = (muted) => choose({ muted, soundChosen: true });

  /** More play time today, stored at once. */
  function giveExtraTime() {
    state().keep({ playToday: levelLimits.more(state().save) });
    state().store();
  }

  /** The sum, and then more time. @param {() => void} granted runs after the right answer only */
  function moreTime(granted) {
    prompts.askGrownUp(() => {
      giveExtraTime();
      granted();
    });
  }

  /**
   * @param {'settings'|'grownups'|'language'} name the grown-ups' corner asks the sum first
   * @param {{ part?: string }} [options] which part of the corner
   */
  function openSettings(name, options) {
    loop.cover('settings', true);
    openLayer(back.push, 'settings', (leave) => {
      leaveSettings = leave;
      settings.open(name, options);
      return settings;
    });
  }

  function askAboutCrash() {
    const { crashReports, crashPromptDismissed } = state().save;
    // Never over an open level: the question waits for the start screen.
    if (!crashed || playing() || crashReports || crashPromptDismissed) return;
    crashed = false;
    prompts.crash({
      // The switch is in the corner, beside what is sent; it stays off until a grown-up turns it on.
      onGrownups: () => openSettings('grownups', { part: 'about' }),
      onNo: () => state().change({ crashPromptDismissed: true }),
    });
  }

  /** The shelf, with what each toy was for in the language on screen. */
  function shelf() {
    const page = shelfPage(state().save);
    const told = (toy) => ({ ...toy, line: t(toy.line) });
    return { ...page, rooms: page.rooms.map(told), moments: page.moments.map(told) };
  }

  /** Today's time is used up: Play says so, and a grown-up can add some right there. */
  function allow(go) {
    if (limitReached(state().save)) {
      prompts.tired({ onMoreTime: () => moreTime(() => prompts.added({ onPlay: () => allow(go) })) });
      return;
    }
    go();
  }

  /** From the start screen or the rooms to what is played. `through` hides the cut. */
  const enter = (go, through = (swap) => swap()) => allow(() => through(() => {
    dawn();
    home.close();
    go();
  }));

  const home = createHome(root, {
    getState: () => {
      const { solved, muted, soundChosen } = state().save;
      return {
        solved,
        muted,
        soundChosen,
        updateReady,
        evening: isEvening(),
        levels,
        get shelf() { return shelf(); },
      };
    },
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
    onPlay(levelId) {
      // Playing without answering is a no: the question comes once.
      if (!state().save.soundChosen) answerSound(true);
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

  const settings = createSettings({
    getSave: () => state().save,
    onChange: choose,
    onReset: () => state().replace(resetProgress(state().save)),
    onExport: exportSave,
    onImport(text) {
      const { status, save } = importSave(text);
      if (status === 'ok') state().replace(save);
      return status;
    },
    storageWorks,
    hasVoice: () => reader.hasVoice(),
    onVoices: (listener) => reader.onVoices(listener),
    onSfx: sfx,
    installWay: () => install.way(),
    offlineReady: () => install.offlineReady(),
    onInstall: () => install.ask(),
    onInstallChange: (listener) => install.onChange(listener),
    onExtraTime: giveExtraTime,
    onLayer: back.push,
    crashAvailable: crashReportsAvailable,
    onClose() {
      leaveSettings();
      loop.cover('settings', false);
      onSettingsClosed();
    },
  });

  return {
    moreTime,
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
    crashed() {
      crashed = true;
      askAboutCrash();
    },
    updateReady() {
      updateReady = true;
      if (!playing()) home.refresh();
    },
    /** Another tab stored a save: the start screen shows its progress. */
    takenOver() {
      if (!playing()) home.refresh();
    },
  };
}
