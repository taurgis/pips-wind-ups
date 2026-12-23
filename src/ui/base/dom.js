/** Small helpers to build screens without HTML strings. */

/**
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag
 * @param {Record<string, any>} [props] `class`, `text`, `onClick`; anything else is an attribute
 * @param {(Node|string)[]} [children]
 * @returns {HTMLElementTagNameMap[K]}
 */
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name === 'class') node.className = value;
    else if (name === 'text') node.textContent = value;
    else if (name === 'onClick') node.addEventListener('click', value);
    else node.setAttribute(name, value);
  }
  if (tag === 'button' && !props.type) node.setAttribute('type', 'button');
  node.append(...children);
  return node;
}

/**
 * A line that is read aloud on a tap is named so only while the device can read
 * it: without a voice the name would promise what does not happen.
 *
 * @param {HTMLElement} node
 * @param {string|null} name
 */
export function nameToRead(node, name) {
  if (name) node.setAttribute('title', name);
  else node.removeAttribute('title');
}
