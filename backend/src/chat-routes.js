import { Router } from 'express';
import { requireUser } from './session.js';

const MAX_TEXT_LENGTH = 2000; // matches messages.text in database/schema.sql

const isFilled = (value) => typeof value === 'string' && value.trim() !== '';
const isMessageId = (value) => Number.isSafeInteger(value) && value > 0;

export function createChatRoutes(store, live) {
    const router = Router();
    const badRequest = (res, error) => res.status(400).json({ error });

    /** Finds the other person in a chat. Answers the request itself and returns null if invalid. */
    async function findOther(req, res, field, username) {
        if (!isFilled(username)) {
            badRequest(res, `${field} is required`);
            return null;
        }
        const other = await store.findUser(username);
        if (!other) {
            res.status(404).json({ error: 'Person not found' });
            return null;
        }
        if (other.id === req.user.id) {
            badRequest(res, 'You cannot chat with yourself');
            return null;
        }
        return other;
    }

    router.use(requireUser);

    router.get('/people', async (req, res) => {
        const people = await store.getPeople(req.user);
        res.json(
            people.map(({ id, username, unread, lastMessage }) => ({
                username,
                online: live.isOnline(id),
                unread,
                lastMessage,
            })),
        );
    });

    router.get('/messages', async (req, res) => {
        const { before } = req.query;
        if (before !== undefined && !isMessageId(Number(before))) {
            return badRequest(res, 'before must be a message id');
        }
        const other = await findOther(req, res, 'with', req.query.with);
        if (!other) return;
        res.json(await store.getMessages(req.user, other, before && Number(before)));
    });

    router.post('/messages', async (req, res) => {
        const { to, text } = req.body ?? {};
        if (!isFilled(text) || text.length > MAX_TEXT_LENGTH) {
            return badRequest(res, `text must have 1 to ${MAX_TEXT_LENGTH} characters`);
        }
        const other = await findOther(req, res, 'to', to);
        if (!other) return;
        const message = await store.saveMessage(req.user, other, text);
        live.send([req.user.id, other.id], 'message', message);
        res.json(message);
    });

    router.delete('/messages/:id', async (req, res) => {
        const id = Number(req.params.id);
        if (!isMessageId(id)) return badRequest(res, 'id must be a message id');
        const recipientId = await store.deleteMessage(req.user, id);
        if (!recipientId) return res.status(404).json({ error: 'Message not found' });
        live.send([req.user.id, recipientId], 'removed', { id });
        res.json({ ok: true });
    });

    router.post('/read', async (req, res) => {
        const { with: username, upTo } = req.body ?? {};
        if (!isMessageId(upTo)) return badRequest(res, 'upTo must be a message id');
        const other = await findOther(req, res, 'with', username);
        if (!other) return;
        await store.markRead(req.user, other, upTo);
        live.send([req.user.id], 'read', { with: other.username, upTo });
        res.json({ ok: true });
    });

    router.get('/events', (req, res) => live.connect(req.user, req.sessionId, res));

    return router;
}
