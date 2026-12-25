/** @file Whether the page is zoomed: what the finger handlers and the style sheet go by. */

/** Above this the page counts as zoomed: a scale is seldom exactly 1. */
const ZOOMED = 1.01;

/** @param {{ visualViewport?: { scale: number } | null } | null} [view] the window, where there is one */
export const isZoomed = (view) => (view?.visualViewport?.scale ?? 1) > ZOOMED;
