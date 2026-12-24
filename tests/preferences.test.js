import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaults, readPreferences, valueText } from '../frontend/js/shared/preferences.js';

test('saved preferences are used only when they are valid', () => {
    assert.deepEqual(readPreferences(null), defaults);
    assert.deepEqual(readPreferences('{broken'), defaults);
    assert.deepEqual(readPreferences('{"speed":99,"size":"big","theme":"pink","x":1}'), defaults);
    const saved = { speed: 9, volume: 2, size: 1, spoken: false, theme: 'dark' };
    assert.deepEqual(readPreferences(JSON.stringify(saved)), saved);
});

test('values read naturally', () => {
    assert.equal(valueText.speed(defaults), '5 of 10');
    assert.equal(valueText.volume({ volume: 3 }), '75%');
    assert.equal(valueText.size({ size: 2 }), 'Largest');
});
