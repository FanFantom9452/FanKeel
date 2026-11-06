'use strict';
// The station reads every account (docs/90-agent/plans/2026-11-06-station-accounts.md
// Task 3, the design's proof of done): two config dirs signed in as A and B,
// the second named by the machine profile's station.configDirs, and a Desktop
// list filing one running tab under account C. Every running session is
// listed, each on its own account.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const station = require('../lib/station.js');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

const ACC_A = 'aaaaaaaa-0000-4000-8000-00000000000a';
const ACC_B = 'bbbbbbbb-0000-4000-8000-00000000000b';
const ACC_C = 'cccccccc-0000-4000-8000-00000000000c';
const ORG = '0e0e0e0e-0000-4000-8000-0000000000ee';
const SA = '11111111-0000-4000-8000-0000000000a1';
const SB = '22222222-0000-4000-8000-0000000000b1';
const SC = '33333333-0000-4000-8000-0000000000c1';
const REG = '44444444-0000-4000-8000-0000000000b2';
const S = (model) => JSON.parse(station.serialize(model, {}).replace(/^window\.STATION = /, '').replace(/;\n$/, ''));

// A config dir signed in as `account`, one liveness file per session, every
// file naming the test process's own pid — the one pid sure to be running.
function configDir(base, name, account, sessions) {
    const dir = path.join(base, name);
    fs.mkdirSync(path.join(dir, 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: account, emailAddress: name + '@example.com' } }));
    sessions.forEach((s, i) => fs.writeFileSync(path.join(dir, 'sessions', (i + 1) + '.json'),
        JSON.stringify(Object.assign({ pid: process.pid, startedAt: Date.now() - i * 1000, status: 'idle' }, s))));
    return dir;
}

function machine() {
    const base = tmp('fankeel-station-accounts-');
    const work = path.join(base, 'work');
    fs.mkdirSync(work);
    const a = configDir(base, 'cfg-a', ACC_A, [
        { sessionId: SA, cwd: work, entrypoint: 'cli', name: 'cli on A' },
        { sessionId: SC, cwd: work, entrypoint: 'claude-desktop', name: '', hostSessionId: 'local_x' },
    ]);
    const b = configDir(base, 'cfg-b', ACC_B, [{ sessionId: SB, cwd: work, entrypoint: 'cli', name: 'cli on B' }]);
    const desk = path.join(base, 'desktop');
    fs.mkdirSync(path.join(desk, ACC_C, ORG), { recursive: true });
    fs.writeFileSync(path.join(desk, ACC_C, ORG, 'local_x.json'), JSON.stringify({ sessionId: 'local_x', cliSessionId: SC, cwd: work,
        title: 'Desktop tab on C', model: 'claude-opus-5-5', lastActivityAt: Date.now(), isArchived: false, bridgeSessionIds: [] }));
    assert.equal(profile.write(profile.machineFile(a), 'station.configDirs', b).ok, true);
    return { base, a, b, desk, work };
}

test('every running session is listed, each on its account: A and B by config dir, C by Desktop', () => {
    const m = machine();
    const model = station.gather({ configDir: m.a, details: false, desktopRoots: [m.desk] });
    assert.deepEqual(Object.fromEntries(model.unregistered.map((u) => [u.sessionId, u.account])), { [SA]: ACC_A, [SB]: ACC_B, [SC]: ACC_C });
    assert.deepEqual(model.configDirs, [m.a, m.b]);
    assert.equal(model.unregistered.find((u) => u.sessionId === SB).configDir, m.b);
    assert.equal(model.unregistered.find((u) => u.sessionId === SC).name, 'Desktop tab on C', 'a nameless Desktop tab takes Desktop\'s title');
});

test('serialize carries each account as accountId, on unregistered rows and registered ones', () => {
    const m = machine();
    const root = path.join(m.base, 'ws');
    registry.ensureLayout(root);
    const now = new Date().toISOString();
    registry.writeSession(root, REG, { task: 't', stage: 'build', route: ['build'], active: true, started: now, updated: now, configDir: m.b });
    fs.writeFileSync(path.join(m.b, 'sessions', 'reg.json'), JSON.stringify({ pid: process.pid, sessionId: REG, cwd: root, startedAt: Date.now(), entrypoint: 'cli' }));
    const model = station.gather({ configDir: m.a, roots: [root], details: false, desktopRoots: [m.desk] });
    const row = model.registries.find((r) => r.root === root).sessions.find((s) => s.sessionId === REG);
    assert.equal(row.state, 'live');
    assert.equal(row.account, ACC_B);
    const data = S(model);
    assert.equal(data.sessions.find((s) => s.id === REG).accountId, ACC_B);
    assert.deepEqual(Object.fromEntries(data.unregistered.map((u) => [u.id, u.accountId])), { [SA]: ACC_A, [SB]: ACC_B, [SC]: ACC_C });
});

