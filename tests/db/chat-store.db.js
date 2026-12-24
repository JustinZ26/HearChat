// Run with `npm run test:db`, which provides an empty throwaway database.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import mysql from 'mysql2/promise';
import { createChatStore, createPool, PAGE_SIZE } from '../../backend/src/chat-store.js';

const config = {
    host: '127.0.0.1',
    port: Number(process.env.TEST_DB_PORT),
    user: 'root',
    password: process.env.TEST_DB_PASSWORD,
    database: 'hearchat_test',
    allowPublicKeyRetrieval: true, // safe here: a throwaway password on this computer
};
if (!config.port) throw new Error('Run these tests with "npm run test:db".');

let pool;
let store;

before(async () => {
    const setup = await mysql.createConnection({ ...config, multipleStatements: true });
    for (const file of ['schema.sql', 'seed.sql']) {
        await setup.query(
            await readFile(new URL(`../../database/${file}`, import.meta.url), 'utf8'),
        );
    }
    await setup.end();
    pool = createPool(config);
    store = createChatStore(pool);
});
after(() => pool?.end());

const join = (...names) => Promise.all(names.map((name) => store.findOrCreateUser(name)));
const personSeenBy = async (me, other) =>
    (await store.getPeople(me)).find((p) => p.id === other.id);

test('the sample data loads', async () => {
    const kelra = await store.findUser('Kelra');
    const people = await store.getPeople(kelra);
    assert.deepEqual(
        people.slice(0, 2).map((p) => [p.username, p.unread]),
        [
            ['JingkoisReal', 1],
            ['Erlangga', 1],
        ],
    );
});

test('names that differ only in case are one user, shown as first typed', async () => {
    const [first] = await join('Justin');
    const [again] = await join('jUSTIN');
    assert.deepEqual(again, first);
    assert.equal(again.username, 'Justin');
    const [other] = await join('Justin_');
    assert.notEqual(other.id, first.id);
});

test('joining with the same new name at once creates one user', async () => {
    const users = await join(...Array(8).fill('Together'));
    assert.equal(new Set(users.map((u) => u.id)).size, 1);
});

test('sessions work until they expire or are deleted', async () => {
    const [user] = await join('Session');
    const inOneMinute = new Date(Date.now() + 60_000);
    const [live, old] = ['a'.repeat(64), 'b'.repeat(64)];
    await store.createSession({ tokenHash: live, userId: user.id, expiresAt: inOneMinute });
    await store.createSession({ tokenHash: old, userId: user.id, expiresAt: new Date(0) });
    assert.deepEqual(await store.findSessionUser(live), user);
    assert.equal(await store.findSessionUser(old), null);
    await store.deleteSession(live);
    assert.equal(await store.findSessionUser(live), null);
});

test('messages keep their text, order and time', async () => {
    const [ann, bob] = await join('Ann', 'Bob');
    const sent = [];
    for (const text of ['one', 'two 👋 é', "'; DROP TABLE users; --"]) {
        sent.push(await store.saveMessage(ann, bob, text));
    }
    sent.push(await store.saveMessage(bob, ann, 'reply'));
    assert.deepEqual(await store.getMessages(bob, ann), sent);

    const [[row]] = await pool.query(
        'SELECT ABS(TIMESTAMPDIFF(SECOND, sent_at, UTC_TIMESTAMP(3))) AS age FROM messages WHERE id = ?',
        [sent[0].id],
    );
    assert.ok(row.age < 30, 'times are stored in UTC');
});

test('the longest allowed message fits', async () => {
    const [ann, bob] = await join('Ann', 'Bob');
    const text = 'é'.repeat(2000);
    assert.equal((await store.saveMessage(ann, bob, text)).text, text);
    assert.equal((await store.getMessages(ann, bob)).at(-1).text, text);
});

test('unread counts belong to the recipient and stop at the message read', async () => {
    const [cat, dan] = await join('Cat', 'Dan');
    const first = await store.saveMessage(cat, dan, '1');
    await store.saveMessage(cat, dan, '2');
    const last = await store.saveMessage(cat, dan, '3');
    assert.equal((await personSeenBy(dan, cat)).unread, 3);
    assert.equal((await personSeenBy(cat, dan)).unread, 0);
    assert.deepEqual((await personSeenBy(dan, cat)).lastMessage, last);

    await store.markRead(cat, dan, last.id); // Cat received nothing, so nothing changes
    assert.equal((await personSeenBy(dan, cat)).unread, 3);
    await store.markRead(dan, cat, first.id);
    assert.equal((await personSeenBy(dan, cat)).unread, 2);
    await store.markRead(dan, cat, last.id);
    assert.equal((await personSeenBy(dan, cat)).unread, 0);
});

test('only the sender can delete a message', async () => {
    const [una, val] = await join('Una', 'Val');
    const first = await store.saveMessage(una, val, 'stays');
    const second = await store.saveMessage(una, val, 'goes');
    assert.equal(await store.deleteMessage(val, second.id), null);
    assert.equal(await store.deleteMessage(una, second.id), val.id);
    assert.equal(await store.deleteMessage(una, second.id), null);
    assert.deepEqual(await store.getMessages(val, una), [first]);
    const seen = await personSeenBy(val, una);
    assert.equal(seen.unread, 1);
    assert.deepEqual(seen.lastMessage, first);
});

test('a chat is private between two people', async () => {
    const [eve, fay, gus] = await join('Eve', 'Fay', 'Gus');
    await store.saveMessage(eve, fay, 'secret');
    assert.deepEqual(await store.getMessages(gus, eve), []);
    assert.deepEqual(await store.getMessages(gus, fay), []);
    const seen = await personSeenBy(gus, eve);
    assert.equal(seen.lastMessage, null);
    assert.equal(seen.unread, 0);
});

test('recent chats come first, then everyone else from A to Z', async () => {
    const [hal] = await join('Hal');
    const [ivy, jon] = await join('Ivy', 'Jon');
    await store.saveMessage(hal, jon, 'older');
    await store.saveMessage(ivy, hal, 'newer');
    const names = (await store.getPeople(hal)).map((p) => p.username);
    assert.deepEqual(names.slice(0, 2), ['Ivy', 'Jon']);
    const others = names.slice(2).map((name) => name.toLowerCase());
    assert.deepEqual(others, [...others].sort());
    assert.ok(!names.includes('Hal'));
});

test('long chats load one page at a time without gaps', async () => {
    const [kim, lee] = await join('Kim', 'Lee');
    const total = PAGE_SIZE + 5;
    for (let i = 1; i <= total; i += 1) await store.saveMessage(kim, lee, String(i));
    const newest = await store.getMessages(kim, lee);
    assert.equal(newest.length, PAGE_SIZE);
    assert.equal(newest.at(-1).text, String(total));
    const older = await store.getMessages(kim, lee, newest[0].id);
    assert.deepEqual(
        older.map((m) => m.text),
        ['1', '2', '3', '4', '5'],
    );
});
