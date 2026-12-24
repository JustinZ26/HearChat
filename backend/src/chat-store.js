import mysql from 'mysql2/promise';

export const createPool = (dbConfig) => mysql.createPool({ ...dbConfig, charset: 'utf8mb4' });

/** All SQL lives here. Methods that take a contact name return null/false if it is unknown. */
export function createChatStore(pool) {
    async function findContactId(name) {
        const [rows] = await pool.execute('SELECT id FROM contacts WHERE name = ?', [name]);
        return rows[0]?.id ?? null;
    }

    return {
        async getAllData() {
            const [[user]] = await pool.query(
                'SELECT id, name, avatar, status FROM users ORDER BY id LIMIT 1',
            );
            const [contacts] = await pool.query(
                `SELECT name, avatar, status, last_message AS lastMessage, time, unread
                 FROM contacts ORDER BY id`,
            );
            return { user, contacts };
        },

        async getMessages(contactName) {
            const contactId = await findContactId(contactName);
            if (contactId === null) return null;
            const [messages] = await pool.execute(
                'SELECT sender AS `from`, text, time FROM messages WHERE contact_id = ? ORDER BY id',
                [contactId],
            );
            return messages;
        },

        async saveMessage({ to, from, text, time }) {
            const contactId = await findContactId(to);
            if (contactId === null) return false;

            // Both writes succeed or neither does, so the preview matches the chat.
            const connection = await pool.getConnection();
            try {
                await connection.beginTransaction();
                await connection.execute(
                    'INSERT INTO messages (contact_id, sender, text, time) VALUES (?, ?, ?, ?)',
                    [contactId, from, text, time],
                );
                await connection.execute(
                    `UPDATE contacts
                     SET last_message = LEFT(?, 255), time = ?, unread = unread + ?
                     WHERE id = ?`,
                    [text, time, from === 'them' ? 1 : 0, contactId],
                );
                await connection.commit();
            } catch (err) {
                await connection.rollback();
                throw err;
            } finally {
                connection.release();
            }
            return true;
        },

        async markRead(contactName) {
            const contactId = await findContactId(contactName);
            if (contactId === null) return false;
            await pool.execute('UPDATE contacts SET unread = 0 WHERE id = ?', [contactId]);
            return true;
        },
    };
}
