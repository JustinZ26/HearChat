/** Formats a date as "5:07 PM", the format stored with each message. */
export function formatTime(date = new Date()) {
    const hours = date.getHours() % 12 || 12;
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes} ${date.getHours() >= 12 ? 'PM' : 'AM'}`;
}

/** Formats elapsed seconds as "01:05". */
export function formatDuration(totalSeconds) {
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
}
