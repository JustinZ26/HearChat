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

const message = { to: 'Kelra', from: 'them', text: 'hi', time: '1:00 PM' };
const kelra = async (source) =>
    (await source.getAllData()).contacts.find((c) => c.name === 'Kelra');

test('a saved message appears in the chat and the contact preview', async () => {
    const source = createMockSource(fakeStorage());
    await source.saveMessage(message);
    assert.deepEqual((await source.getMessages('Kelra')).at(-1), {
        from: 'them',
        text: 'hi',
        time: '1:00 PM',
    });
    const contact = await kelra(source);
    assert.equal(contact.lastMessage, 'hi');
    assert.equal(contact.unread, 1);

    await source.markRead('Kelra');
    assert.equal((await kelra(source)).unread, 0);
});

test('changes persist in storage and do not leak into other visits', async () => {
    const storage = fakeStorage();
    await createMockSource(storage).saveMessage(message);
    assert.equal((await kelra(createMockSource(storage))).lastMessage, 'hi');
    assert.equal((await kelra(createMockSource(fakeStorage()))).lastMessage, 'hello');
});

test('unknown contacts are rejected', async () => {
    const source = createMockSource(fakeStorage());
    await assert.rejects(source.getMessages('Nobody'), /Contact not found/);
});
