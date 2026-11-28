'use strict';
// PM station §4 (docs/90-agent/plans/2026-11-28-pm-station-design.md R19–R21): lib/station-v3-tasks.js
// answers /station/v3/tasks, /station/v3/s/<id>/thread and /station/v3/threads. The lib tests run over a
// synthetic shared model and a stub lib/thread.js; the route tests start serve() over a temp registry.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const { serve } = require('../scripts/station.js');
const tasks = require('../lib/station-v3-tasks.js');
const tmp = require('./tmp.js');

const CLOCK = Date.parse('2026-11-28T12:00:00.000Z');
const iso = (ms) => new Date(ms).toISOString();
const uuid = (i) => 'd4000000-0000-4000-8000-' + String(i).padStart(12, '0');
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const TOKENS = { input: 1000, output: 200, cacheRead: 5000, cacheWrite5m: 0, cacheWrite1h: 0 };

// One gathered session as lib/station.js gather leaves it: task `i` started i hours before CLOCK.
function session(i, over) {
    const at = CLOCK - i * 3600e3;
    return Object.assign({
        sessionId: uuid(i), task: 'PM station 任務 ' + i + ' — 從 PM 視角重設 station：一條需求線 R1 → 元件 → 任務 → 程式碼 → 證據',
        project: 'proj-' + (i % 7), stage: 'land', route: ROUTE, state: 'down', claims: [],
        started: iso(at), updated: iso(at + 600e3),
        detail: { usd: 1, days: [{ day: '2026-11-28', tokens: TOKENS }] },
    }, over || {});
}
const model = (sessions) => ({ generatedAt: iso(CLOCK), registries: [{ root: '/ws', sessions }] });
// lib/thread.js stand-in: every task 3 of 7 done with 2 gaps, and no thread.
const stub = (summary) => ({
    summaryOf: () => (summary === undefined ? { planDone: 3, planTotal: 7, gaps: 2 } : summary),
    threadOf: (root, stamp) => ({ stamp, state: 'ok', reqs: [] }),
});

test('tasksOf groups the sessions of one task into one row, newest session first, tokens summed', () => {
    const one = session(1);
    const two = session(1, { sessionId: uuid(900), updated: iso(CLOCK - 60e3) });
    const got = tasks.tasksOf(model([one, two]), {}, { thread: stub() });
    assert.equal(got.rows.length, 1);
    const row = got.rows[0];
    assert.equal(row.stamp, '20261128T110000');
    assert.deepEqual(row.sessions, [uuid(900), uuid(1)]);
    assert.equal(row.tokens, 2 * 6200);
    assert.deepEqual([row.planDone, row.planTotal, row.gaps], [3, 7, 2]);
    assert.deepEqual([row.title, row.project, row.root, row.stage], [one.task, 'proj-1', '/ws', 'land']);
    assert.deepEqual(row.route, ROUTE);
    assert.equal(got.next, null);
});

test('tasksOf reads a task as gate, running, stopped or done', () => {
    const got = tasks.tasksOf(model([
        session(1, { state: 'live', gateAt: CLOCK - 60e3, stage: 'design' }),
        session(2, { state: 'live', stage: 'build' }),
        session(3, { state: 'stale', stage: 'build' }),
        session(4, { stage: 'verify' }),
        session(5),
    ]), {}, { thread: stub() });
    assert.deepEqual(got.rows.map((r) => r.state), ['gate', 'running', 'stopped', 'stopped', 'done']);
});

test('tasksOf lists the session holding the open gate first in sessions, else newest first', () => {
    const gate = session(1, { state: 'live', gateAt: CLOCK - 60e3 });
    const newer = session(1, { sessionId: uuid(900), updated: iso(CLOCK - 60e3) });
    const held = tasks.tasksOf(model([newer, gate]), {}, { thread: stub() }).rows[0];
    assert.deepEqual(held.sessions, [uuid(1), uuid(900)]);
    assert.equal(held.state, 'gate');
    const open = tasks.tasksOf(model([session(1), newer]), {}, { thread: stub() }).rows[0];
    assert.deepEqual(open.sessions, [uuid(900), uuid(1)]);
});

