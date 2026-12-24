import { el, syncList } from '../shared/dom.js';
import { setTabStop, setupRovingFocus } from '../shared/roving-focus.js';
import { formatShort, formatWhen } from '../shared/time.js';
import { messageLabel, personLabel, resultsLabel } from './labels.js';

const BOTTOM_TOLERANCE_PX = 80;
const FACE_COLOURS = [
    ['#f6dfcd', '#5a3010'],
    ['#e3dcf6', '#41307a'],
    ['#d0eadd', '#154a35'],
    ['#f8d8e4', '#741a40'],
    ['#d6e6f5', '#173f66'],
];

const $ = (selector) => document.querySelector(selector);
const app = $('.app');
const sheet = $('.sheet');
const joinForm = $('.join');
const peopleList = $('.people-list');
const messageList = $('.messages');
const olderButton = $('[data-action="load-older"]');
const compose = $('.compose');
const composeInput = $('.compose input');

setupRovingFocus(peopleList, '.person');
setupRovingFocus(messageList, '.bubble');

const setText = (node, text) => {
    if (node.textContent !== text) node.textContent = text;
};

/** Shows the first letter of a name, in a colour that always belongs to that name. */
function paintFace(face, username) {
    const sum = [...username].reduce((total, letter) => total + letter.charCodeAt(0), 0);
    const [background, color] = FACE_COLOURS[sum % FACE_COLOURS.length];
    setText(face, username[0].toUpperCase());
    Object.assign(face.style, { background, color });
}

/** 'list', 'chat', 'settings' or 'join'. On wide screens the chat stays visible. */
export function getScreen() {
    if (!joinForm.hidden) return 'join';
    return sheet.hidden ? app.dataset.view : 'settings';
}

/** Switches to a screen and moves focus there, unless the user is typing a message. */
export function showScreen(screen, { focus = true } = {}) {
    joinForm.hidden = screen !== 'join';
    sheet.hidden = screen !== 'settings';
    app.dataset.view = screen === 'chat' ? 'chat' : 'list';
    if (!focus) return;
    const target = {
        join: '#username',
        settings: '.sheet button',
        chat: '.chat-name',
        list: '.person[tabindex="0"]',
    }[screen];
    if (screen !== 'chat' || document.activeElement !== composeInput) $(target)?.focus();
}

export function renderMe(username) {
    if (!username) return;
    setText($('.my-name'), username);
    paintFace($('.me .face'), username);
}

export function renderConnection(isConnected) {
    $('.connection-status').hidden = isConnected;
}

/** Shows an error at the top of the page; an empty text removes it. */
export function renderError(text) {
    const node = $('.page-error');
    node.hidden = !text;
    setText(node, text);
}

/** Updates the list in place, so the focused person keeps focus even when the order changes. */
export function renderPeople(people, { current, drafts, query, total, onSelect }) {
    const items = syncList(
        peopleList,
        people.map((p) => p.username),
        (username) => createPersonItem(username, onSelect),
    );
    const buttons = items.map((item) => item.firstChild);
    people.forEach((person, i) =>
        updatePersonButton(buttons[i], person, current, drafts.get(person.username)),
    );

    if (!buttons.some((button) => button.tabIndex === 0)) {
        const active = buttons.find((button) => button.getAttribute('aria-current') === 'true');
        setTabStop(buttons, active ?? buttons[0]);
    }

    const notice = $('.people-notice');
    notice.hidden = people.length > 0;
    notice.textContent = total ? `No one matches "${query}".` : 'No one else has joined yet.';
    // Announced by screen readers, so it only changes when the number does.
    setText($('.search-status'), query && total ? resultsLabel(people.length) : '');
}

function createPersonItem(username, onSelect) {
    const face = el('span', { className: 'face' });
    paintFace(face, username);
    const button = el('button', { className: 'person', type: 'button', tabIndex: -1 }, [
        face,
        el('b', { text: username }),
        el('small', { className: 'when' }),
        el('span', { className: 'last' }),
        el('span', { className: 'count' }),
    ]);
    button.addEventListener('click', () => onSelect(username));
    return el('li', {}, [button]);
}

function updatePersonButton(button, person, current, draft) {
    const { username, online, unread, lastMessage } = person;
    const mine = lastMessage && lastMessage.from !== username;
    const part = (selector) => button.querySelector(selector);
    button.setAttribute('aria-label', personLabel(person, draft));
    button.setAttribute('aria-current', String(username === current));
    part('.face').classList.toggle('on', online);
    setText(part('.when'), lastMessage ? formatShort(new Date(lastMessage.sentAt)) : '');
    const preview = lastMessage ? `${mine ? 'You: ' : ''}${lastMessage.text}` : '';
    setText(part('.last'), draft ? `Draft: ${draft}` : preview);
    part('.count').hidden = !unread;
    setText(part('.count'), String(unread));
}

