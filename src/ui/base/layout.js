/** Space the play screen's buttons take, from the CSS variables and the safe areas. */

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
  };
  probe.remove();
  return insets;
}
