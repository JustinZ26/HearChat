import { Router } from 'express';

const MAX_TEXT_LENGTH = 5000;
const MAX_TIME_LENGTH = 10; // matches messages.time in database/schema.sql

const isFilled = (value, maxLength = 100) =>
    typeof value === 'string' && value.trim() !== '' && value.length <= maxLength;

export function createChatRoutes(store) {
    const router = Router();
    const notFound = (res) => res.status(404).json({ error: 'Contact not found' });
    const badRequest = (res, error) => res.status(400).json({ error });

    router.get('/get-all-data', async (req, res) => {
        res.json(await store.getAllData());
    });

    router.get('/get-messages', async (req, res) => {
        if (!isFilled(req.query.name)) return badRequest(res, 'name is required');
        const messages = await store.getMessages(req.query.name);
        return messages ? res.json(messages) : notFound(res);
    });

    router.post('/save-message', async (req, res) => {
        const { to, from, text, time } = req.body ?? {};
        if (!isFilled(to)) return badRequest(res, 'to is required');
        if (from !== 'me' && from !== 'them') return badRequest(res, 'from must be me or them');
        if (!isFilled(text, MAX_TEXT_LENGTH)) {
            return badRequest(res, `text must have 1 to ${MAX_TEXT_LENGTH} characters`);
        }
        if (!isFilled(time, MAX_TIME_LENGTH)) return badRequest(res, 'time is invalid');

        const saved = await store.saveMessage({ to, from, text, time });
        return saved ? res.json({ ok: true }) : notFound(res);
    });

    router.post('/mark-read', async (req, res) => {
        const { name } = req.body ?? {};
        if (!isFilled(name)) return badRequest(res, 'name is required');
        return (await store.markRead(name)) ? res.json({ ok: true }) : notFound(res);
    });

    return router;
}
