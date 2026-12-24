/** Formats a date as "5:07 PM", in the browser's time zone. */
export function formatTime(date = new Date()) {
    const hours = date.getHours() % 12 || 12;
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes} ${date.getHours() >= 12 ? 'PM' : 'AM'}`;
}

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

/** Returns null for today, otherwise "Yesterday", "Dec 20" or "Dec 20, 2025". */
function formatDay(date, now) {
    if (date.toDateString() === now.toDateString()) return null;
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    const day = `${MONTHS[date.getMonth()]} ${date.getDate()}`;
    return date.getFullYear() === now.getFullYear() ? day : `${day}, ${date.getFullYear()}`;
}

/** Short form for lists: the time today, otherwise the day. */
export const formatShort = (date, now = new Date()) => formatDay(date, now) ?? formatTime(date);

/** Full form for messages: "5:07 PM" today, otherwise "Dec 20, 5:07 PM". */
export const formatWhen = (date, now = new Date()) =>
    [formatDay(date, now), formatTime(date)].filter(Boolean).join(', ');

/** Spoken form: "just now", "5 minutes ago" or "2 hours ago"; older ones as formatWhen. */
export function formatAgo(date, now = new Date()) {
    const minutes = Math.round((now - date) / 60_000);
    const count = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'} ago`;
    if (minutes < 1) return 'just now';
    if (minutes < 60) return count(minutes, 'minute');
    if (formatDay(date, now)) return formatWhen(date, now);
    return count(Math.round(minutes / 60), 'hour');
}

/** Formats elapsed seconds as "01:05". */
export function formatDuration(totalSeconds) {
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
}
