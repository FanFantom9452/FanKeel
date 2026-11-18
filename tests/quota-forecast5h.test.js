'use strict';
// H1 of docs/90-agent/plans/2026-11-18-station-rework-index.md: the 5h reading carried
// to 100 at the last hour's climb (design §0, 5h 剩 % 約幾點用完).
const test = require('node:test');
const assert = require('node:assert/strict');
const quota = require('../lib/quota.js');

// Local wall-clock times, 2026-10-30.
const T = (h, m) => new Date(2026, 9, 30, h, m || 0).getTime();
const f5 = (rows, now) => quota.forecast5h(rows, quota.stepsOf(rows, 'five', now));

test('the last hour\'s climb per hour carries the last reading to 100 before the reset', () => {
    const rows = [
        { at: T(10), five: 40, fiveResets: T(16) },
        { at: T(10, 30), five: 46, fiveResets: T(16) },
        { at: T(11), five: 52, fiveResets: T(16) },
    ];
    // 6 + 6 points in the hour; 48 left is 4 hours
    assert.deepEqual(f5(rows, T(11)), { last: 52, out: T(15) });
});

test('no climb is null; 100 at or after the reset is null', () => {
    const flat = [{ at: T(10), five: 52, fiveResets: T(16) }, { at: T(11), five: 52, fiveResets: T(16) }];
    assert.deepEqual(f5(flat, T(11)), { last: 52, out: null });
    const soon = [
        { at: T(10), five: 40, fiveResets: T(14) },
        { at: T(10, 30), five: 46, fiveResets: T(14) },
        { at: T(11), five: 52, fiveResets: T(14) },
    ];
    assert.deepEqual(f5(soon, T(11)), { last: 52, out: null });
});

test('a reset inside the hour: its fall is not subtracted, the climb after it counts', () => {
    const rows = [
        { at: T(10), five: 90, fiveResets: T(10, 20) },
        { at: T(10, 30), five: 5, fiveResets: T(15, 20) },
        { at: T(11), five: 20, fiveResets: T(15, 20) },
    ];
    // 0 → 5 → 20 is 20 points in the hour; 80 left is 4 hours, before 15:20
    assert.deepEqual(f5(rows, T(11)), { last: 20, out: T(15) });
});

test('a climb older than the last hour does not count', () => {
    const rows = [
        { at: T(8), five: 10, fiveResets: T(18) },
        { at: T(9, 30), five: 30, fiveResets: T(18) },
        { at: T(11), five: 40, fiveResets: T(18) },
    ];
    // the 10 → 30 rise at 9:30 is before (10:00, 11:00]; only 30 → 40 at 11:00 counts: 10 an hour, 60 left
    assert.deepEqual(f5(rows, T(11)), { last: 40, out: T(17) });
});

test('no reset known caps nothing; no 5h reading is last 0, out null', () => {
    const rows = [{ at: T(10, 30), five: 50, fiveResets: null }, { at: T(11), five: 60, fiveResets: null }];
    assert.deepEqual(f5(rows, T(11)), { last: 60, out: T(15) });
    assert.deepEqual(quota.forecast5h([], []), { last: 0, out: null });
    assert.deepEqual(quota.forecast5h([{ at: T(11), five: null, fiveResets: null }], []), { last: 0, out: null });
});
