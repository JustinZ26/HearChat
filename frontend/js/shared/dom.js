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