/** Shows who the chat is with, or an invitation to pick someone when `person` is null. */
export function renderChat(person) {
    $('.chat-top').hidden = !person;
    messageList.hidden = !person;
    compose.hidden = !person;
    $('.none').hidden = Boolean(person);
    if (!person) {
        olderButton.hidden = true;
        return;
    }
    paintFace($('.chat-top .face'), person.username);
    setText($('.chat-name'), person.username);
    setText($('.chat-presence'), person.online ? 'online' : 'offline');
    composeInput.setAttribute('aria-label', `Message to ${person.username}`);
}

/** Fills the message box; the button sends when there is text and records when there is none. */
export function renderDraft(text) {
    if (composeInput.value !== text) composeInput.value = text;
    const hasText = Boolean(text.trim());
    compose.classList.toggle('has-text', hasText);
    $('.compose button').setAttribute('aria-label', hasText ? 'Send' : 'Speak a message');
}

/**
 * Draws the conversation with `other`. Activating a bubble calls `onSelect` with its message.
 * Messages already shown are kept, which preserves focus and the reading position.
 */
export function renderMessages(messages, { other, hasOlder, onSelect }) {
    const isUpdate = messageList.dataset.person === other;
    const hadFocus = messageList.contains(document.activeElement);
    const fromBottom = messageList.scrollHeight - messageList.scrollTop - messageList.clientHeight;
    const lastKey = messageList.lastElementChild?.dataset.key;

    if (!isUpdate) messageList.replaceChildren();
    const byId = new Map(messages.map((message) => [message.id, message]));
    const items = syncList(messageList, [...byId.keys()], (id) =>
        messageItem(byId.get(id), other, onSelect),
    );
    // Space before each change of speaker.
    items.forEach((item, i) =>
        item.classList.toggle('turn', messages[i].from !== messages[i - 1]?.from),
    );
    messageList.dataset.person = other;
    messageList.setAttribute('aria-label', `Messages with ${other}`);

    olderButton.hidden = !hasOlder;

    const bubbles = [...messageList.querySelectorAll('.bubble')];
    const last = messages.at(-1);
    const justSent = last && String(last.id) !== lastKey && last.from !== other;
    const isScrolledUp = fromBottom > BOTTOM_TOLERANCE_PX && !justSent;
    const isReadingOlder = isUpdate && (hadFocus || isScrolledUp);
    if (isReadingOlder) {
        // Older messages were added above: keep what is on screen where it was.
        if (messageList.lastElementChild?.dataset.key === lastKey) {
            messageList.scrollTop =
                messageList.scrollHeight - messageList.clientHeight - fromBottom;
        }
        if (!bubbles.some((bubble) => bubble.tabIndex === 0)) setTabStop(bubbles, bubbles.at(-1));
        // The focused message was taken back.
        if (hadFocus && !messageList.contains(document.activeElement)) bubbles.at(-1)?.focus();
        return;
    }
    setTabStop(bubbles, bubbles.at(-1));
    messageList.scrollTop = messageList.scrollHeight;
    if (hadFocus) bubbles.at(-1)?.focus(); // the focused message belonged to the previous chat
}

const findBubble = (id) => messageList.querySelector(`[data-key="${id}"] .bubble`);

/** Moves focus to a message, for example the newest of the older ones just loaded. */
export const focusMessage = (id) => findBubble(id)?.focus();

/** Marks the message being read aloud; null marks none. */
export function highlightMessage(id) {
    messageList.querySelector('.reading')?.classList.remove('reading');
    const bubble = id === null ? null : findBubble(id);
    bubble?.classList.add('reading');
    bubble?.scrollIntoView({ block: 'nearest' });
}

function messageItem(message, other, onSelect) {
    const { from, text, sentAt } = message;

    // Not a <button>, because text inside one cannot be selected and copied.
    const bubble = el('div', { className: 'bubble', tabIndex: -1 }, [
        el('span', { text }),
        el('time', { text: formatWhen(new Date(sentAt)) }),
    ]);
    bubble.setAttribute('role', 'button');
    bubble.setAttribute('aria-label', messageLabel(message, other));
    bubble.addEventListener('click', () => {
        const isSelecting = !window.getSelection().isCollapsed;
        if (!isSelecting) onSelect(message);
    });
    bubble.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (!event.repeat) onSelect(message);
    });
    return el('li', { className: `msg${from === other ? '' : ' mine'}` }, [bubble]);
}
