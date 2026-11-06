'use strict';
// The phone's data carries each row's account (docs/90-agent/plans/2026-11-06-station-accounts.md
// Task 4): accountId on every row kind, the names station.accounts gives by uuid as `accounts`,
// another computer's names folded in, rc-seen keeping it, and an unregistered session from a
// second config dir read from that dir's own transcript.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const mobile = require('../lib/mobile.js');
const rcseen = require('../lib/rcseen.js');
const profile = require('../lib/profile.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const NOW = Date.UTC(2026, 10, 6, 12, 0);
const A = 'aaaaaaaa-0000-4000-8000-00000000000a';
const B = 'bbbbbbbb-0000-4000-8000-00000000000b';
const row = (o) => Object.assign({ sessionId: 's', task: 't', project: '', stage: 'build', route: ['build'], state: 'live', updated: NOW - 60e3,
    ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null, bridge: false, account: A }, o);
const model = (sessions, more) => Object.assign({ registries: [{ root: '/ws/app', profiles: {}, sessions }], unregistered: [],
    machineProfile: { values: { 'station.accounts': '4 12:00=花費名;aaaaaaaa=工作' }, sources: {}, unreadable: [] } }, more);

test('every row kind carries its account as accountId, null when none was read', () => {
    const m = mobile.mobileModel(model([row({ sessionId: 'a', bridge: true }), row({ sessionId: 'b', account: null })], {
        unregistered: [{ sessionId: 'u', cwd: '/w', entrypoint: 'cli', name: 'u', status: 'idle', bridge: true, startedAt: NOW - 6e4, account: B }],
    }), NOW, 'office', new Set(), null, null, [], { rcEnded: [{ id: 'e', kind: 'unreg', task: '', name: 'gone', cwd: '/w', entrypoint: 'cli', last: NOW - 7200e3, accountId: B }] });
    assert.deepEqual(m.tasks.map((x) => [x.id, x.accountId]).sort(), [['a', A], ['b', null]]);
    assert.deepEqual(m.unregistered.map((x) => [x.id, x.accountId]), [['u', B]]);
    assert.deepEqual(m.rc.live.map((x) => [x.id, x.accountId]), [['a', A], ['u', B]]);
    assert.deepEqual(m.rc.ended.map((x) => [x.id, x.accountId]), [['e', B]]);
});

test('accounts: the uuid names station.accounts gives, the 7d-reset ones left to the 花費 page', () => {
    assert.deepEqual(mobile.mobileModel(model([row({})]), NOW, 'office').accounts, { aaaaaaaa: '工作' });
    assert.deepEqual(mobile.mobileModel({ registries: [] }, NOW, 'h').accounts, {});
});

test('another computer\'s account names fill in what this one does not name', () => {
    const peer = { name: 'lab', url: 'https://lab/m', state: 'on', seen: NOW, paired: NOW, refused: false,
        body: { tasks: [], stopped: [], done: [], gates: [], unregistered: [], rc: { live: [], ended: [] }, accounts: { aaaaaaaa: '別名', bbbbbbbb: '研究室' } } };
    const m = mobile.mobileModel(model([row({})]), NOW, 'office', new Set(), null, null, [], { peers: [peer] });
    assert.deepEqual(m.accounts, { aaaaaaaa: '工作', bbbbbbbb: '研究室' });
});

test('rc-seen keeps a session\'s account, so an ended one still shows it', () => {
    const cfg = tmp('fankeel-rcseen-acct-');
    rcseen.note(cfg, [{ id: 'x', kind: 'unreg', name: 'X', cwd: '/x', entrypoint: 'cli', task: '', accountId: B }], NOW);
    assert.equal(rcseen.find(cfg, 'x').accountId, B);
    assert.deepEqual(rcseen.note(cfg, [], NOW + 1000).map((r) => [r.id, r.accountId]), [['x', B]]);
});

test('rc-seen keeps a known account when a later sighting could not read one', () => {
    const cfg = tmp('fankeel-rcseen-acct-');
    const x = { id: 'x', kind: 'unreg', name: 'X', cwd: '/x', entrypoint: 'cli', task: '' };
    rcseen.note(cfg, [Object.assign({ accountId: B }, x)], NOW);
    rcseen.note(cfg, [Object.assign({ accountId: null }, x)], NOW + 60e3);
    assert.equal(rcseen.find(cfg, 'x').accountId, B);
    assert.equal(rcseen.find(cfg, 'x').last, NOW + 60e3);
});

test('unregModel carries the account', () => {
    const u = { id: 'u', cwd: '/w', entrypoint: 'cli', name: 'u', status: 'busy', bridge: false, started: NOW, accountId: B };
    assert.equal(mobile.unregModel(u, [], NOW, 'office', true).accountId, B);
});

const line = (o) => JSON.stringify(o) + '\n';
const request = (port, p) => new Promise((resolve, reject) => {
    http.get({ hostname: '127.0.0.1', port, path: p }, (res) => {
        let t = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { t += c; });
        res.on('end', () => resolve({ status: res.statusCode, text: t }));
    }).on('error', reject);
});
const was = process.cwd();
test.after(() => process.chdir(was));

test('unreg.json reads a second config dir\'s session from that dir\'s transcript; mobile.json names its account', async () => {
    const base = tmp('fankeel-station-acct-route-');
    const cfg = path.join(base, 'cfg');
    const other = path.join(base, 'cfg-b');
    const side = path.join(base, 'side');
    const U = 'dddddddd-0000-4000-8000-00000000000d';
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(other, 'sessions'), { recursive: true });
    fs.mkdirSync(side);
    fs.writeFileSync(path.join(other, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: B } }));
    fs.writeFileSync(path.join(other, 'sessions', 'u.json'), JSON.stringify({ pid: process.pid, sessionId: U, cwd: side, entrypoint: 'cli', name: 'b job', status: 'busy', startedAt: Date.now() }));
    const proj = path.join(other, 'projects', 'side');
    fs.mkdirSync(proj, { recursive: true });
    fs.writeFileSync(path.join(proj, U + '.jsonl'), line({ type: 'user', timestamp: '2026-11-06T11:00:00.000Z', message: { role: 'user', content: 'on account b' } }));
    assert.equal(profile.write(profile.machineFile(cfg), 'station.configDirs', other).ok, true);
    assert.equal(profile.write(profile.machineFile(cfg), 'station.accounts', 'bbbbbbbb=研究室').ok, true);
    process.chdir(base);
    const s = await serve({ configDir: cfg, port: 0, idleMs: 60e3, open: false,
        tailscaleRun: () => ({ status: 1, stdout: '', stderr: 'no tailscale in a test' }), probeGet: async () => ({ status: 404 }) });
    try {
        const port = Number(new URL(s.url).port);
        const r = await request(port, '/station/unreg.json?id=' + U);
        assert.equal(r.status, 200, r.text);
        assert.deepEqual(JSON.parse(r.text).chat.map((x) => [x.role, x.text]), [['desktop', 'on account b']]);
        const m = JSON.parse((await request(port, '/station/mobile.json')).text);
        assert.equal(m.unregistered.find((x) => x.id === U).accountId, B);
        assert.equal(m.accounts.bbbbbbbb, '研究室');
    } finally {
        s.close();
    }
});
