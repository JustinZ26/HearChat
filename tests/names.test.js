import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findNamed, matchName, parseNumber } from '../frontend/js/voice/names.js';

const people = (...usernames) => usernames.map((username) => ({ username }));
const EVERYONE = people('Erlangga', 'JingkoisReal', 'Kelra', 'JingkoGod');
const names = (phrase, list = EVERYONE) =>
    matchName(phrase, list).found.map(({ username }) => username);

test('names match without case, spaces or underscores', () => {
    assert.deepEqual(names('jing kois real'), ['JingkoisReal']);
    assert.deepEqual(names('SAM LEE', people('sam_lee', 'Kelra')), ['sam_lee']);
    assert.deepEqual(names('Bartholomew'), []);
    assert.deepEqual(names(''), []);
});

test('names match when they are misheard', () => {
    assert.deepEqual(names('airlangga'), ['Erlangga']);
    assert.deepEqual(names('Keller'), ['Kelra']);
    assert.deepEqual(names('jingle god'), ['JingkoGod']);
    assert.deepEqual(names('jing koi is real'), ['JingkoisReal']);
});

test('everyone who fits is returned when a name is not clear', () => {
    assert.deepEqual(names('jingko'), ['JingkoisReal', 'JingkoGod']);
    assert.deepEqual(names('sam lee', people('sam_lee', 'SamLee')), ['sam_lee', 'SamLee']);
});

test('an exact name wins, and the longer one of two', () => {
    assert.deepEqual(names('anna', people('Ann', 'Anna')), ['Anna']);
    assert.deepEqual(names('ann', people('Ann', 'Anna')), ['Ann']);
    assert.deepEqual(names('jingko is real', people('Jingko', 'JingkoisReal')), ['JingkoisReal']);
});

test('the words after the name are the message', () => {
    assert.equal(matchName('Kelra I am on my way', EVERYONE).rest, 'I am on my way');
    assert.equal(matchName('jing kois real hello', EVERYONE).rest, 'hello');
});

test('findNamed only accepts a clear name', () => {
    assert.equal(findNamed("bring up Kelra's page", EVERYONE).username, 'Kelra');
    assert.equal(findNamed('clear the screen', EVERYONE), null);
});

test('parseNumber reads digits, words and what they sound like', () => {
    assert.equal(parseNumber('Number three.'), 3);
    assert.equal(parseNumber('12'), 12);
    assert.equal(parseNumber('too'), 2);
    assert.equal(parseNumber('often'), null);
    assert.equal(parseNumber('three people'), null);
});
