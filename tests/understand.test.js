import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseNumber } from '../frontend/js/voice/names.js';
import {
    afterWakeWord,
    guess,
    isNo,
    isYes,
    parseRead,
    tidy,
    understand,
    wantsChange,
} from '../frontend/js/voice/understand.js';

const nameOf = (phrase) => understand(phrase)?.name ?? null;

test('understands different ways to say the same thing', () => {
    const cases = {
        help: ['help', 'What can I say?', 'help me please'],
        read: [
            'read',
            'please read my messages',
            'check my messages',
            'what did Kelra say',
            'messages',
        ],
        whatsNew: [
            "what's new",
            'do I have any messages',
            'any new messages',
            'unread',
            'any news',
        ],
        reply: ['reply', 'write back', 'reply to him', 'send a reply', 'I want to reply'],
        send: ['message', 'message Kelra', 'can you text Kelra', 'ask Kelra are you coming'],
        open: ['open Kelra', 'open the chat with Kelra', 'show me Kelra', 'navigate to Kelra'],
        back: ['go back', 'back', 'chats', 'go back to my chats'],
        where: ['who', 'who am I talking to', 'where am I'],
        whoIsOnline: ['who is online right now', "who's here"],
        settings: ['settings', 'go to settings', 'change settings'],
        faster: ['faster', 'can you speak a little faster please'],
        louder: ['louder', 'increase the volume'],
        darkMode: ['dark mode', 'turn on dark mode'],
        lightMode: ['switch to light mode', 'turn off dark mode'],
        biggerText: ['bigger text', 'make the text bigger'],
        takeBack: ['take it back', 'delete my last message', 'unsend that'],
        undo: ['undo', 'undo that', 'bring it back'],
        logOut: ['log out', 'log me out', 'sign off'],
        repeat: ['repeat that please', 'say that again'],
        call: ['call Kelra', 'video call Kelra'],
    };
    for (const [name, phrases] of Object.entries(cases)) {
        for (const phrase of phrases) assert.equal(nameOf(phrase), name, phrase);
    }
    for (const phrase of ['', 'banana', 'the whole thing']) assert.equal(nameOf(phrase), null);
});

test('a command inside a message stays part of the message', () => {
    assert.deepEqual(understand('tell Kelra drive faster'), {
        name: 'send',
        who: 'Kelra drive faster',
    });
    assert.deepEqual(understand('reply stop listening'), { name: 'reply', body: 'stop listening' });
    assert.deepEqual(understand('reply call me please'), { name: 'reply', body: 'call me please' });
    assert.deepEqual(understand('let Kelra know I am in settings'), {
        name: 'send',
        who: 'Kelra',
        body: 'I am in settings',
    });
});

test('only a plain yes sends a message', () => {
    for (const text of ['yes', 'Yes please.', 'send it', 'okay', 'yes, send it']) {
        assert.equal(isYes(text), true, text);
    }
    const unsure = [
        'ok wait',
        'yes but change it',
        'not yet',
        'right now is bad',
        'send it later',
        'yesterday',
        'sure is loud here',
        'okay hold on',
        'no',
        '',
    ];
    for (const text of unsure) assert.equal(isYes(text), false, text);
});

test('changing a message is not the same as dropping it', () => {
    assert.equal(isNo('no'), true);
    assert.equal(isNo('Never mind.'), true);
    assert.equal(isNo('no change it'), false);
    assert.equal(wantsChange('no change it'), true);
    assert.equal(wantsChange('now'), false);
});

test('parseRead finds how many messages and whose', () => {
    const read = (text) => parseRead(text, parseNumber);
    assert.deepEqual(read('last three messages'), { count: 3, who: '' });
    assert.deepEqual(read('the last message'), { count: 1, who: '' });
    assert.deepEqual(read("Kelra's messages"), { count: 0, who: 'Kelra' });
    assert.deepEqual(read('my messages'), { count: 0, who: '' });
});

test('the wake word is needed at the start', () => {
    assert.equal(afterWakeWord('Hey chat, read'), 'read');
    assert.equal(afterWakeWord('hearchat'), '');
    assert.equal(afterWakeWord('chat with Kelra'), null);
    assert.equal(afterWakeWord('they chat a lot'), null);
});

test('unclear phrases lead to at most three guesses', () => {
    const names = (text, named) => guess(text, named).map(({ intent }) => intent.name);
    assert.deepEqual(names('bring up Kelra', 'Kelra'), ['open', 'send']);
    assert.deepEqual(names("you're talking too fast"), ['slower']);
    assert.ok(names('stop the loud text message, wrong last one').length <= 3);
    assert.deepEqual(names('banana'), []);
});

test('tidy starts a message with a capital', () => {
    assert.equal(tidy(' on my way '), 'On my way');
    assert.equal(tidy(''), '');
});
