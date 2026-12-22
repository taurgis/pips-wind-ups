/**
 * @file Putting the game on the device. Only a grown-up is offered this, in the
 * corner behind the sum: the browser's own offer is caught here, so that it
 * never appears to a child by itself.
 *
 * Make this at the start of `boot()`: the browser makes its offer once, early.
 */

const IN_ITS_OWN_WINDOW = ['(display-mode: standalone)', '(display-mode: minimal-ui)'];

/** Opened from the home screen, or as an app on a computer. */
function standalone(win, nav) {
  return nav.standalone === true || IN_ITS_OWN_WINDOW.some((query) => win.matchMedia?.(query)?.matches);
}

/**
 * Every browser on an iPhone or iPad: none of them offers to install, and all of
 * them leave it to the share menu. An iPad says it is a Mac, but a Mac has no
 * touch screen.
 */
function onIOS(nav) {
  return /iPhone|iPad|iPod/.test(nav.userAgent || '')
    || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
}

/**
 * @param {Object} [platform] the browser, or stand-ins in a test
 * @returns {{ way(): import('../contracts.js').InstallWay, offlineReady(): boolean,
 *             ask(): Promise<void>, onChange(listener: () => void): void }}
 */
export function createInstall({ win = window, nav = win.navigator } = {}) {
  /** The browser's offer, which works once. */
  let offer = null;
  let installed = standalone(win, nav);
  let offline = false;
  const listeners = [];
  const changed = () => listeners.forEach((listener) => listener());

  win.addEventListener('beforeinstallprompt', (event) => {
    // Without this Chrome may put its own install bar in front of a child.
    event.preventDefault();
    offer = event;
    changed();
  });
  win.addEventListener('appinstalled', () => {
    offer = null;
    installed = true;
    changed();
  });
  // A worker is only active once every file of the game is stored. It waits for
  // ever where there is no worker, and then nothing is promised.
  nav.serviceWorker?.ready.then(() => {
    offline = true;
    changed();
  });

  return {
    way() {
      if (installed) return 'installed';
      if (offer) return 'prompt';
      return onIOS(nav) ? 'ios' : 'browser';
    },
    offlineReady: () => offline,
    /** The browser's own question. Call it from a tap. */
    async ask() {
      const asked = offer;
      if (!asked) return;
      offer = null;
      try {
        await asked.prompt();
        await asked.userChoice;
      } catch (error) {
        console.warn('The browser would not ask about installing', error);
      }
      changed();
    },
    onChange(listener) {
      listeners.push(listener);
    },
  };
}
