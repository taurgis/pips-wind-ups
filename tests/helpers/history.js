/**
 * A window and history for the real back navigation. As in a browser, the
 * `popstate` after `go` comes late: in a later task, not in the same one.
 */
export function lateHistory() {
  const listeners = new Set();
  const entries = [null];
  let index = 0;

  const move = (to) => {
    index = to;
    for (const listener of [...listeners]) listener({ state: entries[index] });
  };
  const win = {
    addEventListener: (_type, listener) => listeners.add(listener),
    removeEventListener: (_type, listener) => listeners.delete(listener),
  };
  const history = {
    get state() { return entries[index]; },
    pushState(state) {
      entries.splice(index + 1, entries.length, state);
      index += 1;
    },
    replaceState(state) { entries[index] = state; },
    go(delta) {
      const to = index + delta;
      setTimeout(() => move(Math.max(0, to)), 5);
    },
  };

  return {
    win,
    history,
    /** How many entries lie behind the one the player is on: 0 means back leaves the game. */
    get depth() { return index; },
    /** The device's back button. */
    back() {
      if (index > 0) move(index - 1);
    },
    /** Long enough for every late `popstate`. */
    settle: () => new Promise((resolve) => setTimeout(resolve, 20)),
  };
}
