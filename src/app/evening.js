/**
 * @file A tidied room ends in the evening (docs/fun-plan.md, F5). Leaving from
 * there, the start screen stays in evening colours until Play is tapped. Kept in
 * memory only: the next visit starts by day.
 */

let on = false;

export const dusk = () => { on = true; };
export const dawn = () => { on = false; };
export const isEvening = () => on;
