// Runs the SQL tests against a throwaway MySQL container, never against your own data.
import { spawnSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import mysql from 'mysql2/promise';

const NAME = 'hearchat-test-db';
const PORT = 3308;
const PASSWORD = 'throwaway';
const START_TIMEOUT_MS = 60_000;
// What a server that is still starting answers. Anything else will not fix itself.
const NOT_READY = ['ECONNREFUSED', 'ECONNRESET', 'PROTOCOL_CONNECTION_LOST', 'ETIMEDOUT'];

const run = (command, args, options) => spawnSync(command, args, { stdio: 'inherit', ...options });
const removeContainer = () =>
    run('docker', ['rm', '--force', '--volumes', NAME], { stdio: 'ignore' });

/** MySQL only accepts TCP connections once its first-time setup has finished. */
async function waitUntilReady() {
    const deadline = Date.now() + START_TIMEOUT_MS;
    for (;;) {
        try {
            const connection = await mysql.createConnection({
                host: '127.0.0.1',
                port: PORT,
                user: 'root',
                password: PASSWORD,
                database: 'hearchat_test',
                allowPublicKeyRetrieval: true, // safe here: a throwaway password on this computer
                connectTimeout: 3000,
            });
            await connection.end();
            return;
        } catch (err) {
            if (!NOT_READY.includes(err.code) || Date.now() > deadline) throw err;
            await wait(500);
        }
    }
}

removeContainer(); // left over if an earlier run was interrupted
try {
    const { status } = run('docker', [
        'run',
        '--detach',
        `--name=${NAME}`,
        `--publish=127.0.0.1:${PORT}:3306`,
        '--tmpfs=/var/lib/mysql', // in memory: faster, and nothing is left behind
        `--env=MYSQL_ROOT_PASSWORD=${PASSWORD}`,
        '--env=MYSQL_DATABASE=hearchat_test',
        'mysql:8.4',
    ]);
    if (status !== 0) throw new Error('Could not start the test database. Is Docker running?');
    await waitUntilReady();
    const result = run(process.execPath, ['--test', 'tests/db/chat-store.db.js'], {
        env: { ...process.env, TEST_DB_PORT: String(PORT), TEST_DB_PASSWORD: PASSWORD },
    });
    process.exitCode = result.status ?? 1;
} catch (err) {
    console.error(err.message);
    process.exitCode = 1;
} finally {
    removeContainer();
}
