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

const handoff = require('../lib/handoff.js');
const SID = 'bb220000-0000-4000-8000-000000000001';
const FENCE = '`'.repeat(3);
// tests/station-v3-card.test.js GATE: the block a design stage agent files.
const GATE = {
    plain: { done: '畫了五份 mockup。', result: '先做 /v3。', decide: '收下 spec。', risk: '沒有。' },
    questions: [{ header: 'Design→Plan', question: 'Design -> Plan | fankeel : 照 spec 進 plan？', multiSelect: false,
        options: [{ label: 'Go to Plan (Recommended)', description: '收下 spec。' }, { label: 'Stay in Design', description: '再改。' }] }],
    next: '看完 spec 再決定',
};
function entry(extra) {
    const root = tmp('fankeel-v3-thread-');
    registry.ensureLayout(root);
    const data = Object.assign({ active: true, task: 'PM 需求線', stage: 'design', route: ['survey', 'design', 'plan'],
        started: '2026-11-28T09:00:00.000Z', claims: [], configDir: path.join(root, 'cfg') }, extra);
    registry.writeSession(root, SID, data);
    return { root, data };
}
const write = (file, text) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
};
const threadStub = (reqs) => {
    const asked = [];
    return { asked, summaryOf: () => null, threadOf: (root, stamp) => { asked.push(stamp); return { stamp, state: 'ok', reqs: reqs() }; } };
};

// 20 R at threadOf's caps: 20 commits, each three path:line, and 20 evidence rows apiece.
function heavy() {
    const reqs = [];
    for (let i = 1; i <= 20; i++) {
        const commits = [];
        const evidence = [];
        for (let j = 0; j < 20; j++) {
            commits.push({ sha: (i * 100 + j).toString(16).padStart(40, 'a'), subject: 'feat: R' + i + ' 推播失敗要重試三次，第 ' + j + ' 個 commit',
                why: '任務 ' + j + ' 的目的：讓需求線從 spec 一路接到證據', files: ['lib/thread.js:' + (j + 1), 'lib/station-v3-tasks.js:' + (j + 10), 'tests/thread.test.js:' + (j + 20)] });
            evidence.push({ claim: 'R' + i + ' 的第 ' + j + ' 個主張：重試三次之後停下', proof: 'tests/thread.test.js:' + (j + 1) + ' 通過，node --test 輸出 ok' });
        }
        reqs.push({ id: 'R' + i, text: '第 ' + i + ' 個需求：推播失敗要重試三次，第三次之後寫進錯誤紀錄', components: ['lib/', 'tests/'],
            tasks: [{ n: 1, name: '建 thread', why: '讀 spec 與 plan' }], commits, evidence, gaps: [], more: { commits: 0, evidence: 0 } });
    }
    return reqs;
}

test('threadPayloadOf passes the bare stamp to threadOf and adds each route stage\'s report path, plain lines and the waiting gate', () => {
    const f = entry({ gateAt: Date.now() - 60e3 });
    write(handoff.handoffPath(f.root, f.data, 'survey', 1), 'what is already here\n');
    write(handoff.handoffPath(f.root, f.data, 'design', 1), 'Approach.\n\n' + FENCE + 'json gate\n' + JSON.stringify(GATE, null, 2) + '\n' + FENCE + '\n');
    const lib = threadStub(() => []);
    const got = tasks.threadPayloadOf(f.root, SID, { thread: lib });
    assert.deepEqual(lib.asked, ['20261128T090000']);
    assert.equal(got.state, 'ok');
    assert.deepEqual(got.stages.map((s) => s.stage), ['survey', 'design', 'plan']);
    assert.equal(got.stages[0].path, '.fankeel/build/task-20261128T090000/survey.md');
    assert.equal(got.stages[1].path, '.fankeel/build/task-20261128T090000/design.md');
    assert.equal(got.stages[2].path, null);
    assert.equal(got.stages[0].plain, null);
    assert.deepEqual(got.stages[1].plain, GATE.plain);
    assert.equal(got.stages[2].plain, null);
    assert.deepEqual(got.gate, { question: 'Design -> Plan | fankeel : 照 spec 進 plan？', options: ['Go to Plan (Recommended)', 'Stay in Design'] });
});

