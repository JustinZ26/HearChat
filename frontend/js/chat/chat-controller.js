import { dataSource } from '../data/index.js';
import {
    clearCurrentContact,
    getCurrentContact,
    setCurrentContact,
} from '../shared/current-contact.js';
import { filterPeople } from '../shared/username.js';
import {
    focusMessage,
    renderChat,
    renderConnection,
    renderDraft,
    renderError,
    renderMe,
    renderMessages,
    renderPeople,
} from './chat-view.js';
import { applyLatestPage, mergeMessages } from './message-list.js';

const PAGE_SIZE = 50; // the most messages one request returns
const MAX_TEXT_LENGTH = 2000; // matches the backend

/**
 * Owns the people list and the open chat. Voice, buttons and live events all act through
 * this object. It never speaks: callers say what happened, using what the methods return.
 *
 * onNews(usernames)       someone wrote; their messages are loaded and still unread
 * onConnection(isConnected)
 * onSignedOut()           the session has ended
 * onSelectPerson(username), onSelectMessage(message)   the user pressed one
 */
export function createChatController({
    onNews,
    onConnection,
    onSignedOut,
    onSelectPerson,
    onSelectMessage,
}) {
    let me = null;
    let people = [];
    let query = '';
    let current = null; // username of the open chat
    let messages = [];
    let hasOlder = false;
    let isConnected = true;
    let unsubscribe = null;
    const drafts = new Map(); // username -> unsent text
    // Per person, the newest message id already announced or present when the page opened.
    const heard = new Map();

    const findPerson = (username) => people.find((p) => p.username === username) ?? null;

    /** Logs an error; an ended session leads back to signing in. */
    function report(err) {
        if (err.status === 401) signOutHere();
        else console.error(err);
    }

    /** Forgets everything about this user, on this page only. */
    function reset() {
        unsubscribe?.();
        unsubscribe = null;
        me = null;
        people = [];
        query = '';
        messages = [];
        current = null;
        hasOlder = false;
        isConnected = true;
        drafts.clear();
        heard.clear();
        clearCurrentContact();
        renderConnection(true);
        renderError('');
        show();
    }

    function signOutHere() {
        if (!me) return;
        reset();
        onSignedOut();
    }

    function show() {
        renderMe(me);
        showPeople();
        showMessages();
        renderDraft(drafts.get(current) ?? '');
    }

    function showPeople() {
        renderPeople(filterPeople(people, query), {
            current,
            drafts,
            query: query.trim(),
            total: people.length,
            onSelect: onSelectPerson,
        });
        renderChat(findPerson(current));
    }

    function showMessages() {
        if (current)
            renderMessages(messages, { other: current, hasOlder, onSelect: onSelectMessage });
    }

    /** Loads the signed-in user. Resolves to 'ready', 'signed-out' or 'failed'. */
    async function start() {
        try {
            const session = await dataSource.getSession();
            if (!session) return 'signed-out';
            const loaded = await dataSource.getPeople();
            me = session.username;
            people = loaded;
        } catch (err) {
            if (err.status === 401) return 'signed-out';
            console.error(err);
            renderError('Could not load your chats. Is the server running?');
            return 'failed';
        }
        renderError('');
        for (const { username, lastMessage } of people) heard.set(username, lastMessage?.id ?? 0);
        const last = findPerson(getCurrentContact());
        show();
        // The page opened this chat, not the user, so its messages stay unread.
        if (last) await openChat(last.username);

        unsubscribe ??= dataSource.subscribe({
            onMessage: receive,
            onRemoved: forget,
            onRead: refreshPeople,
            onPresence: refreshPeople,
            onReconnect: catchUp,
            onDisconnect: handleDisconnect,
        });
        return 'ready';
    }

    /** Signs in and loads the chats. Resolves to 'ready' or 'failed'. */
    async function signIn(username) {
        try {
            await dataSource.login(username);
        } catch (err) {
            console.error(err);
            return 'failed';
        }
        clearCurrentContact(); // it may belong to whoever used this tab before
        return (await start()) === 'ready' ? 'ready' : 'failed';
    }

    /** Resolves to whether it worked. */
    async function logOut() {
        try {
            await dataSource.logout();
        } catch (err) {
            // 401 means the session had already ended, which is what the user wants.
            if (err.status !== 401) {
                console.error(err);
                return false;
            }
        }
        reset();
        return true;
    }

    // The server calculates unread counts and order, so every change asks it again.
    // Requests never overlap: a change during one leads to a single repeat afterwards.
    let refreshing = null;
    let refreshAgain = false;
    function refreshPeople() {
        refreshAgain = true;
        refreshing ??= (async () => {
            try {
                while (refreshAgain) {
                    refreshAgain = false;
                    const owner = me;
                    const loaded = await dataSource.getPeople();
                    if (owner !== me) return; // signed out meanwhile
                    people = loaded;
                    showPeople();
                }
            } catch (err) {
                report(err);
            } finally {
                refreshing = null;
            }
        })();
        return refreshing;
    }

    /** Loads the newest page of the open chat. Resolves to whether it worked. */
    async function loadChat() {
        const username = current;
        const shown = messages;
        try {
            const page = await dataSource.getMessages(username);
            if (username !== current) return true; // the user switched chats meanwhile
            const arrived = messages.filter((m) => !shown.includes(m));
            messages = applyLatestPage(shown, page, PAGE_SIZE, arrived);
            // Known history may reach further back than this page; then nothing has changed.
            if (messages[0]?.id === page[0]?.id) hasOlder = page.length === PAGE_SIZE;
            showMessages();
            return true;
        } catch (err) {
            report(err);
            return false;
        }
    }

    /** Opens a chat without marking it as read. Resolves to whether it loaded. */
    async function openChat(username) {
        if (username !== current) {
            current = username;
            messages = [];
            hasOlder = false;
        }
        setCurrentContact(username);
        show();
        return loadChat();
    }

    function closeChat() {
        current = null;
        messages = [];
        clearCurrentContact();
        show();
    }

    /** Adds the messages before the first one. Resolves to whether it worked. */
    async function loadOlder({ focus = false } = {}) {
        const username = current;
        const before = messages[0]?.id;
        if (!before) return true;
        try {
            const page = await dataSource.getMessages(username, { before });
            if (username !== current) return true;
            messages = mergeMessages(messages, page);
            hasOlder = page.length === PAGE_SIZE;
            showMessages();
            if (focus) focusMessage(page.at(-1)?.id ?? before);
            return true;
        } catch (err) {
            report(err);
            return false;
        }
    }

    /** Marks the open chat as read, up to and including message id `upTo`. */
    async function markRead(upTo = messages.at(-1)?.id) {
        const username = current;
        if (!username || !upTo || !findPerson(username)?.unread) return;
        try {
            await dataSource.markRead(username, upTo);
            await refreshPeople();
        } catch (err) {
            report(err);
        }
    }

    /** Resolves to { message }, or to { error } with a sentence for the user. */
    async function sendMessage(to, text) {
        const body = text.trim();
        if (!body) return { error: 'The message is empty.' };
        if (body.length > MAX_TEXT_LENGTH) {
            return {
                error: `Your message is too long. The limit is ${MAX_TEXT_LENGTH} characters.`,
            };
        }
        try {
            const message = await dataSource.sendMessage(to, body);
            addToOpenChat(message);
            await refreshPeople();
            return { message };
        } catch (err) {
            report(err);
            return { error: 'Your message could not be sent.' };
        }
    }

    /** Takes back your own message, for both people. Resolves to whether it worked. */
    async function deleteMessage(id) {
        try {
            await dataSource.deleteMessage(id);
            await forget({ id });
            return true;
        } catch (err) {
            report(err);
            return false;
        }
    }

    function addToOpenChat(message) {
        if (message.from !== current && message.to !== current) return;
        messages = mergeMessages(messages, [message]);
        showMessages();
    }

    function forget({ id }) {
        messages = messages.filter((m) => m.id !== id);
        showMessages();
        return refreshPeople();
    }

    /** Handles a live message, which may also be one sent from this or another tab. */
    async function receive(message) {
        addToOpenChat(message);
        await refreshPeople();
        tellNew([message]);
    }

    /** Reports who wrote, leaving out messages that were reported before. */
    function tellNew(incoming) {
        const senders = new Set();
        for (const { id, from } of incoming) {
            if (from === me || id <= (heard.get(from) ?? 0)) continue;
            heard.set(from, id);
            senders.add(from);
        }
        if (senders.size) onNews([...senders]);
    }

    /** Whether this page still belongs to the user it was opened for. */
    async function isStillSignedIn() {
        const session = await dataSource.getSession();
        if (session?.username === me) return true;
        signOutHere();
        return false;
    }

    /** Runs on every connection: loads and reports whatever was missed without one. */
    async function catchUp() {
        if (!isConnected) {
            isConnected = true;
            renderConnection(true);
            onConnection(true);
        }
        try {
            // Someone may have signed in under another name in this browser meanwhile.
            if (!(await isStillSignedIn())) return;
        } catch (err) {
            report(err);
            return;
        }
        if (current) await loadChat();
        await refreshPeople();
        tellNew(people.map((p) => p.lastMessage).filter(Boolean));
    }

    async function handleDisconnect() {
        if (isConnected) {
            isConnected = false;
            renderConnection(false);
            onConnection(false);
        }
        // If the server cannot be reached, the data source keeps trying.
        await isStillSignedIn().catch(() => {});
    }

    return {
        start,
        signIn,
        logOut,
        openChat,
        closeChat,
        loadOlder,
        markRead,
        sendMessage,
        deleteMessage,
        search(text) {
            query = text;
            showPeople();
        },
        getMe: () => me,
        getPeople: () => people,
        findPerson,
        getCurrent: () => findPerson(current),
        getMessages: () => messages,
        hasOlder: () => hasOlder,
        /** The messages in the open chat that were not heard yet, oldest first. */
        getUnread() {
            const count = findPerson(current)?.unread ?? 0;
            return count ? messages.filter((m) => m.from === current).slice(-count) : [];
        },
        getDraft: (username) => drafts.get(username) ?? '',
        setDraft(username, text) {
            if (text) drafts.set(username, text);
            else drafts.delete(username);
            if (username === current) renderDraft(text);
            showPeople();
        },
    };
}
