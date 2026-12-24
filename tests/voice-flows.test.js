import assert from 'node:assert/strict';
import { test } from 'node:test';
import { choosePerson, getChoices } from '../frontend/js/voice/choose.js';
import { nameFromSpeech } from '../frontend/js/voice/sign-in-flow.js';
import { splitSentences } from '../frontend/js/voice/speech.js';

const people = (...usernames) => usernames.map((username) => ({ username }));

/** A session that gives these answers, one per question. */
function answering(...answers) {
    const questions = [];
    const ask = async (question) => {
        questions.push(question);
        return answers.shift() ?? null;
    };
    return { ask, questions };
}

test('getChoices offers five people at a time, numbered from one', () => {
    const everyone = people('A1', 'B2', 'C3', 'D4', 'E5', 'F6');
    const first = getChoices(everyone, 0);
    assert.equal(first.choices.length, 5);
    assert.match(first.prompt, /^1, A1\. .*“next” for more people\.$/);
    assert.equal(getChoices(everyone, 1).prompt, '1, F6. Say a number or a name.');
    assert.equal(getChoices(everyone.slice(0, 5), 0).hasNext, false);
});

test('choosePerson asks only when it is not clear', async () => {
    const everyone = people('Ann', 'Bob', 'Kelra', 'Dee', 'Eve', 'Fay');
    const choose = (session, found = []) => choosePerson(session, found, everyone, 'Who?');

    const silent = answering();
    assert.equal((await choose(silent, [everyone[1]])).username, 'Bob');
    assert.equal(silent.questions.length, 0);

    assert.equal((await choose(answering('two'))).username, 'Bob');
    assert.equal((await choose(answering('next', 'one'))).username, 'Fay');
    assert.equal((await choose(answering('Keller'))).username, 'Kelra');
    assert.equal(await choose(answering('cancel')), null);
    assert.equal(await choose(answering(null)), null);

    const lost = answering('banana', 'banana', 'one');
    assert.equal(await choose(lost), null, 'gives up after two misses');
    assert.match(lost.questions[1], /don’t know that name/);
});

test('a spoken name becomes a username', () => {
    assert.equal(nameFromSpeech('my name is sam lee'), 'SamLee');
    assert.equal(nameFromSpeech('D a n a.'), 'DANA');
    assert.equal(nameFromSpeech('Kelra'), 'Kelra');
});

test('splitSentences keeps every character', () => {
    for (const text of ['Hi Sam. “Are you there?” Send it?', '...', 'no end', '👋 é! ok']) {
        assert.equal(splitSentences(text).join(''), text);
    }
    assert.equal(splitSentences('One. Two! Three?').length, 3);
});