test('threadPayloadOf has no gate once gateAt is gone, and null for an id with no entry', () => {
    const f = entry();
    assert.equal(tasks.threadPayloadOf(f.root, SID, { thread: threadStub(() => []) }).gate, null);
    assert.equal(tasks.threadPayloadOf(f.root, 'ffffffff-0000-4000-8000-000000000000', { thread: threadStub(() => []) }), null);
});

test('R13: threadPayloadOf adds this task\'s tokens per stage and the median over the same project\'s done tasks', () => {
    const f = entry();
    const ROUTE3 = ['survey', 'design', 'plan'];
    const day = (stage, input) => ({ day: '2026-11-28', stage, tokens: { input, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } });
    const back = (h) => iso(Date.parse('2026-11-28T09:00:00.000Z') - h * 3600e3);
    const one = (sessionId, h, state, stage, days, project) => ({ sessionId, task: 'PM 需求線', project: project || 'proj-x', stage, route: ROUTE3,
        state, claims: [], started: back(h), updated: back(h), detail: { usd: 1, days } });
    const m = model([
        one(SID, 0, 'live', 'design', [day('survey', 100), day('design', 40), day('design', 20), day(null, 999)]),
        one(uuid(801), 10, 'down', 'plan', [day('survey', 200), day('design', 100), day('plan', 50)]),
        one(uuid(802), 20, 'down', 'plan', [day('survey', 400), day('design', 300)]),
        one(uuid(803), 30, 'down', 'plan', [day('survey', 9000)], 'proj-y'),
        one(uuid(804), 40, 'stale', 'design', [day('survey', 7000)]),
    ]);
    const got = tasks.threadPayloadOf(f.root, SID, { thread: threadStub(() => []), model: m });
    assert.deepEqual(got.spend.stages, [{ stage: 'survey', tokens: 100 }, { stage: 'design', tokens: 60 }, { stage: 'plan', tokens: 0 }]);
    assert.deepEqual(got.spend.median, { survey: 300, design: 200, plan: 25 });
    const alone = model([one(SID, 0, 'live', 'design', [day('survey', 100)])]);
    assert.equal(tasks.threadPayloadOf(f.root, SID, { thread: threadStub(() => []), model: alone }).spend.median, null);
    assert.deepEqual(tasks.threadPayloadOf(f.root, SID, { thread: threadStub(() => []) }).spend,
        { stages: ROUTE3.map((stage) => ({ stage, tokens: 0 })), median: null });
});

test('R20: a 20-R thread stays under 50 KB; at the caps the longest lists give way into `more`', () => {
    const f = entry();
    const got = tasks.threadPayloadOf(f.root, SID, { thread: threadStub(heavy) });
    assert.ok(Buffer.byteLength(JSON.stringify(got)) < tasks.THREAD_MAX, Buffer.byteLength(JSON.stringify(got)) + ' B');
    assert.equal(got.reqs.length, 20);
    for (const r of got.reqs) {
        assert.equal(r.commits.length + r.more.commits, 20, r.id);
        assert.equal(r.evidence.length + r.more.evidence, 20, r.id);
    }
    const light = tasks.threadPayloadOf(f.root, SID, { thread: threadStub(() => heavy().map((r) => Object.assign(r, { commits: r.commits.slice(0, 3), evidence: r.evidence.slice(0, 3) }))) });
    assert.ok(light.reqs.every((r) => r.commits.length === 3 && r.more.commits === 0 && r.more.evidence === 0));
});

// Two R per task: R1 with two commits and one evidence row, R2 with one commit and none.
const twoReqs = (stamp) => [
    { id: 'R1', text: '需求一 ' + stamp, components: ['lib/'], tasks: [], gaps: [], more: { commits: 0, evidence: 0 },
        commits: [{ sha: 'a1', subject: 's1', why: 'w', files: [] }, { sha: 'a2', subject: 's2', why: 'w', files: [] }], evidence: [{ claim: 'c', proof: 'p' }] },
    { id: 'R2', text: '需求二', components: [], tasks: [], gaps: ['evidence'], more: { commits: 0, evidence: 0 },
        commits: [{ sha: 'b1', subject: 's3', why: 'w', files: [] }], evidence: [] },
];
const perStamp = () => {
    const asked = [];
    return { asked, summaryOf: () => null, threadOf: (root, stamp) => { asked.push(stamp); return { stamp, state: 'ok', reqs: twoReqs(stamp) }; } };
};
const five = () => model([1, 2, 3, 4, 5].map((i) => session(i)));
// session(i)'s bare stamp: `20261128T110000` for i = 1.
const bareStamp = (i) => iso(CLOCK - i * 3600e3).replace(/[-:]/g, '').slice(0, 15);

