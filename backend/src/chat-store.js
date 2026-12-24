import mysql from 'mysql2/promise';

export const PAGE_SIZE = 50;

// 'Z' makes the driver write and read every DATETIME as UTC.
export const createPool = (dbConfig) =>
    mysql.createPool({ ...dbConfig, charset: 'utf8mb4', timezone: 'Z' });

/** All SQL lives here. Users are passed around as { id, username }. */
export function createChatStore(pool) {
    async function findUser(username) {
        const [rows] = await pool.execute('SELECT id, username FROM users WHERE username = ?', [
            username,
        ]);
        return rows[0] ?? null;
    }

    return {
        findUser,

        /** Signs in to an existing name, whatever its case, or creates it. */
        async findOrCreateUser(username) {
            const existing = await findUser(username);
            if (existing) return existing;
            try {
                await pool.execute('INSERT INTO users (username, created_at) VALUES (?, ?)', [
                    username,
                    new Date(),
                ]);
            } catch (err) {
                // Someone else took the name in between, so it exists now.
                if (err.code !== 'ER_DUP_ENTRY') throw err;
            }
            return findUser(username);
        },

        async createSession({ tokenHash, userId, expiresAt }) {
            await pool.execute('DELETE FROM sessions WHERE expires_at <= ?', [new Date()]);
            await pool.execute(
                'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
                [tokenHash, userId, expiresAt],
            );
        },

        async findSessionUser(tokenHash) {
            const [rows] = await pool.execute(
                `SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id
                 WHERE s.token_hash = ? AND s.expires_at > ?`,
                [tokenHash, new Date()],
            );
            return rows[0] ?? null;
        },

        async deleteSession(tokenHash) {
            await pool.execute('DELETE FROM sessions WHERE token_hash = ?', [tokenHash]);
        },

        /** Everyone but `me`: most recent chats first, then the others from A to Z. */
        async getPeople(me) {
            const [rows] = await pool.execute(
                `SELECT u.id, u.username, m.id AS messageId, m.sender_id AS senderId, m.text,
                        m.sent_at AS sentAt,
                        (SELECT COUNT(*) FROM messages
                         WHERE recipient_id = ? AND sender_id = u.id AND read_at IS NULL) AS unread
                 FROM users u
                 LEFT JOIN messages m ON m.id = GREATEST(
                     COALESCE((SELECT MAX(id) FROM messages
                               WHERE sender_id = ? AND recipient_id = u.id), 0),
                     COALESCE((SELECT MAX(id) FROM messages
                               WHERE sender_id = u.id AND recipient_id = ?), 0))
                 WHERE u.id <> ?
                 ORDER BY m.id DESC, u.username`,
                [me.id, me.id, me.id, me.id],
            );
            return rows.map(({ id, username, unread, messageId, senderId, text, sentAt }) => {
                const [from, to] =
                    senderId === me.id ? [me.username, username] : [username, me.username];
                const lastMessage = messageId ? { id: messageId, from, to, text, sentAt } : null;
                return { id, username, unread, lastMessage };
            });
        },

        /** Returns the newest page of a chat, or the page before message id `before`. */
        async getMessages(me, other, before = Number.MAX_SAFE_INTEGER) {
            const [rows] = await pool.execute(
                `SELECT id, sender_id AS senderId, text, sent_at AS sentAt FROM messages
                 WHERE id < ? AND ((sender_id = ? AND recipient_id = ?)
                                OR (sender_id = ? AND recipient_id = ?))
                 ORDER BY id DESC LIMIT ${PAGE_SIZE}`,
                [before, me.id, other.id, other.id, me.id],
            );
            return rows.reverse().map(({ id, senderId, text, sentAt }) => {
                const [from, to] = senderId === me.id ? [me, other] : [other, me];
                return { id, from: from.username, to: to.username, text, sentAt };
            });
        },

        async saveMessage(from, to, text) {
            const sentAt = new Date();
            const [{ insertId }] = await pool.execute(
                'INSERT INTO messages (sender_id, recipient_id, text, sent_at) VALUES (?, ?, ?, ?)',
                [from.id, to.id, text, sentAt],
            );
            return { id: insertId, from: from.username, to: to.username, text, sentAt };
        },

        /** Deletes a message that `me` sent. Returns the recipient's id, or null if there is none. */
        async deleteMessage(me, id) {
            const [rows] = await pool.execute(
                'SELECT recipient_id AS recipientId FROM messages WHERE id = ? AND sender_id = ?',
                [id, me.id],
            );
            if (!rows.length) return null;
            await pool.execute('DELETE FROM messages WHERE id = ? AND sender_id = ?', [id, me.id]);
            return rows[0].recipientId;
        },

        /** Marks messages from `other` to `me` as read, up to and including id `upTo`. */
        async markRead(me, other, upTo) {
            await pool.execute(
                `UPDATE messages SET read_at = ?
                 WHERE recipient_id = ? AND sender_id = ? AND read_at IS NULL AND id <= ?`,
                [new Date(), me.id, other.id, upTo],
            );
        },
    };
}
