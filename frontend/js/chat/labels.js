// What screen readers say for items whose meaning is otherwise only visual.

export function contactLabel({ name, status, unread, lastMessage, time }) {
    const parts = [name, status];
    if (unread) parts.push(`${unread} unread message${unread > 1 ? 's' : ''}`);
    if (lastMessage) parts.push(`last message at ${time}: ${lastMessage}`);
    return parts.join(', ');
}

export const messageLabel = ({ from, text, time }, contactName) =>
    `${from === 'me' ? 'You' : contactName} said: ${text}, ${time}`;
