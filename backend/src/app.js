import { fileURLToPath } from 'node:url';
import express from 'express';
import { createChatRoutes } from './chat-routes.js';

// Serve only this folder: the repo root holds backend source and .env.
const FRONTEND_DIR = fileURLToPath(new URL('../../frontend', import.meta.url));

/** Builds the app around a store, so tests can pass a fake one instead of MySQL. */
export function createApp(store) {
    const app = express();
    app.disable('x-powered-by');
    app.use(express.json());
    app.use('/api', createChatRoutes(store));
    app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
    app.use(express.static(FRONTEND_DIR));

    // Express identifies error handlers by their four parameters.
    app.use((err, req, res, _next) => {
        const status = err.status ?? 500;
        if (status >= 500) console.error(err);
        res.status(status).json({ error: status >= 500 ? 'Internal server error' : 'Bad request' });
    });
    return app;
}
