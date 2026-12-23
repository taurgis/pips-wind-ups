/**
 * @file Marks the page once a key has been pressed, so that the focus ring
 * shows from then on (focus.css). One listener for the whole game.
 */

/** @internal @param {Window|undefined} view */
export function showRingOnKeys(view) {
  view?.addEventListener?.('keydown', () => view.document.documentElement.setAttribute('data-keys', ''), { capture: true, once: true });
}

showRingOnKeys(typeof window === 'undefined' ? undefined : window);
