import { mockData } from './mock-data.js';

const KEY = 'hearchat-demo';

/** In-browser stand-in for the backend. `storage` is anything shaped like sessionStorage. */
export function createMockSource(storage) {
    const read = () => JSON.parse(storage.getItem(KEY)) ?? structuredClone(mockData);
    const write = (data) => storage.setItem(KEY, JSON.stringify(data));

    function findContact(data, name) {
        const contact = data.contacts.find((c) => c.name === name);
        if (!contact) throw new Error(`Contact not found: ${name}`);
        return contact;
    }

    return {
        async getAllData() {
            const { user, contacts } = read();
            return { user, contacts };
        },

        async getMessages(name) {
            const data = read();
            findContact(data, name);
            return data.messages[name] ?? [];
        },

        async saveMessage({ to, from, text, time }) {
            const data = read();
            const contact = findContact(data, to);
            (data.messages[to] ??= []).push({ from, text, time });
            contact.lastMessage = text;
            contact.time = time;
            if (from === 'them') contact.unread += 1;
            write(data);
        },

        async markRead(name) {
            const data = read();
            findContact(data, name).unread = 0;
            write(data);
        },
    };
}
