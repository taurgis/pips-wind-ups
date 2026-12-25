/**
 * @file Says when a card goes on below the screen: it sets `data-more` while
 * there is something left to scroll to. A card that ends between two rows looks
 * finished, and Language and Grown-ups stood under it unseen.
 */

/** Less than this is a border or a rounding, not something to see. */
const SLACK = 8;

/**
 * @param {HTMLElement} card the one that scrolls
 * @param {HTMLElement} content what it holds: its size changes with the page on it
 * @param {Window & typeof globalThis} [win]
 * @returns {() => void} stop watching
 */
export function watchMore(card, content, win = globalThis.window) {
  const mark = () => card.toggleAttribute?.('data-more', card.scrollHeight - card.clientHeight - card.scrollTop > SLACK);
  card.addEventListener('scroll', mark, { passive: true });
  // Also after the phone has turned, another page or another language.
  const sizes = win?.ResizeObserver ? new win.ResizeObserver(mark) : null;
  sizes?.observe(card);
  sizes?.observe(content);
  mark();
  return () => {
    sizes?.disconnect();
    card.removeEventListener?.('scroll', mark);
  };
}
