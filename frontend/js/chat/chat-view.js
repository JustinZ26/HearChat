import { el } from '../shared/dom.js';
import { setTabStop, setupRovingFocus } from '../shared/roving-focus.js';
import { contactLabel, messageLabel } from './labels.js';

const $ = (selector) => document.querySelector(selector);
const messageList = $('.chat-messages');

setupRovingFocus(messageList, '.message-content');

export function renderUser(user) {
    $('.user-info h3').textContent = user.name;
    $('.user-profile .avatar img').src = user.avatar;
    $('.user-profile .status').className = `status ${user.status}`;
}

/** Updates the list, reusing each contact's button so it keeps keyboard focus. */
export function renderContacts(contacts, currentName) {
    const list = $('.contact-list');
    const buttons = [...list.querySelectorAll('.contact')];
    const names = buttons.map((button) => button.dataset.name);

    if (names.length !== contacts.length || contacts.some((c, i) => c.name !== names[i])) {
        buttons.splice(0, buttons.length, ...contacts.map(createContactButton));
        list.replaceChildren(...buttons.map((button) => el('li', {}, [button])));
    }
    contacts.forEach((contact, i) => updateContactButton(buttons[i], contact, currentName));
}

function createContactButton({ name }) {
    const button = el('button', { type: 'button' });
    button.dataset.name = name;
    return button;
}

function updateContactButton(button, contact, currentName) {
    const { name, avatar, status, lastMessage, time, unread } = contact;
    const isCurrent = name === currentName;
    button.className = `contact${isCurrent ? ' active' : ''}${unread ? ' has-unread' : ''}`;
    button.setAttribute('aria-label', contactLabel(contact));
    button.setAttribute('aria-current', String(isCurrent));
    button.replaceChildren(
        el('span', { className: 'contact-avatar' }, [
            el('img', { src: avatar, alt: '' }),
            el('span', { className: `status ${status}` }),
        ]),
        el('span', { className: 'contact-info' }, [
            el('span', { className: 'contact-name', text: name }),
            el('span', { className: 'contact-preview', text: lastMessage }),
        ]),
        el('span', { className: 'contact-time' }, [
            el('span', { text: time }),
            ...(unread ? [el('span', { className: 'unread', text: unread })] : []),
        ]),
    );
}

export function renderChatHeader({ name, avatar, status }) {
    $('.chat-header .contact-info h4').textContent = name;
    $('.chat-header .contact-info p').textContent = status[0].toUpperCase() + status.slice(1);
    $('.chat-header .contact-avatar img').src = avatar;
    $('.chat-header .contact-avatar .status').className = `status ${status}`;
}

/**
 * Draws the conversation. Activating a bubble calls `onSelect` with its text.
 * In a chat that is already open only new messages are added, which keeps focus.
 */
export function renderMessages(messages, { contactName, avatar, onSelect }) {
    const shown = messageList.querySelectorAll('.message').length;
    const isUpdate = messageList.dataset.contact === contactName && shown <= messages.length;
    const items = messages
        .slice(isUpdate ? shown : 0)
        .map((message) => messageItem(message, { contactName, avatar, onSelect }));

    const hadFocus = messageList.contains(document.activeElement);
    if (isUpdate) messageList.append(...items);
    else messageList.replaceChildren(...items);
    messageList.dataset.contact = contactName;
    messageList.setAttribute('aria-label', `Messages with ${contactName}`);

    // Do not move the page or the tab stop while someone is reading older messages.
    if (isUpdate && hadFocus) return;
    const bubbles = [...messageList.querySelectorAll('.message-content')];
    setTabStop(bubbles, bubbles.at(-1));
    messageList.scrollTop = messageList.scrollHeight;
    if (hadFocus) bubbles.at(-1)?.focus(); // the focused message belonged to the previous chat
}

function messageItem(message, { contactName, avatar, onSelect }) {
    const { from, text, time } = message;
    const mine = from === 'me';

    // Not a <button>, because text inside one cannot be selected and copied.
    const bubble = el('div', { className: 'message-content', tabIndex: -1 }, [
        el('p', { text }),
        el('span', { className: 'message-time', text: time }),
    ]);
    bubble.setAttribute('role', 'button');
    bubble.setAttribute('aria-label', messageLabel(message, contactName));
    bubble.addEventListener('click', () => onSelect(text));
    bubble.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (!event.repeat) onSelect(text);
    });

    const picture = el('div', { className: 'message-avatar' }, [
        el('img', { src: avatar, alt: '' }),
    ]);
    return el('li', { className: `message ${mine ? 'sent' : 'received'}` }, [
        ...(mine ? [] : [picture]),
        bubble,
    ]);
}

export function renderError(text) {
    const notice = el('p', { text });
    notice.setAttribute('role', 'alert');
    delete messageList.dataset.contact;
    messageList.replaceChildren(el('li', {}, [notice]));
}
