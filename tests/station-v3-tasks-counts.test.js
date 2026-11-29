'use strict';
// station-ui-33, data half: /station/v3/tasks answers `counts`, keyed by the tab ids
// station-ui/src/v3/pm/Shell.tsx uses — projects, reqs, commits, evidence — each equal to what that
// tab actually holds: the distinct projects, and the /threads rows of each kind walked to the end.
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
const uuid = (i) => 'd7000000-0000-4000-8000-' + String(i).padStart(12, '0');
const ROUTE = ['plan', 'build'];
const session = (i, over) => Object.assign({
    sessionId: uuid(i), task: '任務 ' + i, project: 'proj-' + (i % 2), stage: 'build', route: ROUTE, state: 'down', claims: [],
    started: iso(CLOCK - i * 3600e3), updated: iso(CLOCK - i * 3600e3 + 600e3), detail: null,
}, over || {});
const model = (sessions) => ({ generatedAt: iso(CLOCK), registries: [{ root: '/ws', sessions }] });
// Per task: R1 with two commits and one evidence row, R2 with one commit and none.
const twoReqs = () => [
    { id: 'R1', text: '一', components: [], tasks: [], gaps: [], more: { commits: 0, evidence: 0 },
        commits: [{ sha: 'a1', subject: 's', why: 'w', files: [] }, { sha: 'a2', subject: 's', why: 'w', files: [] }], evidence: [{ claim: 'c', proof: 'p' }] },
    { id: 'R2', text: '二', components: [], tasks: [], gaps: ['evidence'], more: { commits: 0, evidence: 0 },
        commits: [{ sha: 'b1', subject: 's', why: 'w', files: [] }], evidence: [] },
];
const reading = () => {
    const asked = [];
    return { asked, summaryOf: () => null, threadOf: (root, stamp) => { asked.push(stamp); return { stamp, state: 'ok', reqs: twoReqs() }; } };
};
const walk = (m, kind, lib) => {
    let n = 0;
    let next;
    do {
        const page = tasks.threadsOf(m, { kind, cursor: next }, { thread: lib });
        n += page.rows.length;
        next = page.next;
    } while (next);
    return n;
};

test('counts has the four tab ids and each equals what its tab holds', () => {
    const m = model([1, 2, 3].map((i) => session(i)));
    const got = tasks.tasksOf(m, {}, { thread: reading() });
    assert.deepEqual(Object.keys(got.counts).sort(), ['commits', 'evidence', 'projects', 'reqs']);
    assert.deepEqual(got.counts, { projects: 2, reqs: 6, commits: 9, evidence: 3 });
    assert.equal(got.counts.projects, new Set(got.rows.map((r) => r.project)).size);
    for (const [tab, kind] of [['reqs', 'req'], ['commits', 'commit'], ['evidence', 'evidence']]) {
        assert.equal(got.counts[tab], walk(m, kind, reading()), tab);
    }
});

test('counts cover every task, not only the page', () => {
    const m = model([1, 2, 3].map((i) => session(i)));
    const got = tasks.tasksOf(m, { limit: 1 }, { thread: reading() });
    assert.equal(got.rows.length, 1);
    assert.deepEqual(got.counts, { projects: 2, reqs: 6, commits: 9, evidence: 3 });
});

test('a finished task\'s counts are held in the memo, a live one is read every time', () => {
    const lib = reading();
    const memo = new Map();
    const m = model([session(1, { state: 'live' }), session(2), session(3)]);
    tasks.tasksOf(m, {}, { thread: lib, memo });
    tasks.tasksOf(m, {}, { thread: lib, memo });
    assert.equal(lib.asked.length, 4, lib.asked.join(', '));
});

test('a thread that throws counts nothing this time and is read again next time', () => {
    let calls = 0;
    const lib = { summaryOf: () => null, threadOf: () => { calls++; throw new Error('spawnSync git ENOENT'); } };
    const memo = new Map();
    const m = model([session(1)]);
    assert.deepEqual(tasks.tasksOf(m, {}, { thread: lib, memo }).counts, { projects: 1, reqs: 0, commits: 0, evidence: 0 });
    tasks.tasksOf(m, {}, { thread: lib, memo });
    assert.equal(calls, 2);
});

const SAME = '2026-11-28T09:00:00.000Z';
function workspace() {
    const base = tmp('fankeel-v3-counts-');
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

test('GET /station/v3/tasks answers counts: one project, and no R, commit or evidence for a task with no build folder', () => served(async (s) => {
    const res = await get(s.port, '/station/v3/tasks');
    assert.equal(res.status, 200, res.text);
    assert.deepEqual(JSON.parse(res.text).counts, { projects: 1, reqs: 0, commits: 0, evidence: 0 });
}));
