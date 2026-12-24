import { Router } from 'express';
import { endSession, requireUser, startSession } from './session.js';

// The browser has its own copy (frontend/js/shared/username.js), but that one can be skipped.
const USERNAME = /^[A-Za-z0-9_]{2,20}$/;

export function createSessionRoutes(store, live) {
    const router = Router();

    router.post('/session', async (req, res) => {
        const { username } = req.body ?? {};
        if (typeof username !== 'string' || !USERNAME.test(username)) {
            res.status(400).json({
                error: 'username must have 2 to 20 letters, numbers or underscores',
            });
            return;
        }
        const user = await store.findOrCreateUser(username);
        await endSession(store, live, req, res);
        await startSession(store, res, user);
        res.json({ username: user.username });
    });

    router.get('/session', requireUser, (req, res) => {
        res.json({ username: req.user.username });
    });

    router.delete('/session', requireUser, async (req, res) => {
        await endSession(store, live, req, res);
        res.json({ ok: true });
    });

    return router;
}
