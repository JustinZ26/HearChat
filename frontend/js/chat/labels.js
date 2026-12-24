import { formatShort, formatWhen } from '../shared/time.js';

// What screen readers say for items whose meaning is otherwise only visual.

export function personLabel({ username, online, unread, lastMessage }, draft) {
    const parts = [username, online ? 'online' : 'offline'];
    if (unread) parts.push(`${unread} unread message${unread > 1 ? 's' : ''}`);
    if (draft) parts.push('unsent draft');
    if (lastMessage) {
        const sender = lastMessage.from === username ? '' : ' from you';
        const when = formatShort(new Date(lastMessage.sentAt));
        parts.push(`last message${sender}, ${when}: ${lastMessage.text}`);
    }
    return parts.join(', ');
}

/** `other` is the person you are chatting with. */
export const messageLabel = ({ from, text, sentAt }, other) =>
    `${from === other ? other : 'You'} said: ${text}, ${formatWhen(new Date(sentAt))}`;

export const resultsLabel = (count) =>
    count === 1 ? '1 person found' : `${count || 'No'} people found`;