test('threadsOf kind=req gives each task\'s R rows with its stamp, project and title, without the commit and evidence lists', () => {
    const got = tasks.threadsOf(five(), { kind: 'req' }, { thread: perStamp() });
    assert.equal(got.rows.length, 10);
    assert.deepEqual([got.rows[0].stamp, got.rows[0].project, got.rows[0].title, got.rows[0].id], ['20261128T110000', 'proj-1', session(1).task, 'R1']);
    assert.equal('commits' in got.rows[0], false);
    assert.deepEqual(got.rows[1].gaps, ['evidence']);
    assert.equal(got.next, null);
});

test('threadsOf kind=commit pages four at a time and the cursors give every commit once, each with its R', () => {
    const lib = perStamp();
    const seen = [];
    let next;
    let pages = 0;
    do {
        const page = tasks.threadsOf(five(), { kind: 'commit', limit: 4, cursor: next }, { thread: lib });
        for (const r of page.rows) seen.push(r.stamp + ' ' + r.req + ' ' + r.sha);
        next = page.next;
        pages++;
    } while (next);
    assert.equal(pages, 4);
    assert.equal(new Set(seen).size, 15);
    assert.equal(seen.length, 15);
});

test('threadsOf kind=evidence filters by project', () => {
    const m = model([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => session(i)));
    const got = tasks.threadsOf(m, { kind: 'evidence', project: 'proj-3' }, { thread: perStamp() });
    assert.equal(got.rows.length, 2);
    assert.ok(got.rows.every((r) => r.project === 'proj-3' && r.req === 'R1' && r.claim === 'c'));
});

test('threadsOf holds a finished task\'s thread in the memo and reads a live one again', () => {
    const lib = perStamp();
    const memo = new Map();
    const m = model([session(1, { state: 'live' }), session(2), session(3)]);
    tasks.threadsOf(m, { kind: 'req' }, { thread: lib, memo });
    tasks.threadsOf(m, { kind: 'req' }, { thread: lib, memo });
    assert.equal(lib.asked.length, 4, lib.asked.join(', '));
    assert.equal(lib.asked.filter((s) => s === '20261128T110000').length, 2);
});

test('a threads page builds only the tasks it shows: two tasks fill four R rows, the third waits for the cursor', () => {
    const lib = perStamp();
    const first = tasks.threadsOf(five(), { kind: 'req', limit: 4 }, { thread: lib });
    assert.equal(first.rows.length, 4);
    assert.deepEqual(lib.asked, ['20261128T110000', '20261128T100000']);
    const second = tasks.threadsOf(five(), { kind: 'req', limit: 4, cursor: first.next }, { thread: lib });
    assert.deepEqual(second.rows.map((r) => r.stamp), ['20261128T090000', '20261128T090000', '20261128T080000', '20261128T080000']);
    assert.equal(lib.asked.length, 4, lib.asked.join(', '));
});

// The real station's case: hundreds of tasks before R ids, each thread empty, so no page ever fills.
test('a threads request builds at most THREAD_BUILDS threads, answers next for the rest, and the cursors read each task once', () => {
    const asked = [];
    const lib = { summaryOf: () => null, threadOf: (root, stamp) => { asked.push(stamp); return { stamp, state: 'legacy', reqs: [] }; } };
    const all = [];
    for (let i = 1; i <= 3 * tasks.THREAD_BUILDS + 1; i++) all.push(session(i));
    const m = model(all);
    let page = tasks.threadsOf(m, { kind: 'commit' }, { thread: lib });
    assert.equal(asked.length, tasks.THREAD_BUILDS);
    assert.deepEqual(page.rows, []);
    assert.ok(page.next);
    let pages = 1;
    while (page.next) {
        page = tasks.threadsOf(m, { kind: 'commit', cursor: page.next }, { thread: lib });
        pages++;
    }
    assert.equal(pages, 4);
    assert.equal(asked.length, all.length);
    assert.equal(new Set(asked).size, all.length);
});

