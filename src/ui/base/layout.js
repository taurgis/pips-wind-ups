/** Space the play screen's buttons take, from the CSS variables and the safe areas. */
/**
 * On a phone on its side, where the buttons stand in columns, Pip and the chest
 * stand beside the mat: which side Pip takes, or 0 on every other screen.
 * @returns {-1|0|1}
 */
export function besideMat() {
  const page = document.documentElement;
  // A page without a style sheet, as in the tests in Node, has no columns.
  if (!(parseFloat(window.getComputedStyle(page).getPropertyValue?.('--hud-side')) > 0)) return 0;
  return page.classList.contains('left-handed') ? -1 : 1;
}

/** @returns {import('../../contracts.js').Insets} */
export function readInsets() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;'
    + 'padding:calc(var(--hud-top) + var(--safe-top)) calc(var(--hud-side) + var(--safe-right)) '
    + 'calc(var(--hud-bottom) + var(--safe-bottom)) calc(var(--hud-side) + var(--safe-left))';
  document.body.appendChild(probe);
  const style = window.getComputedStyle(probe);
  const insets = {
    top: parseFloat(style.paddingTop) || 0,
    right: parseFloat(style.paddingRight) || 0,
    bottom: parseFloat(style.paddingBottom) || 0,
    left: parseFloat(style.paddingLeft) || 0,
    beside: besideMat(),
  };
  probe.remove();
  return insets;
}
