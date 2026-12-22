/** @file The controls the settings screens share: drawings, buttons, switches and rows of choices. */

import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';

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
 * @param {{ key: string, drawing: import('../base/icons.js').IconName, label: string, on: boolean, state: string,
 *           onToggle(): void, fixed?: boolean }} options `fixed` cannot be changed here
 */
export function toggle({ key, drawing, label, on, state, onToggle, fixed = false }) {
  const node = button({
    key,
    className: 'settings-toggle',
    role: 'switch',
    'aria-checked': String(on),
    onClick: onToggle,
    children: [
      icon(drawing, 'settings'),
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
