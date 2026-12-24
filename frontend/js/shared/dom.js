/**
 * Creates an element. Text always goes through textContent, so names and
 * messages can never be interpreted as HTML.
 */
export function el(tag, { className, text, ...props } = {}, children = []) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    Object.assign(node, props);
    node.append(...children);
    return node;
}

/** Runs `handler` when an element carrying `data-action="<action>"` is clicked. */
export function onAction(action, handler) {
    document.querySelectorAll(`[data-action="${action}"]`).forEach((node) => {
        node.addEventListener('click', () => handler(node));
    });
}

/**
 * Makes `list` hold one child per key, in order, reusing the child already made for a key.
 * The child that holds keyboard focus is never moved, because moving it would drop the focus.
 */
export function syncList(list, keys, create) {
    const existing = new Map([...list.children].map((item) => [item.dataset.key, item]));
    const items = keys.map((key) => {
        const item = existing.get(String(key)) ?? create(key);
        item.dataset.key = key;
        return item;
    });
    const wanted = new Set(items);
    [...list.children].filter((item) => !wanted.has(item)).forEach((item) => item.remove());

    const focused = items.find((item) => item.contains(document.activeElement));
    items.forEach((item, i) => {
        if (item === focused) {
            // What is still in front of it belongs behind it.
            while (list.children[i] !== item) list.append(list.children[i]);
        } else if (list.children[i] !== item) {
            list.insertBefore(item, list.children[i] ?? null);
        }
    });
    return items;
}
