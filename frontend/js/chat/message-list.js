// Pure rules for combining what the server sends with what is already shown.

/** Adds messages to a sorted list, matched by id so none appear twice. */
export function mergeMessages(current, added) {
    const byId = new Map([...current, ...added].map((message) => [message.id, message]));
    return [...byId.values()].sort((a, b) => a.id - b.id);
}

/**
 * Applies the newest page of a chat. `shown` is what was on screen when the page was
 * requested and `arrived` what came in since. Within its range the page is complete, so
 * anything missing from it was taken back. If it does not reach what is shown, it
 * replaces the list, because merging would hide a gap.
 */
export function applyLatestPage(shown, page, pageSize, arrived = []) {
    const isWholeChat = page.length < pageSize;
    const hasGap = !isWholeChat && page[0].id > (shown.at(-1)?.id ?? 0);
    const older = isWholeChat || hasGap ? [] : shown.filter(({ id }) => id < page[0].id);
    return mergeMessages([...older, ...page], arrived);
}
