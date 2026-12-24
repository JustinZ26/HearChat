const REOPEN_DELAY_MS = 2000;

async function request(url, options) {
    const res = await fetch(url, options);
    if (!res.ok) {
        const error = new Error(`${url} failed with status ${res.status}`);
        throw Object.assign(error, { status: res.status });
    }
    return res.json();
}

const post = (url, body) =>
    request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });

function subscribe({ onMessage, onRemoved, onRead, onPresence, onReconnect, onDisconnect }) {
    let source;
    let reopenTimer;
    let stopped = false;

    function open() {
        source = new EventSource('api/events');
        const on = (event, handler) =>
            source.addEventListener(event, (e) => handler(JSON.parse(e.data)));
        on('message', onMessage);
        on('removed', onRemoved);
        on('read', onRead);
        on('presence', onPresence);
        source.onopen = () => onReconnect();
        source.onerror = () => {
            if (stopped) return;
            // The browser retries dropped connections, but gives up after an error answer.
            if (source.readyState === EventSource.CLOSED) {
                reopenTimer = setTimeout(open, REOPEN_DELAY_MS);
            }
            onDisconnect();
        };
    }

    open();
    return () => {
        stopped = true;
        clearTimeout(reopenTimer);
        source.close();
    };
}

export function createApiSource() {
    return {
        async getSession() {
            try {
                return await request('api/session');
            } catch (err) {
                if (err.status === 401) return null;
                throw err;
            }
        },
        login: (username) => post('api/session', { username }),
        logout: () => request('api/session', { method: 'DELETE' }),
        getPeople: () => request('api/people'),
        getMessages(username, { before } = {}) {
            const query = new URLSearchParams({ with: username });
            if (before) query.set('before', before);
            return request(`api/messages?${query}`);
        },
        sendMessage: (to, text) => post('api/messages', { to, text }),
        deleteMessage: (id) => request(`api/messages/${id}`, { method: 'DELETE' }),
        markRead: (username, upTo) => post('api/read', { with: username, upTo }),
        subscribe,
    };
}
