import { dataSource } from '../data/index.js';
import { getCurrentContact, setCurrentContact } from '../shared/current-contact.js';
import { formatTime } from '../shared/time.js';
import { speak } from '../voice/speech.js';
import {
    renderChatHeader,
    renderContacts,
    renderError,
    renderMessages,
    renderUser,
} from './chat-view.js';
import { pickReply, replyDelay } from './simulated-replies.js';

/** Owns the chat page state. Voice commands and buttons both act through this object. */
export function createChatController() {
    let contacts = [];
    let current = null;

    const findContact = (name) => contacts.find((c) => c.name === name);

    async function start() {
        try {
            const user = await refreshContacts();
            renderUser(user);
            const initial = findContact(getCurrentContact()) ?? contacts[0];
            // The page opened this chat, not the user, so its messages stay unread.
            if (initial) await showContact(initial.name);
        } catch (err) {
            console.error(err);
            renderError('Could not load your chats. Is the server running?');
        }
    }

    async function refreshContacts() {
        const data = await dataSource.getAllData();
        contacts = data.contacts;
        renderContacts(contacts, current);
        return data.user;
    }

    async function showContact(name) {
        current = name;
        setCurrentContact(name);
        renderContacts(contacts, current);
        renderChatHeader(findContact(name));
        await showMessages(name);
    }

    async function showMessages(name) {
        const messages = await dataSource.getMessages(name);
        if (name !== current) return; // the user switched chats while this was loading
        renderMessages(messages, {
            contactName: name,
            avatar: findContact(name).avatar,
            onSelect: speak,
        });
    }

    /** Opens a chat at the user's request and marks it as read. */
    async function openContact(name) {
        try {
            await showContact(name);
            await dataSource.markRead(name);
            await refreshContacts();
        } catch (err) {
            console.error(err);
            if (name === current) renderError('Could not load this chat.');
        }
    }

    /** Returns whether the message was saved. */
    async function sendMessage(text, to = current) {
        const message = text.trim();
        if (!message || !to) return false;
        try {
            await dataSource.saveMessage({ to, from: 'me', text: message, time: formatTime() });
        } catch (err) {
            console.error(err);
            speak('Your message could not be sent.');
            return false;
        }
        setTimeout(() => receiveReply(to), replyDelay());
        await updateAfterMessage(to);
        return true;
    }

    // `from` is fixed when the message is sent, so switching chats cannot misroute it.
    async function receiveReply(from) {
        const text = pickReply();
        try {
            await dataSource.saveMessage({ to: from, from: 'them', text, time: formatTime() });
            if (from === current) await dataSource.markRead(from);
        } catch (err) {
            console.error(err);
            return;
        }
        await updateAfterMessage(from);
        speak(`${from} responded`);
        speak(text);
    }

    async function updateAfterMessage(name) {
        try {
            await refreshContacts();
            await showMessages(name);
        } catch (err) {
            console.error(err);
        }
    }

    return {
        start,
        openContact,
        sendMessage,
        getMessages: (name) => dataSource.getMessages(name),
        getContacts: () => contacts,
        getCurrentContact: () => current,
    };
}
