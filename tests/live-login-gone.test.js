'use strict';
// entry-7 (docs/90-agent/todo/entry-7.md), option (b): the limits row's `login` and
// sightOf().login had no reader (lib/quota.js parses `account` alone, registry.touch
// records `account` alone). This file asserts the end state once Tasks 1-2 have both
// landed: neither carries `login`, and the row's account is what it was.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const NOW = Date.parse('2026-11-18T06:00:00.000Z');
const L = [
    { kind: 'five_hour', percentUsed: 12, resetsAt: '2026-11-18T10:00:00.000Z' },
    { kind: 'seven_day', percentUsed: 40, resetsAt: '2026-11-24T19:00:00.000Z' },
];
const entry = { task: 'T', stage: 'build', active: true };
const claude = (id) => JSON.stringify({ oauthAccount: { accountUuid: id } });
async function pane() {
    globalThis.h = globalThis.h || ((tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() }));
    return import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane.ts')).href);
}
function engine(store, env) {
    return {
        env: { get: async (k) => (k in env ? env[k] : '') },
        clock: { now: async () => NOW },
        fs: { exists: async (p) => p in store, read: async (p) => store[p], write: async (p, t) => { store[p] = t; } },
        ui: { log() {} },
    };
}
const rowOf = (store, id) => JSON.parse(store['R/.fankeel/build/limits/' + id + '.jsonl'].trim());
const named = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

test('a .claude.json sign-in other than the env account: the row has the env account and no login', async () => {
    const { recordLimits } = await pane();
    const store = { 'H/.claude.json': claude('acc-1111') };
    await recordLimits(engine(store, { HOME: 'H', CLAUDE_CODE_ACCOUNT_UUID: 'acc-9999' }), 'R', 'gone-a', entry, L, {});
    const row = rowOf(store, 'gone-a');
    assert.equal(row.account, 'acc-9999');
    assert.equal('login' in row, false);
});

test('no env account: the .claude.json sign-in is the row account, as before', async () => {
    const { recordLimits } = await pane();
    const store = { 'H/.claude.json': claude('acc-1111') };
    await recordLimits(engine(store, { HOME: 'H' }), 'R', 'gone-b', entry, L, {});
    const row = rowOf(store, 'gone-b');
    assert.equal(row.account, 'acc-1111');
    assert.equal('login' in row, false);
});

test('the login field is named nowhere in hooks/pane.ts (entry-7 done condition)', () => {
    assert.doesNotMatch(named('hooks/pane.ts'), /\blogin\b/);
});

test('sightOf hands touch pid, key, transcript and account, and nothing named login', () => {
    const live = require('../lib/live.js');
    const sight = live.sightOf('t.jsonl');
    assert.deepEqual(Object.keys(sight).sort(), ['account', 'key', 'pid', 'transcript']);
    assert.equal(typeof sight.account, 'function');
    assert.equal(sight.transcript, 't.jsonl');
});

test('the login field is named nowhere in lib/live.js (entry-7 done condition)', () => {
    assert.doesNotMatch(named('lib/live.js'), /\blogin\b/);
});