test('configDirs: the station own first, each dir once, and only its own with nothing set', () => {
    const m = machine();
    const once = station.gather({ configDir: m.a, details: false, desktopRoots: [], configDirs: [m.b, m.a, m.b + path.sep] });
    assert.deepEqual(once.configDirs, [m.a, m.b]);
    assert.equal(once.unregistered.filter((u) => u.sessionId === SB).length, 1);
    const alone = station.gather({ configDir: m.b, details: false, desktopRoots: [] });
    assert.deepEqual(alone.configDirs, [m.b]);
    assert.deepEqual(alone.unregistered.map((u) => [u.sessionId, u.account]), [[SB, ACC_B]]);
});

test('a Desktop tab Desktop does not list is on its config dir account; an unreadable .claude.json is null', () => {
    const m = machine();
    fs.writeFileSync(path.join(m.b, '.claude.json'), '{broken');
    const model = station.gather({ configDir: m.a, details: false, desktopRoots: [] });
    assert.equal(model.unregistered.find((u) => u.sessionId === SC).account, ACC_A);
    assert.equal(model.unregistered.find((u) => u.sessionId === SB).account, null);
});

test('a registered running session Desktop files under another account is on the Desktop account', () => {
    const m = machine();
    const root = path.join(m.base, 'ws');
    registry.ensureLayout(root);
    const now = new Date().toISOString();
    registry.writeSession(root, REG, { task: 't', stage: 'build', route: ['build'], active: true, started: now, updated: now, configDir: m.b });
    fs.writeFileSync(path.join(m.b, 'sessions', 'reg.json'), JSON.stringify({ pid: process.pid, sessionId: REG, cwd: root, startedAt: Date.now(),
        entrypoint: 'claude-desktop', hostSessionId: 'local_r' }));
    fs.writeFileSync(path.join(m.desk, ACC_C, ORG, 'local_r.json'), JSON.stringify({ sessionId: 'local_r', cliSessionId: REG, cwd: root,
        title: 'registered tab on C', model: 'claude-opus-5-5', lastActivityAt: Date.now(), isArchived: false, bridgeSessionIds: [] }));
    const model = station.gather({ configDir: m.a, roots: [root], details: false, desktopRoots: [m.desk] });
    const row = model.registries.find((r) => r.root === root).sessions.find((s) => s.sessionId === REG);
    assert.equal(row.state, 'live');
    assert.equal(row.account, ACC_C);
    assert.equal(S(model).sessions.find((s) => s.id === REG).accountId, ACC_C);
});

// A registry entry in config dir B, written the way a session's hook leaves it.
function entry(m, extra) {
    const root = path.join(m.base, 'ws');
    registry.ensureLayout(root);
    const now = new Date().toISOString();
    registry.writeSession(root, REG, Object.assign({ task: 't', stage: 'build', route: ['build'], active: true, started: now, updated: now, configDir: m.b }, extra));
    const row = () => station.gather({ configDir: m.a, roots: [root], details: false, desktopRoots: [m.desk] })
        .registries.find((r) => r.root === root).sessions.find((s) => s.sessionId === REG);
    return { root, row };
}

test('a stopped row keeps the account its registry entry recorded, not the one its config dir is signed in to now', () => {
    const m = machine();
    const { row } = entry(m, { account: ACC_A });
    assert.equal(row().account, ACC_A);
});

test('a stopped row with no recorded account carries none', () => {
    const m = machine();
    const { row, root } = entry(m, {});
    const r = row();
    assert.equal(r.account, null);
    const model = station.gather({ configDir: m.a, roots: [root], details: false, desktopRoots: [m.desk] });
    assert.equal(S(model).sessions.find((s) => s.id === REG).accountId, null);
});

test('a running row with no recorded account is still put on its config dir account', () => {
    const m = machine();
    const { row } = entry(m, {});
    fs.writeFileSync(path.join(m.b, 'sessions', 'reg.json'), JSON.stringify({ pid: process.pid, sessionId: REG, cwd: m.work, startedAt: Date.now(), entrypoint: 'cli' }));
    assert.equal(row().account, ACC_B);
});

test('a session with only <pid>.<hash>.key and a registered live pid is live, not stale', () => {
    const m = machine();
    const { row } = entry(m, { pid: process.pid });
    assert.equal(row().state, 'stale');
    fs.writeFileSync(path.join(m.b, 'sessions', process.pid + '.abc.key'), '');
    assert.equal(row().state, 'live');
});

test('a recorded <pid>.<hash>.key that is gone while another key holds the pid reads stale, not running', () => {
    const m = machine();
    const { row } = entry(m, { pid: process.pid, key: process.pid + '.old.key' });
    fs.writeFileSync(path.join(m.b, 'sessions', process.pid + '.new.key'), '');
    assert.equal(row().state, 'stale');
    fs.writeFileSync(path.join(m.b, 'sessions', process.pid + '.old.key'), '');
    assert.equal(row().state, 'live');
});

test('accountOfHost finds the account folder filing a host id, and null for an unknown or malformed id', () => {
    const m = machine();
    const desktop = require('../lib/desktop.js');
    assert.equal(desktop.accountOfHost('local_x', [m.desk]), ACC_C);
    assert.equal(desktop.accountOfHost('local_nope', [m.desk]), null);
    assert.equal(desktop.accountOfHost('../local_x', [m.desk]), null);
});
