import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyLatestPage, mergeMessages } from '../frontend/js/chat/message-list.js';

const list = (...ids) => ids.map((id) => ({ id }));
const ids = (messages) => messages.map((m) => m.id);

test('mergeMessages keeps the order and never repeats a message', () => {
    assert.deepEqual(ids(mergeMessages(list(1, 3), list(3, 2, 4))), [1, 2, 3, 4]);
});

test('applyLatestPage keeps older messages that are already loaded', () => {
    assert.deepEqual(ids(applyLatestPage(list(1, 2, 3), list(2, 3, 4), 3)), [1, 2, 3, 4]);
});

test('applyLatestPage starts over when messages in between are missing', () => {
    assert.deepEqual(ids(applyLatestPage(list(1, 2), list(7, 8, 9), 3)), [7, 8, 9]);
});

test('applyLatestPage drops messages that were taken back meanwhile', () => {
    assert.deepEqual(ids(applyLatestPage(list(1, 2, 3, 4), list(2, 4, 5), 3)), [1, 2, 4, 5]);
    assert.deepEqual(ids(applyLatestPage(list(1, 2, 3), list(1), 3)), [1]);
    assert.deepEqual(ids(applyLatestPage(list(1), [], 3)), []);
});

test('applyLatestPage keeps messages that arrived during the request', () => {
    assert.deepEqual(ids(applyLatestPage(list(1), list(1, 2), 3, list(3))), [1, 2, 3]);
});