test('a memo hit does not count against THREAD_BUILDS: held tasks past the cap are served, the next new one waits', () => {
    const lib = perStamp();
    const memo = new Map();
    const n = tasks.THREAD_BUILDS;
    const held = [];
    for (let i = n + 1; i <= 2 * n; i++) held.push(session(i));
    tasks.threadsOf(model(held), { kind: 'req' }, { thread: lib, memo });
    assert.equal(lib.asked.length, n);
    const all = [];
    for (let i = 1; i <= 2 * n + 1; i++) all.push(session(i));
    const page = tasks.threadsOf(model(all), { kind: 'req' }, { thread: lib, memo });
    assert.equal(lib.asked.length, 2 * n, lib.asked.join(', '));
    assert.equal(page.rows.length, 2 * 2 * n);
    assert.equal(page.rows[page.rows.length - 1].stamp, bareStamp(2 * n));
    const rest = tasks.threadsOf(model(all), { kind: 'req', cursor: page.next }, { thread: lib, memo });
    assert.deepEqual(rest.rows.map((r) => r.stamp), [bareStamp(2 * n + 1), bareStamp(2 * n + 1)]);
    assert.equal(rest.next, null);
});

test('a finished task that loses a session with the same newest update is read again, not served from the memo', () => {
    let reads = 0;
    const lib = { summaryOf: () => null, threadOf: (root, stamp) => ({ stamp, state: 'ok', reqs: [{ id: 'R' + (++reads), text: '', components: [], tasks: [], gaps: [], more: { commits: 0, evidence: 0 }, commits: [], evidence: [] }] }) };
    const memo = new Map();
    const both = model([session(1), session(1, { sessionId: uuid(900), updated: iso(CLOCK - 3 * 3600e3) })]);
    assert.deepEqual(tasks.threadsOf(both, { kind: 'req' }, { thread: lib, memo }).rows.map((r) => r.id), ['R1']);
    assert.deepEqual(tasks.threadsOf(both, { kind: 'req' }, { thread: lib, memo }).rows.map((r) => r.id), ['R1']);
    assert.deepEqual(tasks.threadsOf(model([session(1)]), { kind: 'req' }, { thread: lib, memo }).rows.map((r) => r.id), ['R2']);
});

test('the memo stays at MEMO_CAP entries, the oldest going first', () => {
    const memo = new Map();
    for (let i = 0; i < tasks.MEMO_CAP; i++) memo.set('other|' + i, { key: '', value: i });
    const asked = [];
    const lib = { threadOf: () => null, summaryOf: (root, stamp) => { asked.push(stamp); return { planDone: 1, planTotal: 2, gaps: 0 }; } };
    const m = model([session(1), session(2), session(3)]);
    tasks.tasksOf(m, {}, { thread: lib, memo });
    assert.equal(memo.size, tasks.MEMO_CAP);
    // Three summaries and three tab counts went in, so the six oldest went out.
    assert.deepEqual([memo.has('other|0'), memo.has('other|5'), memo.has('other|6')], [false, false, true]);
    tasks.tasksOf(m, {}, { thread: lib, memo });
    assert.equal(asked.length, 3, asked.join(', '));
});

test('tasksOf holds a finished task\'s summary in the memo until its newest session moves, and reads a live one again', () => {
    const asked = [];
    const lib = { threadOf: () => null, summaryOf: (root, stamp) => { asked.push(stamp); return { planDone: 1, planTotal: 2, gaps: 0 }; } };
    const memo = new Map();
    const m = model([session(1, { state: 'live' }), session(2), session(3)]);
    tasks.tasksOf(m, {}, { thread: lib, memo });
    const again = tasks.tasksOf(m, {}, { thread: lib, memo });
    assert.equal(asked.length, 4, asked.join(', '));
    assert.deepEqual(again.rows.map((r) => r.planTotal), [2, 2, 2]);
    tasks.tasksOf(model([session(1, { state: 'live' }), session(2, { updated: iso(CLOCK) }), session(3)]), {}, { thread: lib, memo });
    assert.deepEqual(asked.slice(4).sort(), ['20261128T100000', '20261128T110000']);
});

