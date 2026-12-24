import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contactLabel, messageLabel } from '../frontend/js/chat/labels.js';
import { targetIndex } from '../frontend/js/shared/roving-focus.js';

test('contactLabel includes what is otherwise only shown visually', () => {
    const contact = {
        name: 'Kelra',
        status: 'offline',
        unread: 2,
        lastMessage: 'hello',
        time: '6:07 PM',
    };
    assert.equal(
        contactLabel(contact),
        'Kelra, offline, 2 unread messages, last message at 6:07 PM: hello',
    );
    assert.equal(contactLabel({ ...contact, unread: 0, lastMessage: '' }), 'Kelra, offline');
});

test('messageLabel says who sent the message', () => {
    const message = { from: 'me', text: 'hi', time: '1:00 PM' };
    assert.equal(messageLabel(message, 'Kelra'), 'You said: hi, 1:00 PM');
    assert.equal(messageLabel({ ...message, from: 'them' }, 'Kelra'), 'Kelra said: hi, 1:00 PM');
});

test('targetIndex moves within the list and stops at its ends', () => {
    assert.equal(targetIndex('ArrowDown', 0, 3), 1);
    assert.equal(targetIndex('ArrowDown', 2, 3), 2);
    assert.equal(targetIndex('ArrowUp', 0, 3), 0);
    assert.equal(targetIndex('Home', 2, 3), 0);
    assert.equal(targetIndex('End', 0, 3), 2);
    assert.equal(targetIndex('a', 1, 3), null);
});
