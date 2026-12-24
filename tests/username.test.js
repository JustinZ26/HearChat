import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkUsername, filterPeople } from '../frontend/js/shared/username.js';

test('checkUsername accepts valid names and ignores spaces around them', () => {
    assert.deepEqual(checkUsername('  Alex_2 '), { username: 'Alex_2' });
    assert.deepEqual(checkUsername('ab'), { username: 'ab' });
    assert.deepEqual(checkUsername('x'.repeat(20)), { username: 'x'.repeat(20) });
});

test('checkUsername explains each kind of invalid name', () => {
    assert.match(checkUsername('  ').error, /type a username/);
    assert.match(checkUsername('a').error, /at least 2/);
    assert.match(checkUsername('x'.repeat(21)).error, /at most 20/);
    for (const name of ['two words', 'a-b', 'émile', '<b>']) {
        assert.match(checkUsername(name).error, /only letters/, name);
    }
});

test('filterPeople ignores case, spaces and underscores', () => {
    const people = [{ username: 'JingkoisReal' }, { username: 'Sam_Lee' }];
    const search = (query) => filterPeople(people, query).map((p) => p.username);
    assert.deepEqual(search('jingkois re'), ['JingkoisReal']);
    assert.deepEqual(search('saml'), ['Sam_Lee']);
    assert.deepEqual(search(' '), ['JingkoisReal', 'Sam_Lee']);
    assert.deepEqual(search('kelra'), []);
});
