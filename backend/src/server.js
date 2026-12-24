import { createApp } from './app.js';
import { createChatStore, createPool } from './chat-store.js';
import { loadConfig } from './config.js';

try {
    const config = loadConfig();
    const pool = createPool(config.db);
    await pool.query('SELECT 1').catch((err) => {
        throw new Error(`Cannot reach MySQL (${err.code}). Run "npm run db:up" first.`);
    });

    const server = createApp(createChatStore(pool)).listen(config.port, (err) => {
        if (err) {
            console.error(`Cannot listen on port ${config.port}: ${err.message}`);
            process.exit(1);
        }
        console.log(`HearChat is running at http://localhost:${server.address().port}`);
    });
} catch (err) {
    console.error(err.message);
    process.exit(1);
}
