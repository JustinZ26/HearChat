const RECONNECT_MS = 1000;

/**
 * Pushes events to open pages over Server-Sent Events and tracks who is online.
 * Connections are kept in memory, so this supports a single server process.
 */
export function createLiveEvents({ heartbeatMs = 25_000, offlineDelayMs = 5_000 } = {}) {
    // user id -> { username, connections: Set<{ res, sessionId }>, offlineTimer }
    const online = new Map();

    const allConnections = () => [...online.values()].flatMap((user) => [...user.connections]);
    const write = (connections, event, data) => {
        const chunk = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
        for (const { res } of connections) res.write(chunk);
    };
    const announcePresence = (username, isOnline) =>
        write(allConnections(), 'presence', { username, online: isOnline });

    // Regular traffic stops proxies and browsers from dropping quiet connections.
    setInterval(() => {
        for (const { res } of allConnections()) res.write(': keep-alive\n\n');
    }, heartbeatMs).unref();

    function connect({ id, username }, sessionId, res) {
        res.set({
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-store',
            'X-Accel-Buffering': 'no',
        });
        res.write(`retry: ${RECONNECT_MS}\n\n`);

        const connection = { res, sessionId };
        const known = online.get(id);
        const user = known ?? { username, connections: new Set() };
        clearTimeout(user.offlineTimer);
        user.connections.add(connection);
        online.set(id, user);
        if (!known) announcePresence(username, true);

        res.on('close', () => {
            user.connections.delete(connection);
            if (user.connections.size) return;
            // Waiting keeps a page refresh from showing the user as offline.
            clearTimeout(user.offlineTimer);
            user.offlineTimer = setTimeout(() => {
                online.delete(id);
                announcePresence(username, false);
            }, offlineDelayMs);
            user.offlineTimer.unref();
        });
    }

    return {
        connect,
        isOnline: (userId) => online.has(userId),

        /** Sends an event to every open page of the given users. */
        send(userIds, event, data) {
            for (const id of userIds) write(online.get(id)?.connections ?? [], event, data);
        },

        closeSession(sessionId) {
            for (const connection of allConnections()) {
                if (connection.sessionId === sessionId) connection.res.end();
            }
        },
    };
}
