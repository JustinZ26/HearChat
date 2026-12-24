/** Returns the item an arrow, Home or End key moves to, or null for other keys. */
export function targetIndex(key, index, count) {
    switch (key) {
        case 'ArrowUp':
            return Math.max(index - 1, 0);
        case 'ArrowDown':
            return Math.min(index + 1, count - 1);
        case 'Home':
            return 0;
        case 'End':
            return count - 1;
        default:
            return null;
    }
}

/** Makes one item reachable with Tab; the others are reached with the arrow keys. */
export function setTabStop(items, target) {
    items.forEach((item) => (item.tabIndex = item === target ? 0 : -1));
}

/** Lets the arrow keys move between the elements in `container` matching `selector`. */
export function setupRovingFocus(container, selector) {
    const getItems = () => [...container.querySelectorAll(selector)];

    container.addEventListener('keydown', (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const items = getItems();
        const index = items.indexOf(event.target);
        if (index === -1) return;
        const next = targetIndex(event.key, index, items.length);
        if (next === null) return;
        event.preventDefault();
        items[next].focus();
    });
    // Also covers clicks: Tab returns to the item used last.
    container.addEventListener('focusin', (event) => {
        const items = getItems();
        if (items.includes(event.target)) setTabStop(items, event.target);
    });
}