test('GET /station/v3/s/<id>/thread and /station/v3/threads answer with ETags, 404 an unknown id, and 400 a bad kind or limit', () => served(async (s) => {
    const first = await get(s.port, '/station/v3/s/' + B + '/thread');
    assert.equal(first.status, 200, first.text);
    const got = JSON.parse(first.text);
    assert.ok(Array.isArray(got.reqs));
    assert.deepEqual(got.stages.map((x) => x.stage), ['survey', 'design', 'plan']);
    assert.ok(got.stages.every((x) => x.path === null && x.plain === null));
    assert.equal(got.gate, null);
    assert.deepEqual(got.spend.stages.map((x) => x.stage), ['survey', 'design', 'plan']);
    assert.ok(got.spend.stages.every((x) => x.tokens === 0));
    assert.equal((await get(s.port, '/station/v3/s/' + B + '/thread', { 'if-none-match': first.headers.etag })).status, 304);
    const none = await get(s.port, '/station/v3/s/ffffffff-0000-4000-8000-000000000000/thread');
    assert.equal(none.status, 404);
    assert.deepEqual(JSON.parse(none.text), { error: 'no such session' });
    for (const kind of ['req', 'commit', 'evidence']) {
        const page = await get(s.port, '/station/v3/threads?kind=' + kind);
        assert.equal(page.status, 200, kind + ' ' + page.text);
        assert.ok(Array.isArray(JSON.parse(page.text).rows));
        assert.equal((await get(s.port, '/station/v3/threads?kind=' + kind, { 'if-none-match': page.headers.etag })).status, 304);
    }
    const kind = await get(s.port, '/station/v3/threads?kind=task');
    assert.equal(kind.status, 400);
    assert.deepEqual(JSON.parse(kind.text), { error: 'kind is req, commit or evidence' });
    assert.equal((await get(s.port, '/station/v3/threads?kind=req&limit=0')).status, 400);
}));

// R22: build/ is git-ignored (.fankeel/.gitignore), so /station/files/read — tracked paths only — never
// served a stage report; /report reads the one the session's own record names.
test('GET /station/v3/s/<id>/report?stage= serves that stage\'s report from the ignored build folder, and refuses a stage off the route', () => served(async (s) => {
    const data = registry.readSession(s.ws, B);
    const file = handoff.handoffPath(s.ws, data, 'design', handoff.lapOf(data, 'design'));
    write(file, '# design 全文\n');
    const tracked = await get(s.port, '/station/files/read?' + new URLSearchParams({ project: s.ws, path: path.relative(s.ws, file).replace(/\\/g, '/') }));
    assert.notEqual(tracked.status, 200);
    const got = await get(s.port, '/station/v3/s/' + B + '/report?stage=design');
    assert.equal(got.status, 200, got.text);
    assert.deepEqual(JSON.parse(got.text), { text: '# design 全文\n', tooBig: false });
    assert.equal((await get(s.port, '/station/v3/s/' + B + '/report?stage=design', { 'if-none-match': got.headers.etag })).status, 304);
    const none = await get(s.port, '/station/v3/s/' + B + '/report?stage=plan');
    assert.equal(none.status, 404);
    for (const bad of ['', 'land', '../design', 'build/../../x']) {
        const no = await get(s.port, '/station/v3/s/' + B + '/report?stage=' + encodeURIComponent(bad));
        assert.equal(no.status, 400, bad + ' ' + no.text);
    }
    assert.equal((await get(s.port, '/station/v3/s/ffffffff-0000-4000-8000-000000000000/report?stage=design')).status, 404);
}));

test('reportOf says tooBig, with no text, for a report past FILE_MAX', () => {
    const f = entry();
    const file = handoff.handoffPath(f.root, f.data, 'design', 1);
    write(file, '');
    fs.truncateSync(file, require('../lib/files.js').FILE_MAX + 1);
    assert.deepEqual(tasks.reportOf(f.root, SID, 'design'), { code: 200, body: { text: null, tooBig: true } });
});
