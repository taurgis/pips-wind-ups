/**
 * @file Settings, the language picker and the grown-ups corner, in one dialog.
 *
 * The grown-ups corner and its pages are behind the sum in words
 * (`ui/base/gate.js`). The pass lasts only while the corner is open and is never
 * stored. Each page inside the dialog is a layer on the device's back button.
 */

import './settings.css';
import { registerMessages, t } from '../../i18n/index.js';
import { openDialog } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { openGate } from '../base/gate.js';
import { icon } from '../base/icons.js';
import { openLayer } from '../base/layer.js';
import { childView } from './child.js';
import { grownupsView, PARTS } from './grownups.js';
import { languageView } from './language.js';
import messages from './messages.js';
import { PAGES } from './pages.js';
import { button } from './parts.js';
import { watchMore } from './more.js';
import { volumeView } from './volume.js';

registerMessages('settings', messages);

/** What a child can reach without the sum. */
const OPEN_VIEWS = ['main', 'language', 'volume'];
const TITLES = {
  main: 'settings.title', language: 'settings.language', volume: 'settings.volumeTitle', grownups: 'base.grownups',
};

/**
 * @param {import('../../contracts.js').SettingsCallbacks} callbacks
 * @returns {import('../../contracts.js').Screen}
 */
export function createSettings(callbacks) {
  let dialog = null;
  let body = null;
  let gate = null;
  /** The pages above the first one, each with the function that takes it off the back button. */
  let layers = [];
  let unlocked = false;
  /** Message key to show on the grown-ups page after something was done. */
  let note = '';
  /** The part of the grown-ups corner that is open. */
  let part = PARTS[0].id;
  let stopMore = () => {};
  /** Set while this dialog makes room for the sum, which is not a real close. */
  let stepping = false;
  /** The first page: the settings, or the picker alone for the start screen's globe. */
  let first = 'main';

  const current = () => (layers.length ? layers[layers.length - 1].view : first);

  const screen = {
    save: () => callbacks.getSave(),
    change(patch) {
      callbacks.onChange(patch);
      note = '';
      render();
    },
    crashAvailable: () => callbacks.crashAvailable(),
    exportSave: () => callbacks.onExport(),
    importSave: (text) => callbacks.onImport(text),
    storageWorks: () => callbacks.storageWorks(),
    reset: () => callbacks.onReset(),
    extraTime() {
      callbacks.onExtraTime();
      render();
    },
    /** As `change`, for what the page shows by itself already. */
    tune: (patch) => callbacks.onChange(patch),
    sfx: (name) => callbacks.onSfx(name),
    hasVoice: () => callbacks.hasVoice(),
    installWay: () => callbacks.installWay(),
    offlineReady: () => callbacks.offlineReady(),
    install: () => callbacks.onInstall(),
    openVolume: () => enter('volume'),
    openLanguages: () => enter('language'),
    openGrownups: () => {
      part = PARTS[0].id;
      throughGate('grownups');
    },
    part: () => part,
    showPart(id, focus = false) {
      part = id;
      note = '';
      render();
      if (focus) body.querySelector(`[data-key="tab-${id}"]`)?.focus();
    },
    note: () => note,
    openReset: () => throughGate('reset'),
    open: (view) => enter(view),
    up,
    done(key) {
      note = key;
      up();
    },
  };

  function content(view) {
    if (view === 'main') return childView(screen);
    if (view === 'volume') return volumeView(screen);
    if (view === 'language') {
      return languageView((id) => {
        callbacks.onChange({ locale: id, localeChosen: true });
        // Opened from the start screen, a choice goes straight back there.
        if (first === 'language') dialog.close();
        else up();
      });
    }
    if (view === 'grownups') return grownupsView(screen);
    return PAGES[view].view(screen);
  }

  /** Draw the page on top again, keeping the focus and the place on it. */
  function render() {
    if (!dialog) return;
    let view = current();
    if (!unlocked && !OPEN_VIEWS.includes(view)) view = 'main';
    const focused = document.activeElement?.getAttribute?.('data-key');
    const title = t(TITLES[view] ?? PAGES[view].title);
    dialog.card.setAttribute('aria-label', title);
    dialog.closeButton?.setAttribute('aria-label', t('base.close'));
    const header = el('header', { class: 'settings-head' }, [
      ...(view === first ? [] : [button({
        key: 'back', className: 'btn--small settings-back', 'aria-label': t('settings.back'),
        onClick: up, children: [icon('chevronBack', 'settings')],
      })]),
      el('h2', { text: title }),
    ]);
    body.className = `settings settings--${view}`;
    // The corner keeps one size, so that its parts do not move when another opens.
    dialog.card.className = `modal-card settings-card${view === 'grownups' ? ' settings-card--corner' : ''}`;
    // What is behind the sum may be zoomed; what a child reaches stays still (ui/base/zoom.js).
    dialog.overlay.setAttribute('data-grownup', String(!OPEN_VIEWS.includes(view)));
    body.replaceChildren(header, ...content(view));
    if (focused) body.querySelector(`[data-key="${focused}"]`)?.focus();
  }

  /** A new page starts at its top. */
  function show() {
    render();
    if (!dialog) return;
    dialog.card.scrollTop = 0;
    // The control that had the focus may be gone.
    if (!body.contains(document.activeElement)) dialog.closeButton?.focus();
  }

  function enter(view) {
    const layer = { view, leave: null };
    layers.push(layer);
    layer.leave = callbacks.onLayer('settings-page', () => {
      layers = layers.filter((other) => other !== layer);
      note = '';
      show();
    });
    show();
  }

  /** Back to the page below, by the game's own button. */
  function up() {
    layers.pop()?.leave();
    if (current() === 'main') unlocked = false;
    show();
  }

  function openShell() {
    dialog = openDialog({
      label: t('settings.title'),
      closeLabel: t('base.close'),
      cardClass: 'settings-card',
      onClose: () => {
        stopMore();
        if (stepping) return;
        dialog = null;
        finish();
      },
    });
    body = el('div', { class: 'settings' });
    dialog.card.append(body);
    render();
    stopMore = watchMore(dialog.card, body);
  }

  function finish() {
    for (const layer of layers.splice(0).reverse()) layer.leave();
    unlocked = false;
    note = '';
    callbacks.onClose();
  }

  /**
   * Ask the sum, then open `view`.
   *
   * @param {string} view
   * @param {() => void} [orElse] without the right answer: by default, back to where we were
   */
  function throughGate(view, orElse = openShell) {
    // Two dialogs over each other would both listen to Escape and Tab.
    stepping = true;
    dialog?.close();
    stepping = false;
    dialog = null;

    let passed = false;
    const opened = openLayer(callbacks.onLayer, 'gate', (leave) => openGate({
      onPass() {
        passed = true;
        unlocked = true;
        note = '';
        openShell();
        enter(view);
      },
      onClose() {
        leave();
        if (gate !== opened) return;
        gate = null;
        // `openGate` closes before it reports a pass.
        queueMicrotask(() => {
          if (!passed) orElse();
        });
      },
    }));
    gate = opened;
  }

  // Voices arrive late in some browsers: the switch for reading aloud follows.
  callbacks.onVoices(() => {
    if (current() === 'main' || (current() === 'grownups' && part === 'access')) render();
  });

  // The browser may offer to install, or finish storing the game, while this is open.
  callbacks.onInstallChange(() => {
    if (!dialog || current() !== 'grownups' || part !== 'game') return;
    render();
    // The button that was tapped may be gone.
    if (!dialog.card.contains(document.activeElement)) body.querySelector('[data-key="tab-game"]')?.focus();
  });

  return {
    open(name, options = {}) {
      if (dialog || gate) return;
      first = name === 'language' ? 'language' : 'main';
      part = PARTS.some((other) => other.id === options.part) ? options.part : PARTS[0].id;
      // Asked for the corner alone: without the answer nothing is left open.
      if (name === 'grownups') throughGate('grownups', finish);
      else openShell();
    },
    close() {
      if (gate) {
        const open = gate;
        gate = null;
        open.close();
        finish();
        return;
      }
      dialog?.close();
    },
  };
}
