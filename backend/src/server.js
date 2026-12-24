import { createApp } from './app.js';
import { createChatStore, createPool } from './chat-store.js';
import { loadConfig } from './config.js';

try {
    const config = loadConfig();
    const pool = createPool(config.db);
    await pool.query('SELECT token_hash FROM sessions LIMIT 1').catch((err) => {
        if (err.code === 'ER_NO_SUCH_TABLE') {
            throw new Error(
                'The database has an older layout. "npm run db:reset" updates it, but erases local data.',
            );
        }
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
