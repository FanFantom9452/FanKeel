'use strict';
// docs/90-agent/plans/2026-11-11-plan-handover-b-station.md Task 1 (design
// docs/90-agent/plans/2026-11-11-plan-handover-design.md §1, station 攔截摘要):
// a session row carries lib/intercepts.js summary() filtered to that session,
// and gates.todayIntercepts counts today's ledger on every root the page shows.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const station = require('../lib/station.js');
const tmp = require('./tmp.js');

const A = 'aaaaaaaa-1111-4111-8111-111111111111';
const B = 'bbbbbbbb-2222-4222-8222-222222222222';
const NOW = Date.now();
const DAY = new Date(NOW).toISOString().slice(0, 10);
const parse = (js) => JSON.parse(js.replace(/^window\.STATION = /, '').replace(/;\n$/, ''));
const line = (session, rule, decision) => ({ at: new Date(NOW - 120e3).toISOString(), session, task: 'task-20261111T131810', agent: 'main',
    stage: 'build', hook: 'guard', rule, decision, digest: 'rm -rf src', mode: 'present' });
const LINES = [line(A, 'preanswer:delete', 'ask'), line(B, 'read-only-agent', 'deny'), line(A, 'preanswer:push', 'deny')];

// Two sessions under one root: A running (its liveness file names the root, so
// gather finds it) and B in project `bproj`. `ledger` is today's lines, the
// string 'unreadable' for a day file that is a directory, or null for no file.
// `o.b` overrides B's entry; `o.hideB` sets station.hide on bproj; `o.days`
// maps another UTC day to its lines.
function fixture(ledger, o) {
    o = o || {};
    const base = tmp('fankeel-icpt-');
    const cfg = path.join(base, 'cfg');
    const r = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r);
    const at = (ms) => new Date(ms).toISOString();
    registry.writeSession(r, A, { task: 'a', project: 'ws', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: at(NOW - 3600e3), updated: at(NOW - 60e3), configDir: cfg });
    registry.writeSession(r, B, Object.assign({ task: 'b', project: 'bproj', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: at(NOW - 3600e3), updated: at(NOW - 60e3), configDir: cfg }, o.b));
    fs.mkdirSync(path.join(r, 'bproj'), { recursive: true });
    if (o.hideB) {
        const w = profile.write(profile.projectFile(path.join(r, 'bproj')), 'station.hide', 'true');
        assert.equal(w.ok, true, w.reason);
    }
    fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({
        pid: process.pid, sessionId: A, cwd: r, startedAt: at(NOW - 3600e3),
        procStart: 0, version: '2.0.0', kind: 'interactive', entrypoint: 'cli', status: 'idle' }));
    const dir = path.join(r, '.fankeel', 'build', 'intercepts');
    if (Array.isArray(ledger)) {
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, DAY + '.jsonl'), ledger.map((l) => JSON.stringify(l)).join('\n') + '\n');
    } else if (ledger === 'unreadable') {
        fs.mkdirSync(path.join(dir, DAY + '.jsonl'), { recursive: true });
    }
    for (const [day, lines] of Object.entries(o.days || {})) {
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, day + '.jsonl'), lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
    }
    return { r, cfg, model: station.gather({ configDir: cfg, details: false }) };
}
const rowOf = (model, id) => model.registries[0].sessions.find((s) => s.sessionId === id);

test('three lines across two sessions: the asked session counts its two, and byRule adds up to them', () => {
    const { model } = fixture(LINES);
    const a = rowOf(model, A).intercepts;
    assert.equal(a.total, 2);
    assert.equal(a.byRule.reduce((n, r) => n + r.n, 0), 2);
    assert.ok(a.recent.length === 2 && a.recent.every((r) => r.session === A));
    assert.equal(rowOf(model, B).intercepts.total, 1);
    const S = parse(station.serialize(model, {}));
    assert.deepEqual(S.sessions.find((s) => s.id === A).intercepts, a);
});

test('no ledger file is a total of 0, no error, and nothing thrown', () => {
    const { model } = fixture(null);
    assert.deepEqual(rowOf(model, A).intercepts, { total: 0, byRule: [], recent: [] });
    const S = parse(station.serialize(model, {}));
    assert.equal(S.gates.todayIntercepts, 0);
    assert.equal(S.gates.interceptsError, undefined);
});

test('a ledger that cannot be read is total 0 with its error, kept apart from a session with none', () => {
    const { model } = fixture('unreadable');
    const a = rowOf(model, A).intercepts;
    assert.equal(a.total, 0);
    assert.equal(typeof a.error, 'string');
    assert.ok(a.error.length > 0);
    const S = parse(station.serialize(model, {}));
    assert.equal(S.gates.todayIntercepts, 0);
    assert.equal(typeof S.gates.interceptsError, 'string');
});

