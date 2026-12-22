/** @file The controls the settings screens share: drawings, buttons, switches and rows of choices. */

import { el } from '../base/dom.js';

const DRAWINGS = {
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',
  sound: 'M4 9.5h4l5-4.5v14l-5-4.5H4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
  muted: 'M4 9.5h4l5-4.5v14l-5-4.5H4zM16 9.5l5 5M21 9.5l-5 5',
  calm: 'M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l8-8',
  read: 'M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5',
  hand: 'M9 11V5a1.5 1.5 0 0 1 3 0v5M12 10V8.5a1.5 1.5 0 0 1 3 0V11M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1c-2 0-3.5-1-4.5-2.5L4 14.5a1.6 1.6 0 0 1 2.5-2L9 15v-4',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  send: 'M21 3L10 14M21 3l-7 18-4-7-7-4z',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
};

/** @param {keyof typeof DRAWINGS} name @param {string} [extra] class name */
export function drawing(name, extra = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `settings-icon ${extra}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', DRAWINGS[name]);
  svg.append(path);
  return svg;
}

/**
 * A button. `key` names it, so that the focus stays on it when the screen is
 * drawn again.
 */
export function button({ key, text, onClick, className = '', children = null, ...attributes }) {
  return el('button', {
    class: `btn ${className}`.trim(),
    'data-key': key,
    onClick,
    ...attributes,
  }, children ?? [el('span', { text })]);
}

/**
 * An on/off tile with a drawing: the word On or Off says the state, not only
 * the colour.
 *
 * @param {{ key: string, icon: string, label: string, on: boolean, state: string,
 *           onToggle(): void, fixed?: boolean }} options `fixed` cannot be changed here
 */
export function toggle({ key, icon, label, on, state, onToggle, fixed = false }) {
  const node = button({
    key,
    className: 'settings-toggle',
    role: 'switch',
    'aria-checked': String(on),
    onClick: onToggle,
    children: [
      drawing(icon),
      el('span', { class: 'settings-toggle-label', text: label }),
      el('span', { class: 'settings-pill', text: state }),
    ],
  });
  node.disabled = fixed;
  return node;
}

/**
 * A row of choices of which one is chosen.
 *
 * @param {{ key: string, label: string, value: string|number,
 *           options: { value: string|number, text: string }[],
 *           onPick(value: any): void, pairs?: boolean }} options `pairs` two to a row, for longer words
 */
export function choices({ key, label, value, options, onPick, pairs = false }) {
  const layout = `settings-choices${pairs ? ' settings-choices--pairs' : ''}`;
  return el('div', { class: layout, role: 'group', 'aria-label': label }, options.map((option) => button({
    key: `${key}-${option.value}`,
    text: option.text,
    className: 'btn--small settings-choice',
    'aria-pressed': String(option.value === value),
    onClick: () => onPick(option.value),
  })));
}

/** A part of the grown-ups corner under its own heading. */
export function section(title, children) {
  return el('section', { class: 'settings-section' }, [el('h3', { text: title }), ...children]);
}

export const help = (text) => el('p', { class: 'settings-help', text });
