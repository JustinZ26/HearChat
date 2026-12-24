import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatDuration, formatTime } from '../frontend/js/shared/time.js';

test('formatTime handles midnight, noon and padding', () => {
    assert.equal(formatTime(new Date(2025, 0, 1, 0, 5)), '12:05 AM');
    assert.equal(formatTime(new Date(2025, 0, 1, 12, 0)), '12:00 PM');
    assert.equal(formatTime(new Date(2025, 0, 1, 17, 57)), '5:57 PM');
});

test('formatDuration shows minutes and seconds', () => {
    assert.equal(formatDuration(0), '00:00');
    assert.equal(formatDuration(65), '01:05');
});