test('a session that ended before the ledger\'s first day reads nothing, even with its id in the file', () => {
    const old = { active: false, started: new Date(NOW - 10 * 864e5).toISOString(), updated: new Date(NOW - 9 * 864e5).toISOString() };
    const { model } = fixture(LINES, { b: old });
    assert.deepEqual(rowOf(model, B).intercepts, { total: 0, byRule: [], recent: [] });
    assert.equal(rowOf(model, A).intercepts.total, 2);
});

test('a session that ended yesterday reads only the days it lived, not today\'s lines with its id', () => {
    const yday = new Date(NOW - 864e5).toISOString().slice(0, 10);
    const ended = { active: false, started: new Date(NOW - 2 * 864e5).toISOString(), updated: new Date(NOW - 864e5).toISOString() };
    const { model } = fixture(LINES, { b: ended, days: { [yday]: [Object.assign(line(B, 'read-only-agent', 'deny'), { at: new Date(NOW - 864e5).toISOString() })] } });
    assert.equal(rowOf(model, B).intercepts.total, 1);
    assert.equal(rowOf(model, A).intercepts.total, 2);
});

test('今日攔截 counts today\'s lines on every shown root, less a hidden project\'s sessions', () => {
    assert.equal(parse(station.serialize(fixture(LINES).model, {})).gates.todayIntercepts, 3);
    assert.equal(parse(station.serialize(fixture(LINES, { hideB: true }).model, {})).gates.todayIntercepts, 2);
});

// A finished session's row is held in rowMemo while its entry file and
// transcript stand still; the session page's 重新讀取日誌 relies on the next
// poll reading the ledger again, so a row held with a failed read is rebuilt.
const ENDED = { active: false, started: new Date(NOW - 3600e3).toISOString(), updated: new Date(NOW - 60e3).toISOString() };
const gatherHeld = (f, rowMemo) => station.gather({ configDir: f.cfg, details: false, rowMemo });

test('a held inactive row whose ledger read failed reads the ledger again on the next gather', () => {
    const f = fixture('unreadable', { b: ENDED });
    const rowMemo = new Map();
    const first = rowOf(gatherHeld(f, rowMemo), B).intercepts;
    assert.equal(typeof first.error, 'string');
    const file = path.join(f.r, '.fankeel', 'build', 'intercepts', DAY + '.jsonl');
    fs.rmdirSync(file);
    fs.writeFileSync(file, LINES.map((l) => JSON.stringify(l)).join('\n') + '\n');
    const again = rowOf(gatherHeld(f, rowMemo), B).intercepts;
    assert.equal(again.total, 1);
    assert.equal(again.error, undefined);
});

test('a held inactive row with a readable ledger is reused, not rebuilt', () => {
    const f = fixture(LINES, { b: ENDED });
    const rowMemo = new Map();
    const first = rowOf(gatherHeld(f, rowMemo), B);
    assert.equal(first.intercepts.total, 1);
    const again = rowOf(gatherHeld(f, rowMemo), B);
    assert.equal(again.detailFresh, false);
    assert.equal(again.intercepts, first.intercepts);
});

// Task 4: the whole path — gather, serialize, the session page — and the design's
// product check, station half: a session's station total equals the CLI's.
const { execFileSync } = require('node:child_process');
const stationPage = require('./station-module.js').page;

test('the served session row draws 攔截: no ledger file is 沒有攔截, not 攔截日誌讀不到', () => {
    const S = parse(station.serialize(fixture(null).model, {}));
    const row = S.sessions.find((s) => s.id === A);
    const html = stationPage(['session-page.js'], S).M['session-page.js'].page(row, null, { tab: 'timeline', names: {} });
    assert.match(html, /data-block="intercepts"/);
    assert.match(html, /沒有攔截/);
    assert.doesNotMatch(html, /攔截日誌讀不到/);
});

test('the station total for a session equals sessions.js --intercepts --session <id>', () => {
    const { r, cfg, model } = fixture(LINES);
    const row = parse(station.serialize(model, {})).sessions.find((s) => s.id === A);
    const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'sessions.js'), '--intercepts', '--session', A],
        { cwd: r, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
    const m = /^total (\d+)\s*$/m.exec(out);
    assert.ok(m, out);
    assert.equal(row.intercepts.total, 2);
    assert.equal(Number(m[1]), row.intercepts.total);
});
