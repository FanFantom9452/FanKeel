'use strict';
// station-123, data half: every /station/v3/tasks row carries updatedAt, the newest session's
// update in ms, so the table can say 「在跑 N 分前」.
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
const uuid = (i) => 'd6000000-0000-4000-8000-' + String(i).padStart(12, '0');
const session = (i, over) => Object.assign({
    sessionId: uuid(i), task: '任務 ' + i, project: 'p', stage: 'build', route: ['plan', 'build'], state: 'live', claims: [],
    started: iso(CLOCK - i * 3600e3), updated: iso(CLOCK - i * 3600e3 + 600e3), detail: null,
}, over || {});
const model = (sessions) => ({ generatedAt: iso(CLOCK), registries: [{ root: '/ws', sessions }] });
const stub = { summaryOf: () => null, threadOf: (root, stamp) => ({ stamp, state: 'legacy', reqs: [] }) };

test('a row\'s updatedAt is its newest session\'s update, in ms', () => {
    const row = tasks.tasksOf(model([session(1), session(1, { sessionId: uuid(900), updated: iso(CLOCK - 60e3) })]), {}, { thread: stub }).rows[0];
    assert.equal(row.updatedAt, CLOCK - 60e3);
});

test('a row whose summary throws shows 0/0 and no gap, and is read again next time', () => {
    let calls = 0;
    const lib = { threadOf: stub.threadOf, summaryOf: () => { calls++; throw new Error('spawnSync git ENOENT'); } };
    const memo = new Map();
    const m = model([session(1, { state: 'down' })]);
    const row = tasks.tasksOf(m, {}, { thread: lib, memo }).rows[0];
    assert.deepEqual([row.planDone, row.planTotal, row.gaps], [0, 0, 0]);
    tasks.tasksOf(m, {}, { thread: lib, memo });
    assert.equal(calls, 2);
});

const SAME = '2026-11-28T09:00:00.000Z';
function workspace() {
    const base = tmp('fankeel-v3-updated-');
    const cfg = path.join(base, 'cfg');
    const ws = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(ws);
    registry.writeSession(ws, uuid(1), { task: 'PM 任務表', stage: 'design', route: ['survey', 'design'], active: false, claims: [],
        started: SAME, updated: '2026-11-28T09:30:00.000Z', configDir: cfg, ended: { at: '2026-11-28T09:30:00.000Z', reason: 'exit' } });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(ws)]: SAME }) + '\n');
    return { cfg, ws };
}
const get = (port, pathname) => new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: pathname, method: 'GET' }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, text }));
    });
    req.on('error', reject);
    req.end();
});
// tests/station-v3-tasks.test.js served(): chdir so serve() does not add this checkout's registry.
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

test('GET /station/v3/tasks gives every row a numeric updatedAt no earlier than its start', () => served(async (s) => {
    const res = await get(s.port, '/station/v3/tasks');
    assert.equal(res.status, 200, res.text);
    const got = JSON.parse(res.text);
    assert.equal(got.rows.length, 1);
    for (const r of got.rows) assert.ok(Number.isFinite(r.updatedAt) && r.updatedAt >= Date.parse(SAME), JSON.stringify(r));
}));