test('tasksOf leaves out a session with no task name and gives zeros when summaryOf has no answer', () => {
    const got = tasks.tasksOf(model([session(1), session(2, { task: '', stage: 'ask' }), session(3, { detail: null })]), {}, { thread: stub(null) });
    assert.deepEqual(got.rows.map((r) => r.sessions[0]), [uuid(1), uuid(3)]);
    assert.deepEqual([got.rows[0].planDone, got.rows[0].planTotal, got.rows[0].gaps], [0, 0, 0]);
    assert.equal(got.rows[1].tokens, 0);
});

test('R19: the first page over 1,600 tasks is 100 rows under 200 KB, and the cursors walk every task once', () => {
    const all = [];
    for (let i = 1; i <= 1600; i++) all.push(session(i));
    const m = model(all);
    const first = tasks.tasksOf(m, {}, { thread: stub() });
    assert.equal(first.rows.length, tasks.LIMIT);
    assert.ok(Buffer.byteLength(JSON.stringify(first)) < 200 * 1024, 'first page is ' + Buffer.byteLength(JSON.stringify(first)) + ' B');
    const seen = new Set(first.rows.map((r) => r.stamp));
    let next = first.next;
    while (next) {
        const page = tasks.tasksOf(m, { cursor: next, limit: 100 }, { thread: stub() });
        for (const r of page.rows) seen.add(r.stamp);
        next = page.next;
    }
    assert.equal(seen.size, 1600);
});

// Two sessions of one task in a temp registry, both ended, the newer at the route's last stage.
const SAME = '2026-11-28T09:00:00.000Z';
const A = 'aa110000-0000-4000-8000-000000000001';
const B = 'aa110000-0000-4000-8000-000000000002';
function workspace() {
    const base = tmp('fankeel-v3-tasks-');
    const cfg = path.join(base, 'cfg');
    const ws = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(ws);
    const entry = (stage, updated) => ({ task: 'PM 任務表', stage, route: ['survey', 'design', 'plan'], active: false, claims: [],
        started: SAME, updated, configDir: cfg, ended: { at: updated, reason: 'exit' } });
    registry.writeSession(ws, A, entry('design', '2026-11-28T09:30:00.000Z'));
    registry.writeSession(ws, B, entry('plan', '2026-11-28T10:00:00.000Z'));
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(ws)]: SAME }) + '\n');
    return { cfg, ws };
}

const get = (port, pathname, headers) => new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: pathname, method: 'GET', headers: headers || {} }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end();
});

// tests/station-v3-routes.test.js served(): chdir so serve() does not add this checkout's registry.
async function served(f) {
    const fx = workspace();
    const back = process.cwd();
    let s;
    process.chdir(path.dirname(fx.cfg));
    try {
        s = await serve({ configDir: fx.cfg, port: 0, idleMs: 60e3, memoMs: 60e3, open: false, clock: () => CLOCK });
    } finally {
        process.chdir(back);
    }
    try {
        await f(Object.assign({ port: Number(new URL(s.url).port) }, fx));
    } finally {
        s.close();
    }
}

test('GET /station/v3/tasks groups one task\'s two sessions, carries an ETag, and refuses a limit outside 1..100', () => served(async (s) => {
    const first = await get(s.port, '/station/v3/tasks');
    assert.equal(first.status, 200, first.text);
    const got = JSON.parse(first.text);
    assert.equal(got.rows.length, 1);
    assert.equal(got.rows[0].stamp, '20261128T090000');
    assert.deepEqual(got.rows[0].sessions, [B, A]);
    assert.equal(got.rows[0].state, 'done');
    assert.equal(got.next, null);
    const again = await get(s.port, '/station/v3/tasks', { 'if-none-match': first.headers.etag });
    assert.equal(again.status, 304);
    assert.equal(again.text, '');
    for (const bad of ['0', '101', '2.5', 'x']) {
        const no = await get(s.port, '/station/v3/tasks?limit=' + bad);
        assert.equal(no.status, 400, bad);
        assert.deepEqual(JSON.parse(no.text), { error: 'limit is a whole number from 1 to 100' });
    }
}));
