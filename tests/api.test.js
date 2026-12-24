import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { createApp } from '../backend/src/app.js';

// Stands in for MySQL. The SQL itself is not covered here.
const store = {
    getAllData: async () => ({ user: { name: 'Me' }, contacts: [] }),
    getMessages: async (name) => (name === 'Kelra' ? [{ from: 'me', text: 'hi' }] : null),
    saveMessage: async (message) => {
        saved.push(message);
        return message.to === 'Kelra';
    },
    markRead: async (name) => name === 'Kelra',
};
let saved;
let server;
let baseUrl;

before(async () => {
    server = createApp(store).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://localhost:${server.address().port}`;
});
beforeEach(() => (saved = []));
after(() => server.close());

const post = (path, body) =>
    fetch(baseUrl + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: typeof body === 'string' ? body : JSON.stringify(body),
    });
const valid = { to: 'Kelra', from: 'me', text: 'hello', time: '1:00 PM' };

test('reads chat data', async () => {
    const all = await fetch(`${baseUrl}/api/get-all-data`);
    assert.equal((await all.json()).user.name, 'Me');
    const messages = await fetch(`${baseUrl}/api/get-messages?name=Kelra`);
    assert.deepEqual(await messages.json(), [{ from: 'me', text: 'hi' }]);
});

test('saves a valid message', async () => {
    assert.equal((await post('/api/save-message', valid)).status, 200);
    assert.deepEqual(saved, [valid]);
});

test('rejects invalid messages without saving them', async () => {
    const bad = [
        { ...valid, to: '' },
        { ...valid, from: 'someone' },
        { ...valid, text: '   ' },
        { ...valid, text: 'x'.repeat(5001) },
        { ...valid, time: 'far too long' },
        '{broken json',
    ];
    for (const body of bad) {
        assert.equal((await post('/api/save-message', body)).status, 400, JSON.stringify(body));
    }
    assert.deepEqual(saved, []);
});

test('answers 404 for unknown contacts and routes', async () => {
    assert.equal((await fetch(`${baseUrl}/api/get-messages?name=Nobody`)).status, 404);
    assert.equal((await post('/api/save-message', { ...valid, to: 'Nobody' })).status, 404);
    assert.equal((await post('/api/mark-read', { name: 'Nobody' })).status, 404);
    assert.equal((await fetch(`${baseUrl}/api/nope`)).status, 404);
});

test('serves the frontend but nothing outside it', async () => {
    assert.equal((await fetch(`${baseUrl}/`)).status, 200);
    for (const path of [
        '/.env',
        '/package.json',
        '/backend/src/server.js',
        '/%2e%2e/package.json',
    ]) {
        assert.equal((await fetch(baseUrl + path)).status, 404, path);
    }
});

test('hides internal error details', async (t) => {
    t.mock.method(console, 'error', () => {});
    t.mock.method(store, 'getAllData', async () => {
        throw new Error('secret database detail');
    });
    const res = await fetch(`${baseUrl}/api/get-all-data`);
    assert.equal(res.status, 500);
    assert.deepEqual(await res.json(), { error: 'Internal server error' });
});
