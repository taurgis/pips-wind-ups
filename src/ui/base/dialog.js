/**
 * @file The one dialog shell: backdrop, card, close button, Escape, focus trap
 * and focus back to the opener. Taken from Pip's Pocket Forts.
 */

import { iconMarkup } from './icons.js';
import './register.js';

const FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

function isVisibleFocusable(el) {
  if (!el || el.hidden) return false;
  if (typeof el.closest === 'function' && el.closest('[hidden], .is-hidden')) return false;
  return true;
}

let openCount = 0;

/** A dialog lies over the screens: what is under it can rest and leaves the focus alone. */
export const isDialogOpen = () => openCount > 0;

/**
 * Open a modal dialog using the shared core chrome and keyboard focus trap.
 *
 * @param {object} options
 * @param {string} options.label Accessible dialog name (`aria-label`).
 * @param {string} options.closeLabel Accessible label for the close button.
 * @param {string} [options.overlayClass] Extra class name(s) on the overlay wrapper.
 * @param {string} [options.cardClass] Extra class name(s) on the `.modal-card` dialog.
 * @param {boolean} [options.calm] Suppresses entrance animation when calm motion is active.
 * @param {string} [options.contentHtml] Inner HTML appended after the shared close button.
 * @param {string|((card: HTMLElement) => HTMLElement|null)} [options.initialFocus]
 * @param {(event: KeyboardEvent) => void} [options.onKeyDown] Extra key handler (e.g. arrow paging).
 * @param {(options?: any) => void} [options.onClose] Called once when the dialog closes.
 * @param {Document} [options.doc] Document override for tests.
 */
export function openDialog({
  label,
  closeLabel,
  overlayClass = '',
  cardClass = '',
  calm = false,
  contentHtml = '',
  initialFocus = '.modal-close',
  onKeyDown = null,
  onClose = null,
  doc = document,
}) {
  const opener = /** @type {HTMLElement} */ (doc.activeElement);
  const overlay = doc.createElement('div');
  overlay.className = ['modal', overlayClass, calm ? 'is-calm' : ''].filter(Boolean).join(' ');
  overlay.setAttribute('role', 'presentation');

  const backdrop = doc.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('data-dialog-close', '');

  const card = doc.createElement('section');
  card.className = ['modal-card', cardClass].filter(Boolean).join(' ');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-label', label);
  card.innerHTML = `<button type="button" class="btn btn--small modal-close" data-dialog-close aria-label="${closeLabel}">${iconMarkup('close')}</button>
      ${contentHtml}`;

  overlay.appendChild(backdrop);
  overlay.appendChild(card);

  const closeButton = card.querySelector('.modal-close');
  let closed = false;

  /** @returns {HTMLElement[]} */
  function focusables() {
    return /** @type {HTMLElement[]} */ ([...card.querySelectorAll(FOCUSABLE)]).filter(isVisibleFocusable);
  }

  function close(options) {
    if (closed) return;
    closed = true;
    openCount -= 1;
    overlay.remove();
    doc.removeEventListener('keydown', handleKeyDown, true);
    onClose?.(options);
    if (opener && opener.isConnected !== false) opener.focus?.();
  }

  function handleKeyDown(event) {
    if (closed) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === 'Tab') {
      const items = focusables();
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = /** @type {HTMLElement} */ (doc.activeElement);
      const inside = typeof card.contains === 'function' ? card.contains(active) : items.includes(active);
      if (event.shiftKey) {
        if (!inside || active === first) {
          last.focus();
          event.preventDefault();
        }
      } else if (!inside || active === last) {
        first.focus();
        event.preventDefault();
      }
      return;
    }
    onKeyDown?.(event);
  }

  overlay.addEventListener('click', (event) => {
    const closer = /** @type {Element} */ (event.target)?.closest?.('[data-dialog-close]');
    if (closer) close();
  });

  doc.body.appendChild(overlay);
  openCount += 1;
  doc.addEventListener('keydown', handleKeyDown, true);

  const focusInitial = () => {
    if (closed) return;
    const target = typeof initialFocus === 'function'
      ? initialFocus(card)
      : /** @type {HTMLElement} */ (card.querySelector(initialFocus));
    /** @type {HTMLElement} */ (target || closeButton)?.focus?.();
  };

  focusInitial();
  return { overlay, card, closeButton, close, focusInitial };
}
