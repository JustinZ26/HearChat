import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { createApp } from '../backend/src/app.js';
import { createLiveEvents } from '../backend/src/live-events.js';
import { createFakeStore } from './fake-store.js';

const OFFLINE_DELAY_MS = 50;
let store;
let server;
let baseUrl;

beforeEach(async () => {
    store = createFakeStore(['Kelra']);
    const live = createLiveEvents({ offlineDelayMs: OFFLINE_DELAY_MS });
    server = createApp(store, live).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://localhost:${server.address().port}/api`;
});
afterEach(() => {
    server.close();
    server.closeAllConnections();
});

function call(path, { method = 'GET', body, cookie = '' } = {}) {
    return fetch(baseUrl + path, {
        method,
        headers: { 'Content-Type': 'application/json', cookie },
        body: typeof body === 'object' ? JSON.stringify(body) : body,
    });
}

/** Signs in and returns helpers that act as that user. */
async function signIn(username) {
    const res = await call('/session', { method: 'POST', body: { username } });
    assert.equal(res.status, 200);
    const setCookie = res.headers.getSetCookie().at(-1);
    const [cookie] = setCookie.split(';');
    return {
        cookie,
        setCookie,
        username: (await res.json()).username,
        get: (path) => call(path, { cookie }),
        post: (path, body) => call(path, { method: 'POST', body, cookie }),
        logout: () => call('/session', { method: 'DELETE', cookie }),
    };
}

/** Opens the event stream; `next(event)` waits for the next event of that name. */
async function listen(user) {
    const res = await user.get('/events');
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    const events = [];
    let buffer = '';
    async function next(name) {
        for (;;) {
            const index = events.findIndex(({ event }) => event === name);
            if (index !== -1) return events.splice(index, 1)[0].data;
            const { value, done } = await reader.read();
            if (done) return null;
            buffer += value;
            const blocks = buffer.split('\n\n');
            buffer = blocks.pop();
            for (const block of blocks) {
                const match = block.match(/^event: (.*)\ndata: (.*)$/);
                if (match) events.push({ event: match[1], data: JSON.parse(match[2]) });
            }
        }
    }
    return { res, next, close: () => reader.cancel() };
}

test('signing in joins a new name and reuses an existing one whatever its case', async () => {
    assert.equal((await signIn('Alex')).username, 'Alex');
    assert.equal((await signIn('ALEX')).username, 'Alex');
    assert.equal((await signIn('kelra')).username, 'Kelra');
});

test('the session cookie is hidden from scripts and other sites', async () => {
    const { setCookie } = await signIn('Alex');
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    assert.match(setCookie, /Max-Age=2592000/);
});

test('rejects invalid usernames', async () => {
    const bad = ['', 'a', 'x'.repeat(21), 'two words', 'émile', 'a-b', 'alex\n', 5, null, ['ab']];
    for (const username of bad) {
        const res = await call('/session', { method: 'POST', body: { username } });
        assert.equal(res.status, 400, JSON.stringify(username));
    }
    assert.equal((await call('/session', { method: 'POST', body: '{broken' })).status, 400);
});

test('every other route answers 401 without a session', async () => {
    const routes = [
        ['GET', '/session'],
        ['DELETE', '/session'],
        ['GET', '/people'],
        ['GET', '/messages?with=Kelra'],
        ['POST', '/messages'],
        ['DELETE', '/messages/1'],
        ['POST', '/read'],
        ['GET', '/events'],
    ];
    for (const [method, path] of routes) {
        for (const cookie of ['', 'hearchat_session=made-up']) {
            const res = await call(path, { method, cookie });
            assert.equal(res.status, 401, `${method} ${path}`);
        }
    }
});

test('logging out ends the session and its event stream', async () => {
    const alex = await signIn('Alex');
    const stream = await listen(alex);
    assert.equal((await alex.logout()).status, 200);
    assert.equal(await stream.next('message'), null);
    assert.equal((await alex.get('/people')).status, 401);
});

test('signing in as someone else ends the previous session', async () => {
    const alex = await signIn('Alex');
    await alex.post('/session', { username: 'Sam' });
    assert.equal((await alex.get('/session')).status, 401);
});

test('the sender always comes from the session', async () => {
    const alex = await signIn('Alex');
    const res = await alex.post('/messages', { to: 'kelra', text: 'hi', from: 'Kelra' });
    const message = await res.json();
    assert.equal(message.from, 'Alex');
    assert.equal(message.to, 'Kelra');
    assert.equal(new Date(message.sentAt).toISOString(), message.sentAt);
});

test('a third person sees nothing of a chat', async () => {
    const alex = await signIn('Alex');
    const sam = await signIn('Sam');
    await alex.post('/messages', { to: 'Kelra', text: 'secret' });
    assert.deepEqual(await (await sam.get('/messages?with=Alex')).json(), []);
    assert.deepEqual(await (await sam.get('/messages?with=Kelra')).json(), []);
});

