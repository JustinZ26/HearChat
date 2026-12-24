import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    formatAgo,
    formatDuration,
    formatShort,
    formatTime,
    formatWhen,
} from '../frontend/js/shared/time.js';

test('formatTime handles midnight, noon and padding', () => {
    assert.equal(formatTime(new Date(2025, 0, 1, 0, 5)), '12:05 AM');
    assert.equal(formatTime(new Date(2025, 0, 1, 12, 0)), '12:00 PM');
    assert.equal(formatTime(new Date(2025, 0, 1, 17, 57)), '5:57 PM');
});

test('formatDuration shows minutes and seconds', () => {
    assert.equal(formatDuration(0), '00:00');
    assert.equal(formatDuration(65), '01:05');
});

test('formatShort and formatWhen add the day when it is not today', () => {
    const now = new Date(2026, 0, 1, 9, 0);
    const cases = [
        [new Date(2026, 0, 1, 8, 5), '8:05 AM', '8:05 AM'],
        [new Date(2025, 11, 31, 23, 0), 'Yesterday', 'Yesterday, 11:00 PM'],
        [new Date(2025, 11, 20, 13, 0), 'Dec 20, 2025', 'Dec 20, 2025, 1:00 PM'],
    ];
    for (const [date, short, full] of cases) {
        assert.equal(formatShort(date, now), short);
        assert.equal(formatWhen(date, now), full);
    }
    assert.equal(formatShort(new Date(2026, 0, 1), new Date(2026, 5, 1)), 'Jan 1');
});

test('formatAgo is easy to follow by ear', () => {
    const now = new Date(2025, 5, 10, 18, 0);
    const ago = (minutes) => formatAgo(new Date(now - minutes * 60_000), now);
    assert.equal(ago(0), 'just now');
    assert.equal(ago(1), '1 minute ago');
    assert.equal(ago(45), '45 minutes ago');
    assert.equal(ago(120), '2 hours ago');
    assert.equal(ago(24 * 60), 'Yesterday, 6:00 PM');
});
