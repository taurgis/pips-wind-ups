/**
 * @file A tap on a button is answered with one soft sound, on every screen.
 *
 * Left out, so that no tap gives two: the buttons that have a sound of their own
 * (Step back, Start over, the switches for sound), the ones that read aloud, and
 * the sum for grown-ups, which stays quiet as a whole. With the sound off
 * `audio/` plays nothing.
 */

/** `data-key` of the buttons this file leaves alone. */
const OWN_SOUND = new Set(['undo', 'restart', 'sound', 'unmute', 'read-aloud']);

/**
 * @param {Pick<Document, 'addEventListener'>} page
 * @param {() => void} onPress
 */
export function watchButtons(page, onPress) {
  // On the way down: before the button's own handler changes or removes anything.
  page.addEventListener('click', (event) => {
    const button = /** @type {Element | null} */ (event.target)?.closest?.('.btn');
    if (!button || /** @type {HTMLButtonElement} */ (button).disabled) return;
    if (OWN_SOUND.has(button.getAttribute('data-key')) || button.closest('.gate-card')) return;
    onPress();
  }, true);
}
