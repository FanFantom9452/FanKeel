'use strict';
// entry-8 (docs/90-agent/todo/entry-8.md), plan 2026-11-18-station-rework-h2-data Task 1:
// a session's account is the newest pair the hook appended to `accounts`, running or
// stopped, and the quota account the page files it under is the one that uuid reads with.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const quota = require('../lib/quota.js');
const tmp = require('./tmp.js');

const SID = 'dddddddd-2222-4222-8222-222222222222';
const parse = (js) => JSON.parse(js.replace(/^window\.STATION = /, '').replace(/;\n$/, ''));

// One registry entry, its limits readings — three on the old account and one on the
// new, so `bySession` alone would file the session under the old one — and, unless
// `live` is false, a liveness file that makes it running.
function setup(entry, live) {
    const base = tmp('fankeel-account-latest-');
    const cfg = path.join(base, 'cfg');
    const r = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r);
    const now = Date.now();
    registry.writeSession(r, SID, Object.assign({ task: 't', project: 'ws', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: new Date(now - 3600e3).toISOString(), updated: new Date(now - 60e3).toISOString(), configDir: cfg }, entry));
    if (live !== false) {
        fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({
            pid: process.pid, sessionId: SID, cwd: r, startedAt: new Date(now - 3600e3).toISOString(),
            procStart: 0, version: '2.0.0', kind: 'interactive', entrypoint: 'cli', status: 'idle' }));
    }
    const resetsOld = now + 3 * 864e5;
    const resetsNew = now + 3 * 864e5 + 2 * 3600e3;
    const row = (minsAgo, account, resets) => JSON.stringify({ at: new Date(now - minsAgo * 60e3).toISOString(), task: 't', stage: 'build',
        five: 10, fiveResets: new Date(now + 3600e3).toISOString(), seven: 20, sevenResets: new Date(resets).toISOString(), account });
    const rows = [row(40, 'uuid-old', resetsOld), row(30, 'uuid-old', resetsOld), row(20, 'uuid-old', resetsOld), row(5, 'uuid-new', resetsNew)];
    fs.mkdirSync(path.join(r, '.fankeel', 'build', 'limits'), { recursive: true });
    fs.writeFileSync(path.join(r, '.fankeel', 'build', 'limits', SID + '.jsonl'), rows.join('\n') + '\n');
    const m = station.gather({ configDir: cfg, roots: [r], details: false, desktopRoots: [] });
    const page = parse(station.serialize(m, {}));
    return { s: page.sessions.find((x) => x.id === SID), oldKey: quota.resetKey(resetsOld), newKey: quota.resetKey(resetsNew) };
}

const PAIRS = [['2026-11-17T01:00:00.000Z', 'uuid-old'], ['2026-11-18T01:00:00.000Z', 'uuid-new']];

test('a running session takes the newest pair in accounts, not the first account recorded', () => {
    const { s, newKey } = setup({ account: 'uuid-old', accounts: PAIRS });
    assert.equal(s.state, 'live');
    assert.equal(s.accountId, 'uuid-new');
    assert.equal(s.account, newKey, 'the quota account the newest uuid reads with, not the one most readings carry');
});

test('a stopped session takes the newest pair too', () => {
    const { s, newKey } = setup({ active: false, account: 'uuid-old', accounts: PAIRS }, false);
    assert.equal(s.state, 'down');
    assert.equal(s.accountId, 'uuid-new');
    assert.equal(s.account, newKey);
});

test('an entry from before accounts existed keeps the account it recorded', () => {
    const { s, oldKey } = setup({ active: false, account: 'uuid-old' }, false);
    assert.equal(s.accountId, 'uuid-old');
    assert.equal(s.account, oldKey);
});

test('a uuid no reading carries falls back to the account most of the session\'s readings name', () => {
    const { s, oldKey } = setup({ accounts: [['2026-11-18T01:00:00.000Z', 'uuid-gone']] });
    assert.equal(s.accountId, 'uuid-gone');
    assert.equal(s.account, oldKey);
});

test('malformed pairs are skipped and the last good one wins', () => {
    const { s, newKey } = setup({ accounts: [PAIRS[1], ['2026-11-18T02:00:00.000Z', ''], 'uuid-x', null] });
    assert.equal(s.accountId, 'uuid-new');
    assert.equal(s.account, newKey);
});

test('a stopped session with neither field is not labelled', () => {
    const { s, oldKey } = setup({ active: false }, false);
    assert.equal(s.accountId, null);
    assert.equal(s.account, oldKey, 'the quota account still comes from its own readings');
});
