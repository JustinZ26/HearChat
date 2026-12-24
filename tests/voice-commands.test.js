import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    describeUnread,
    findContactInSpeech,
    isYes,
    parseCommand,
    parseSpokenNumber,
} from '../frontend/js/voice/commands.js';

test('parseCommand recognises every documented command', () => {
    const cases = {
        Reply: 'reply',
        'any unread messages': 'unread',
        'who is this': 'who',
        'navigate please': 'navigate',
        'read my messages': 'message',
        'message.': 'message',
        test: 'test',
    };
    for (const [phrase, expected] of Object.entries(cases)) {
        assert.equal(parseCommand(phrase), expected, phrase);
    }
});

test('parseCommand matches whole words only', () => {
    assert.equal(parseCommand('read the latest message'), 'message');
    assert.equal(parseCommand('the whole thing'), null);
    assert.equal(parseCommand(''), null);
});

test('parseSpokenNumber reads digits and words, not parts of words', () => {
    assert.equal(parseSpokenNumber('the last 12'), 12);
    assert.equal(parseSpokenNumber('Three messages'), 3);
    assert.equal(parseSpokenNumber('ten'), 10);
    assert.equal(parseSpokenNumber('0'), 0);
    assert.equal(parseSpokenNumber('often someone'), null);
});

test('isYes accepts yes as a word', () => {
    assert.equal(isYes('Yes please'), true);
    assert.equal(isYes('yesterday'), false);
    assert.equal(isYes('no'), false);
});

test('findContactInSpeech ignores case and prefers the longest name', () => {
    const contacts = [{ name: 'Ann' }, { name: 'Anna' }];
    assert.equal(findContactInSpeech('chat with ANNA', contacts).name, 'Anna');
    assert.equal(findContactInSpeech('chat with Bob', contacts), null);
});

test('describeUnread lists only contacts with unread messages', () => {
    const contacts = [
        { name: 'A', unread: 1 },
        { name: 'B', unread: 0 },
        { name: 'C', unread: 2 },
    ];
    assert.equal(
        describeUnread(contacts),
        'You have 1 unread message from A. You have 2 unread messages from C.',
    );
    assert.match(describeUnread([]), /No unread messages/);
});
