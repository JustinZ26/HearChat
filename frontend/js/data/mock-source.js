import { createMockData, pickReply, replyDelay } from './mock-data.js';

const KEY = 'hearchat-demo-v2';
const PAGE_SIZE = 50;

const sameName = (a, b) => a?.toLowerCase() === b?.toLowerCase();

/**
 * In-browser stand-in for the backend. The sample people answer by themselves.
 * `storage` is anything shaped like sessionStorage.
 */
export function createMockSource(storage, { getReplyDelay = replyDelay } = {}) {
    const listeners = new Set();
    const read = () => JSON.parse(storage.getItem(KEY)) ?? createMockData();
    const write = (data) => storage.setItem(KEY, JSON.stringify(data));
    const emit = (event, value) => listeners.forEach((handlers) => handlers[event](value));

    function readSignedIn() {
        const data = read();
        if (!data.username) throw Object.assign(new Error('Not signed in'), { status: 401 });
        return data;
    }

    function findPerson(data, username) {
        const person = data.people.find((p) => sameName(p.username, username));
        if (!person || sameName(username, data.username)) {
            throw Object.assign(new Error(`Person not found: ${username}`), { status: 404 });
        }
        return person;
    }

    function toMessage(data, { id, with: person, mine, text, sentAt }) {
        const [from, to] = mine ? [data.username, person] : [person, data.username];
        return { id, from, to, text, sentAt };
    }

    function addMessage(data, person, mine, text) {
        // Never reuse the id of a deleted message.
        data.lastId = Math.max(data.lastId ?? 0, data.messages.at(-1)?.id ?? 0) + 1;
        const stored = {
            id: data.lastId,
            with: person,
            mine,
            text,
            sentAt: new Date().toISOString(),
            read: mine,
        };
        data.messages.push(stored);
        write(data);
        const message = toMessage(data, stored);
        emit('onMessage', message);
        return message;
    }

    return {
        async getSession() {
            const { username } = read();
            return username ? { username } : null;
        },

        async login(name) {
            const known = read();
            // Another visitor name starts over, so nobody sees someone else's chats.
            const data = sameName(known.lastUsername, name) ? known : createMockData();
            const existing = [known.lastUsername, ...data.people.map((p) => p.username)];
            const username = existing.find((other) => sameName(other, name)) ?? name;
            write({ ...data, username, lastUsername: username });
            return { username };
        },

        async logout() {
            write({ ...read(), username: null });
        },

        async getPeople() {
            const data = readSignedIn();
            return data.people
                .filter(({ username }) => !sameName(username, data.username))
                .map(({ username, online }) => {
                    const chat = data.messages.filter((m) => m.with === username);
                    return {
                        username,
                        online,
                        unread: chat.filter((m) => !m.read).length,
                        lastMessage: chat.length ? toMessage(data, chat.at(-1)) : null,
                    };
                })
                .sort(
                    (a, b) =>
                        (b.lastMessage?.id ?? 0) - (a.lastMessage?.id ?? 0) ||
                        a.username.localeCompare(b.username),
                );
        },

        async getMessages(username, { before = Infinity } = {}) {
            const data = readSignedIn();
            const person = findPerson(data, username);
            return data.messages
                .filter((m) => m.with === person.username && m.id < before)
                .slice(-PAGE_SIZE)
                .map((m) => toMessage(data, m));
        },

        async sendMessage(to, text) {
            const data = readSignedIn();
            const person = findPerson(data, to).username;
            const message = addMessage(data, person, true, text);
            setTimeout(() => {
                const later = read();
                // Skip the reply if the visitor signed out or changed names meanwhile.
                if (later.username === message.from) addMessage(later, person, false, pickReply());
            }, getReplyDelay());
            return message;
        },

        async deleteMessage(id) {
            const data = readSignedIn();
            const index = data.messages.findIndex((m) => m.id === id && m.mine);
            if (index === -1) {
                throw Object.assign(new Error('Message not found'), { status: 404 });
            }
            data.lastId = Math.max(data.lastId ?? 0, data.messages.at(-1).id);
            data.messages.splice(index, 1);
            write(data);
            emit('onRemoved', { id });
        },

        async markRead(username, upTo) {
            const data = readSignedIn();
            const person = findPerson(data, username).username;
            for (const m of data.messages) {
                if (m.with === person && m.id <= upTo) m.read = true;
            }
            write(data);
            emit('onRead', { with: person, upTo });
        },

        subscribe(handlers) {
            listeners.add(handlers);
            // Like the real stream, the connection opens a moment later.
            queueMicrotask(() => listeners.has(handlers) && handlers.onReconnect());
            return () => listeners.delete(handlers);
        },
    };
}
