'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: the phone card and the station
// row draw the newest stop and how many more wait, from the list or from an
// older record's single object.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const NOW = Date.UTC(2026, 10, 6, 4, 0);
const LIST = [{ kind: 'delete', command: 'git clean -fd', at: NOW - 2000 }, { kind: 'push', command: 'git push origin main', at: NOW - 1000 }];

test('mobile.js and station.js read stopped through stoppedOf and stoppedLine', () => {
    for (const file of ['mobile.js', 'station.js']) {
        const src = fs.readFileSync(path.join(__dirname, '..', 'lib', file), 'utf8');
        assert.match(src, /registry\.stoppedOf\(/, file);
        assert.match(src, /registry\.stoppedLine\(/, file);
        assert.doesNotMatch(src, /\.stopped\.kind/, file);
    }
});

test('the newest stop, with (+N) for the rest; an older single object reads the same', () => {
    const registry = require('../lib/registry.js');
    const newest = (data) => {
        const list = registry.stoppedOf(data);
        const last = list[list.length - 1];
        return last ? { kind: last.kind, command: registry.stoppedLine(last.command, list.length) } : null;
    };
    assert.deepEqual(newest({ stopped: LIST }), { kind: 'push', command: 'git push origin main (+1)' });
    assert.deepEqual(newest({ stopped: LIST[0] }), { kind: 'delete', command: 'git clean -fd' });
    assert.equal(newest({}), null);
});
