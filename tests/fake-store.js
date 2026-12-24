/** In-memory stand-in for chat-store.js. The SQL itself is covered by `npm run test:db`. */
export function createFakeStore(usernames = []) {
    const users = usernames.map((username, i) => ({ id: i + 1, username }));
    const sessions = new Map();
    const messages = [];
    const isBetween = (m, a, b) =>
        (m.from === a.username && m.to === b.username) ||
        (m.from === b.username && m.to === a.username);

    const store = {
        messages,
        reads: [],
        findUser: async (username) =>
            users.find((u) => u.username.toLowerCase() === username.toLowerCase()) ?? null,
        async findOrCreateUser(username) {
            const user = await store.findUser(username);
            if (user) return user;
            users.push({ id: users.length + 1, username });
            return users.at(-1);
        },
        createSession: async ({ tokenHash, userId }) => void sessions.set(tokenHash, userId),
        findSessionUser: async (tokenHash) =>
            users.find((u) => u.id === sessions.get(tokenHash)) ?? null,
        deleteSession: async (tokenHash) => void sessions.delete(tokenHash),
        getPeople: async (me) =>
            users
                .filter((u) => u.id !== me.id)
                .map((u) => ({ ...u, unread: 0, lastMessage: null })),
        getMessages: async (me, other, before = Infinity) =>
            messages.filter((m) => isBetween(m, me, other) && m.id < before),
        async saveMessage(from, to, text) {
            const id = (messages.at(-1)?.id ?? 0) + 1;
            messages.push({ id, from: from.username, to: to.username, text, sentAt: new Date() });
            return messages.at(-1);
        },
        async deleteMessage(me, id) {
            const index = messages.findIndex((m) => m.id === id && m.from === me.username);
            if (index === -1) return null;
            const [{ to }] = messages.splice(index, 1);
            return users.find((u) => u.username === to).id;
        },
        markRead: async (me, other, upTo) =>
            void store.reads.push([me.username, other.username, upTo]),
    };
    return store;
}
