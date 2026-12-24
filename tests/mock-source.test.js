import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMockSource } from '../frontend/js/data/mock-source.js';

function fakeStorage() {
    const values = new Map();
    return {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
    };
}

async function signedIn(username = 'Alex', storage = fakeStorage()) {
    const source = createMockSource(storage, { getReplyDelay: () => 0 });
    await source.login(username);
    return source;
}

const findPerson = async (source, username) =>
    (await source.getPeople()).find((p) => p.username === username);

test('signing in and out', async () => {
    const storage = fakeStorage();
    const source = await signedIn('Alex', storage);
    assert.deepEqual(await createMockSource(storage).getSession(), { username: 'Alex' });
    await source.logout();
    assert.equal(await source.getSession(), null);
    await assert.rejects(source.getPeople(), { status: 401 });
});

test('a sent message is answered through subscribe()', async () => {
    const source = await signedIn();
    const received = [];
    const reply = new Promise((resolve) => {
        source.subscribe({
            onReconnect() {},
            onMessage(message) {
                received.push(message);
                if (message.from === 'Kelra') resolve(message);
            },
        });
    });
    const sent = await source.sendMessage('kelra', 'hi');
    assert.deepEqual([sent.from, sent.to, sent.text], ['Alex', 'Kelra', 'hi']);
    const { id, to } = await reply;
    assert.equal(to, 'Alex');
    assert.deepEqual(received[0], sent);

    const [first] = await source.getPeople();
    assert.equal(first.username, 'Kelra', 'the most recent chat comes first');
    assert.equal(first.unread, 1);
    assert.equal(first.lastMessage.id, id);
    assert.equal((await source.getMessages('Kelra')).at(-1).id, id);
});

test('markRead stops at the given message', async () => {
    const source = await signedIn();
    source.subscribe({ onReconnect() {}, onRead() {} });
    const messages = await source.getMessages('Erlangga');
    assert.equal((await findPerson(source, 'Erlangga')).unread, 3);
    await source.markRead('Erlangga', messages[1].id);
    assert.equal((await findPerson(source, 'Erlangga')).unread, 1);
});

test('getMessages can load the messages before an id', async () => {
    const source = await signedIn();
    const messages = await source.getMessages('Erlangga');
    assert.deepEqual(
        await source.getMessages('Erlangga', { before: messages[2].id }),
        messages.slice(0, 2),
    );
});

test('a visitor using a sample name does not see themselves', async () => {
    const source = await signedIn('kelra');
    assert.deepEqual(await source.getSession(), { username: 'Kelra' });
    assert.equal(await findPerson(source, 'Kelra'), undefined);
    await assert.rejects(source.sendMessage('Kelra', 'hi'), { status: 404 });
});

test('another name starts with fresh chats; the same name keeps them', async () => {
    const source = await signedIn('Alex');
    const { id } = await source.sendMessage('Kelra', 'private');
    const hasMessage = async () => (await source.getMessages('Kelra')).some((m) => m.id === id);
    await source.logout();
    await source.login('ALEX');
    assert.equal(await hasMessage(), true);
    await source.logout();
    await source.login('Sam');
    assert.equal(await hasMessage(), false);
});

test('only your own messages can be deleted, and ids are not reused', async () => {
    const source = await signedIn();
    const removed = [];
    source.subscribe({ onReconnect() {}, onMessage() {}, onRemoved: ({ id }) => removed.push(id) });
    const theirs = (await source.getMessages('Erlangga'))[0];
    await assert.rejects(source.deleteMessage(theirs.id), { status: 404 });
    const { id } = await source.sendMessage('JingkoGod', 'oops');
    await source.deleteMessage(id);
    assert.deepEqual(removed, [id]);
    assert.ok(!(await source.getMessages('JingkoGod')).some((m) => m.id === id));
    assert.ok((await source.sendMessage('JingkoGod', 'again')).id > id);
});

test('unknown people are rejected', async () => {
    const source = await signedIn();
    await assert.rejects(source.getMessages('Nobody'), /Person not found/);
});