test('rejects invalid messages without saving them', async () => {
    const alex = await signIn('Alex');
    const cases = [
        [{ text: 'hi' }, 400],
        [{ to: ['Kelra'], text: 'hi' }, 400],
        [{ to: 'Kelra', text: '   ' }, 400],
        [{ to: 'Kelra', text: 'x'.repeat(2001) }, 400],
        [{ to: 'alex', text: 'to myself' }, 400],
        ['{broken json', 400],
        [{ to: 'Nobody', text: 'hi' }, 404],
    ];
    for (const [body, status] of cases) {
        assert.equal((await alex.post('/messages', body)).status, status, JSON.stringify(body));
    }
    assert.deepEqual(store.messages, []);
});

test('checks the input for reading a chat and marking it as read', async () => {
    const alex = await signIn('Alex');
    const statusOf = async (path) => (await alex.get(path)).status;
    assert.equal(await statusOf('/messages'), 400);
    assert.equal(await statusOf('/messages?with=Nobody'), 404);
    assert.equal(await statusOf('/messages?with=Kelra&before=soon'), 400);
    assert.equal(await statusOf('/messages?with=Kelra&before=5'), 200);
    assert.equal((await alex.post('/read', { with: 'Kelra' })).status, 400);
    assert.equal((await alex.post('/read', { with: 'Kelra', upTo: '3' })).status, 400);
    assert.equal((await alex.post('/read', { with: 'Nobody', upTo: 3 })).status, 404);
    assert.equal((await alex.post('/read', { with: 'Kelra', upTo: 3 })).status, 200);
    assert.deepEqual(store.reads, [['Alex', 'Kelra', 3]]);
});

test('messages reach both people live, and nobody else', async () => {
    const [alex, sam, kim] = [await signIn('Alex'), await signIn('Sam'), await signIn('Kim')];
    const [alexTab, samTab, samTab2, kimTab] = await Promise.all([
        listen(alex),
        listen(sam),
        listen(sam),
        listen(kim),
    ]);
    await alex.post('/messages', { to: 'Sam', text: 'first' });
    for (const tab of [alexTab, samTab, samTab2]) {
        assert.equal((await tab.next('message')).text, 'first');
    }
    // Kim's first message is the one meant for them, so the other never arrived.
    await alex.post('/messages', { to: 'Kim', text: 'second' });
    assert.equal((await kimTab.next('message')).text, 'second');

    await sam.post('/read', { with: 'Alex', upTo: 1 });
    assert.deepEqual(await samTab2.next('read'), { with: 'Alex', upTo: 1 });
});

test('only the sender can take a message back, and it disappears for both', async () => {
    const [alex, sam, kim] = [await signIn('Alex'), await signIn('Sam'), await signIn('Kim')];
    const samTab = await listen(sam);
    const { id } = await (await alex.post('/messages', { to: 'Sam', text: 'oops' })).json();
    const remove = (user, target) =>
        call(`/messages/${target}`, { method: 'DELETE', cookie: user.cookie });

    assert.equal((await remove(sam, id)).status, 404, 'not by the recipient');
    assert.equal((await remove(kim, id)).status, 404, 'not by someone else');
    assert.equal((await remove(alex, 'last')).status, 400);
    assert.equal(store.messages.length, 1);

    assert.equal((await remove(alex, id)).status, 200);
    assert.deepEqual(await samTab.next('removed'), { id });
    assert.deepEqual(store.messages, []);
    assert.equal((await remove(alex, id)).status, 404);
});

test('presence follows connections, and a quick reconnect does not flicker', async () => {
    const [alex, sam] = [await signIn('Alex'), await signIn('Sam')];
    const alexTab = await listen(alex);
    assert.deepEqual(await alexTab.next('presence'), { username: 'Alex', online: true });

    const isSamOnline = async () =>
        (await (await alex.get('/people')).json()).find((p) => p.username === 'Sam').online;
    assert.equal(await isSamOnline(), false);

    const first = await listen(sam);
    assert.deepEqual(await alexTab.next('presence'), { username: 'Sam', online: true });
    await first.close();
    const second = await listen(sam);
    await new Promise((resolve) => setTimeout(resolve, OFFLINE_DELAY_MS * 3));
    assert.equal(await isSamOnline(), true);

    await second.close();
    // The next event is "offline", so the reconnect caused none.
    assert.deepEqual(await alexTab.next('presence'), { username: 'Sam', online: false });
    assert.equal(await isSamOnline(), false);
});

test('serves the frontend but nothing outside it', async () => {
    const root = baseUrl.replace('/api', '');
    assert.equal((await fetch(`${root}/index.html`)).status, 200);
    for (const path of [
        '/.env',
        '/package.json',
        '/backend/src/server.js',
        '/%2e%2e/package.json',
    ]) {
        assert.equal((await fetch(root + path)).status, 404, path);
    }
});

test('hides internal error details', async (t) => {
    const alex = await signIn('Alex');
    t.mock.method(console, 'error', () => {});
    t.mock.method(store, 'getPeople', async () => {
        throw new Error('secret database detail');
    });
    const res = await alex.get('/people');
    assert.equal(res.status, 500);
    assert.deepEqual(await res.json(), { error: 'Internal server error' });
});
