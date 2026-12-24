import assert from 'node:assert/strict';
import { test } from 'node:test';
import { messageLabel, personLabel, resultsLabel } from '../frontend/js/chat/labels.js';
import { targetIndex } from '../frontend/js/shared/roving-focus.js';

test('personLabel includes what is otherwise only shown visually', () => {
    const lastMessage = {
        from: 'Kelra',
        text: 'hello',
        sentAt: new Date(2020, 2, 5, 18, 7).toISOString(),
    };
    const person = { username: 'Kelra', online: false, unread: 2, lastMessage };
    assert.equal(
        personLabel(person),
        'Kelra, offline, 2 unread messages, last message, Mar 5, 2020: hello',
    );
    assert.match(
        personLabel({ ...person, lastMessage: { ...lastMessage, from: 'Alex' } }),
        /last message from you, /,
    );
    assert.equal(
        personLabel({ ...person, online: true, unread: 0, lastMessage: null }),
        'Kelra, online',
    );
});

test('messageLabel says who sent the message', () => {
    const message = { from: 'Alex', text: 'hi', sentAt: new Date(2020, 2, 5, 13).toISOString() };
    assert.equal(messageLabel(message, 'Kelra'), 'You said: hi, Mar 5, 2020, 1:00 PM');
    assert.match(messageLabel({ ...message, from: 'Kelra' }, 'Kelra'), /^Kelra said: hi/);
});

test('resultsLabel counts people', () => {
    assert.equal(resultsLabel(0), 'No people found');
    assert.equal(resultsLabel(1), '1 person found');
    assert.equal(resultsLabel(3), '3 people found');
});

test('targetIndex moves within the list and stops at its ends', () => {
    assert.equal(targetIndex('ArrowDown', 0, 3), 1);
    assert.equal(targetIndex('ArrowDown', 2, 3), 2);
    assert.equal(targetIndex('ArrowUp', 0, 3), 0);
    assert.equal(targetIndex('Home', 2, 3), 0);
    assert.equal(targetIndex('End', 0, 3), 2);
    assert.equal(targetIndex('a', 1, 3), null);
});
