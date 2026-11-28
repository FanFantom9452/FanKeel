---
status: design-intent
last_verified: 2026-11-28
---

# PM station routes (group D) Implementation Plan

**Goal:** Serve the three JSON routes the PM shell reads — `/station/v3/tasks`, `/station/v3/s/<id>/thread` and `/station/v3/threads` — inside their size budgets.
**Architecture:** All logic lives in a new `lib/station-v3-tasks.js`, built over the server's shared model (`sharedModel()`, the same one `lib/station-v3.js` reads) and over group C's `lib/thread.js` (`threadOf`, `summaryOf`). `scripts/station.js` only widens the existing v3 route regex and adds three dispatch branches beside `sessions` and `spend`, so the existing weak-ETag / 304 / 400 / 404 handling covers the new routes unchanged.
**Tech Stack:** Node >= 22.13 (`package.json` `engines`), CommonJS, `node:test`, no dependencies.
**Spec:** [2026-11-28-pm-station-design.md](2026-11-28-pm-station-design.md)
**Planned at:** 631993576

## Global Constraints

- `'use strict';` first line, CommonJS `require`, four-space indent, single quotes — as every `lib/station-v3*.js` file.
- `lib/` never requires anything under `scripts/` or `hooks/` (CONTRIBUTING.md:20). `scripts/station.js` requires the lib with `require('../lib/station-v3-tasks.js')` inside the branch, as the `sessions` and `spend` branches do (scripts/station.js:966, :974).
- No new dependency (`package.json` has none; CONTRIBUTING.md:41).
- Every exported name needs an importer (CONTRIBUTING.md:24): each export below is imported by `tests/station-v3-tasks.test.js`.
- A new file must be `git add`ed before `tests/source.test.js` sees it (CONTRIBUTING.md:24).
- v3 route contract (scripts/station.js:931-993): every 200 carries `etag: W/"<sha1 of body>"`, a matching `If-None-Match` gets 304 with an empty body; 400 / 404 / 405 / 500 carry no ETag; `nowMs` is floored to `V3_TICK` = 15000. A bad limit answers exactly `{ error: 'limit is a whole number from 1 to 100' }` (scripts/station.js:965).
- An unknown session id answers `404 { error: 'no such session' }` (scripts/station.js:981).
- Shapes are fixed by `docs/90-agent/plans/2026-11-28-pm-station-index.md` `## 共用介面`: `GET /station/v3/tasks` rows `{ stamp, title, project, root, stage, route, state, planDone, planTotal, gaps, tokens, sessions }` with `next`; the thread payload is `threadOf` plus `stages`, `gate` and `spend: { stages: [{ stage, tokens }], median: { [stage]: number } | null }`; a `/tasks` row's `sessions` lists the session holding the open gate first, else newest first; `/threads` rows `{ stamp, project, title, ...item }` with `next`. `limit` is 1..100, default 100.
- `stamp` everywhere is the bare `20261127T225042` form (index `## 共用介面`, first line); `task-<stamp>` appears only in commit trailers and file names. Rows' `stamp` is bare, and `threadOf` / `summaryOf` take the bare stamp and build `'task-' + stamp` themselves (group C plan, `sourcesOf`). `lib/phonetodos.js` `stampOf` returns `task-<15 chars>`, so D strips the prefix in one helper, `bareOf`.
- The thread route's `<id>` is the session id every existing v3 `s/<id>/…` route takes (`focusRoot(id)`, scripts/station.js:977-981); the payload maps it to the bare stamp of that entry's `started`.
- Budgets (spec R19, R20): the `/tasks` first page over 1,600 tasks is under 200 KB (`200 * 1024`); a 20-`R` thread payload is under 50 KB (`50 * 1024`).
- `/tasks` uses no git (spec R19): only `summaryOf`, which reads ledger and Coverage only (index 共用介面).
- Tests run with `node --test tests/station-v3-tasks.test.js`; temp dirs come from `tests/tmp.js`; a test that starts `serve()` chdirs to the temp base and passes `clock`, `port: 0`, `open: false`, `memoMs: 60e3` (tests/station-v3-routes.test.js:94-112).
- Each implementer runs only its own test file; the parent runs `suite.js --fast` before committing.

## Risks

- A live neighbour, task-20261127T211413 (gate report renderer), is in build and may also edit `scripts/station.js` and `lib/station-v3-card.js` — Tasks 1 and 2 — each task keeps its `scripts/station.js` edit to the regex line and its dispatch branch inside `scripts/station.js:931-993`, puts all logic in `lib/station-v3-tasks.js`, only calls `card.gateOf` from `lib/station-v3-card.js`, and re-reads `scripts/station.js:931-993` before editing (the regex at :937 may have moved or gained a route).
- `state: 'done'` is read as "the newest session is down at the last stage of its route"; a task that left during land reads as done — Task 1 — the test pins the rule so a later change is deliberate.
- `threadPayloadOf` calls `handoff.handoffPath` / `readGate` on a checkout with no `.git`; `handoff.baseFor` might want one — Task 2 — run the thread fixture test first; if `handoffPath` returns null without git, init a git repo in the fixture as tests/station-v3-card.test.js:20-29 does. The same test pins `stages[].path` as `.fankeel/build/task-20261128T090000/survey.md`: if `baseFor` resolves the temp root to another spelling (a realpath, a worktree), `path.relative` gives `../…` — make `stagesOf` relative to `baseFor`'s answer then, not to `root`.
- The index cell says the thread's `spend` comes "from `lib/spend.js`", but its `rowFor` is not exported and folds every stage of a session into one row — Task 2 — tokens per stage are summed from the gathered sessions' `detail.days` rows (lib/detail.js:666 `daysOf`, row built at :674, each `{ stage, tokens }`, the same rows `/v3#/review/spend` splits by stage in lib/station-v3-spend.js `factsOf`), and the median is `lib/spend.js` `median`; no new token parser. A day row with no stage (an older cache, lib/station-v3-spend.js `keptDays`) counts toward no stage, as the spend page files it under 沒有 stage.
- `/threads` calls `threadOf` (git) per task until a page fills; a page deep into 1,600 mostly old tasks walks many — Task 2 — threads of tasks whose sessions are all down are held in the server's `focusMemo` under a `v3:thread|` slot, and the memo test asserts a second call does not call `threadOf` again.

## Task 1: `/station/v3/tasks` — one row per task, under 200 KB

**Covers:** R19
**Components:** none
**Flows:** none

**Files:**
- Modify: `lib/station-v3-tasks.js` — new: `tasksOf(model, q, opts)` and its grouping, state, tokens and cursor helpers.
- Modify: `scripts/station.js:931-993` — the v3 regex gains `tasks`; a `tasks` branch beside `spend`.
- Read: `lib/station-v3.js` — `sessionsIn`, `isWaiting`, `newestFirst`, `cursorOf`/`afterOf`, the patterns copied here.
- Read: `lib/station.js` — `hiddenPkeys`, `pkeyOf`.
- Read: `lib/phonetodos.js` — `stampOf(started) → 'task-<15 chars>' | ''`; `bareOf` strips the `task-`.
- Read: `lib/thread.js` — group C's `summaryOf(root, stamp)`.
- Read: `tests/station-v3-routes.test.js` — the `served()` / `get()` pattern copied into the new test.
- Test: `tests/station-v3-tasks.test.js`

**Interfaces:**
- Consumes: `summaryOf(root, stamp) → { planDone: number, planTotal: number, gaps: number } | null` from `lib/thread.js` (group C, index 共用介面), `stamp` bare (`20261128T110000`).
- Produces: `tasksOf(model, q: { cursor?: string, limit?: number }, opts?: { thread?: { summaryOf, threadOf } }) → { rows: TaskRow[], next: string | null }`, each row's `stamp` bare; `tasksIn(model) → [{ key, root, stamp, sessions, updatedAt }]` (internal, used by Task 2, `stamp` bare; `sessions` has the one holding the open gate first, else newest first; `updatedAt` is the newest session's); `stateOf(sessions)`, `KINDS`, `num` (internal, used by Task 2); `bareOf(started) → string` (internal, used by Task 2); `LIMIT = 100`; the route `GET /station/v3/tasks?cursor=&limit=`.

**Dispatch:** implementer, opus — the task is architectural (dispatch.floor opus); the grouping and state rules feed every later group.

Steps:

1. Write the failing test. In `tests/station-v3-tasks.test.js`, create the file:

```js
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
```

2. Run it and watch it fail:

```
node --test tests/station-v3-tasks.test.js
```

Expected: `Cannot find module '../lib/station-v3-tasks.js'`.

3. Write the lib. In `lib/station-v3-tasks.js`, create the file:

```js
'use strict';
// PM station §4 (docs/90-agent/plans/2026-11-28-pm-station-design.md R19–R21): the payloads behind the
// 任務 tab, a task's panel and the 需求、Commit、證據 tabs — /station/v3/tasks, /station/v3/s/<id>/thread
// and /station/v3/threads. The shapes are 2026-11-28-pm-station-index.md's 共用介面: change one here and
// groups E and F read the wrong thing. The thread is lib/thread.js (group C); `opts.thread` stands in
// for it in tests.
const station = require('./station.js');
const { stampOf } = require('./phonetodos.js');

// The page R19 and R21 name, and the most a caller may ask for.
const LIMIT = 100;
// lib/detail.js KINDS: the five token kinds a day row's `tokens` is split into.
const KINDS = ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];
// The bare stamp (index 共用介面): `20261127T225042`, no `task-`.
const STAMP = /^\d{8}T\d{6}$/;
const bareOf = (started) => stampOf(started).replace(/^task-/, '');

const toMs = (t) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
const fin = (n) => (Number.isFinite(n) ? n : null);
const str = (v) => (typeof v === 'string' ? v : '');
const num = (v) => (Number.isFinite(v) ? v : 0);
const routeOf = (s) => (Array.isArray(s && s.route) ? s.route.filter((x) => typeof x === 'string') : []);
const updatedOf = (s) => fin(toMs(s.updated)) ?? fin(toMs(s.started)) ?? 0;
// lib/station-v3.js isWaiting: a question out on a session that is not down.
const isWaiting = (s) => Boolean(s) && Number.isFinite(s.gateAt) && s.state !== 'down';
const libOf = (o) => (o && o.thread) || require('./thread.js');

// Newest `updatedAt` first, the key breaking a tie, so a cursor has one place to resume.
const newestFirst = (a, b) => b.updatedAt - a.updatedAt || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
const cursorOf = (t) => Buffer.from(t.updatedAt + ':' + t.key, 'utf8').toString('base64url');
function afterOf(cursor) {
    if (typeof cursor !== 'string' || !cursor) return null;
    const text = Buffer.from(cursor, 'base64url').toString('utf8');
    const at = text.indexOf(':');
    const updatedAt = Number(text.slice(0, at));
    return at > 0 && Number.isFinite(updatedAt) && text.length > at + 1 ? { updatedAt, key: text.slice(at + 1) } : null;
}
function limitOf(v) {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= 1 ? Math.min(LIMIT, n) : LIMIT;
}

// Every task the station may show, one per registry root and bare stamp, its sessions with the one
// holding the open gate first (the one 去批准 answers), else newest first. A session with no task name (an `ask`, an `init` nothing started) or no stamp is in none; a
// hidden project is left out as lib/station-v3.js sessionsIn leaves it.
function tasksIn(model) {
    if (!model || !Array.isArray(model.registries)) return [];
    const hidden = station.hiddenPkeys(model);
    const by = new Map();
    for (const r of model.registries) {
        for (const s of r.sessions || []) {
            if (!s || !str(s.task) || hidden.has(station.pkeyOf(r, s))) continue;
            const stamp = bareOf(s.started);
            if (!STAMP.test(stamp)) continue;
            const key = r.root + '|' + stamp;
            if (!by.has(key)) by.set(key, { key, root: r.root, stamp, sessions: [], updatedAt: 0 });
            by.get(key).sessions.push(s);
        }
    }
    const out = [...by.values()];
    for (const t of out) {
        t.sessions.sort((a, b) => Number(isWaiting(b)) - Number(isWaiting(a)) || updatedOf(b) - updatedOf(a)
            || (a.sessionId < b.sessionId ? -1 : a.sessionId > b.sessionId ? 1 : 0));
        t.updatedAt = Math.max(...t.sessions.map(updatedOf));
    }
    return out.sort(newestFirst);
}

// 等你批准 when any session holds a gate, 進行中 when any runs, 完成 when the newest (sessions[0] once no
// gate is out) is down at its route's last stage, else 停了沒收.
function stateOf(sessions) {
    if (sessions.some(isWaiting)) return 'gate';
    if (sessions.some((s) => s.state === 'live')) return 'running';
    const head = sessions[0];
    const route = routeOf(head);
    return head.state === 'down' && route.length && head.stage === route[route.length - 1] ? 'done' : 'stopped';
}

// Every token a session's day rows counted (lib/detail.js daysOf), all five kinds; 0 with no detail.
function tokensOf(s) {
    const days = s && s.detail && Array.isArray(s.detail.days) ? s.detail.days : [];
    let n = 0;
    for (const d of days) {
        const t = d && d.tokens && typeof d.tokens === 'object' ? d.tokens : null;
        if (t) for (const k of KINDS) n += num(t[k]);
    }
    return n;
}

// One 任務 row (index 共用介面 `GET /station/v3/tasks`). plan n/m and 缺 n are summaryOf's, which reads
// the ledger and the Coverage table and no git; a task it cannot read shows 0/0 and no gap.
function taskRow(t, lib) {
    const head = t.sessions[0];
    const sum = lib.summaryOf(t.root, t.stamp);
    return {
        stamp: t.stamp,
        title: str(head.task),
        project: str(head.project),
        root: str(t.root),
        stage: str(head.stage),
        route: routeOf(head),
        state: stateOf(t.sessions),
        planDone: sum ? num(sum.planDone) : 0,
        planTotal: sum ? num(sum.planTotal) : 0,
        gaps: sum ? num(sum.gaps) : 0,
        tokens: t.sessions.reduce((n, s) => n + tokensOf(s), 0),
        sessions: t.sessions.map((s) => s.sessionId),
    };
}

// The 任務 table's page: `limit` tasks (100, at most 100) newest first, strictly after `cursor`.
// summaryOf runs for the page's rows only.
function tasksOf(model, q, opts) {
    const lib = libOf(opts);
    const all = tasksIn(model);
    const limit = limitOf(q && q.limit);
    const after = afterOf(q && q.cursor);
    let start = 0;
    if (after) {
        start = all.findIndex((t) => newestFirst(t, after) > 0);
        if (start < 0) start = all.length;
    }
    const page = all.slice(start, start + limit);
    return {
        rows: page.map((t) => taskRow(t, lib)),
        next: start + limit < all.length && page.length ? cursorOf(page[page.length - 1]) : null,
    };
}

module.exports = { tasksOf, LIMIT };
```

4. Register the route. In `scripts/station.js`, replace the regex line at :937 with:

```js
        const v3Hit = /^\/station\/v3\/(now\.json|sessions|spend|tasks|s\/([0-9A-Za-z-]+)\/(card|gate|tab\/([a-z]+)))$/.exec(url.pathname);
```

In `scripts/station.js`, after the closing `}` of the `if (v3Hit[1] === 'spend') {` branch (:976), add:

```js
                // PM station R19 (docs/90-agent/plans/2026-11-28-pm-station-design.md): one row per task, 100 a page.
                if (v3Hit[1] === 'tasks') {
                    const limit = q.get('limit') ? Number(q.get('limit')) : 100;
                    if (!Number.isInteger(limit) || limit < 1 || limit > 100) return v3(400, { error: 'limit is a whole number from 1 to 100' });
                    return v3(200, require('../lib/station-v3-tasks.js').tasksOf(sharedModel(), { cursor: q.get('cursor') || undefined, limit }));
                }
```

5. Run it and watch it pass:

```
node --test tests/station-v3-tasks.test.js
```

6. Commit: `git add lib/station-v3-tasks.js tests/station-v3-tasks.test.js scripts/station.js`, then `node scripts/commit.js` with subject `feat: /station/v3/tasks — one row per task` (add `--req R19` once group B's flag is in).

## Task 2: `/station/v3/s/<id>/thread` and `/station/v3/threads`

**Covers:** R13, R20, R21
**Components:** none
**Flows:** none

**Files:**
- Modify: `lib/station-v3-tasks.js` — adds `threadPayloadOf`, `threadsOf`, the 50 KB fit and the thread memo.
- Modify: `scripts/station.js:931-993` — the v3 regex gains `threads` and `thread`; two branches.
- Read: `lib/station-v3-card.js` — `gateOf(root, id, { memo })`, called only.
- Read: `lib/handoff.js` — `handoffPath(root, data, stage, lap)`, `lapOf(data, stage)`, `readGate(file)`.
- Read: `lib/registry.js` — `sessionPath`, `readSession`, `writeSession`, `ensureLayout`.
- Read: `lib/thread.js` — group C's `threadOf(root, stamp)`.
- Read: `lib/spend.js` — `median(values) → number | null`, called only.
- Read: `lib/station-v3-spend.js` — `factsOf`, how the spend page reads `detail.days` rows by `stage`.
- Read: `tests/station-v3-card.test.js` — the `GATE` block and `gated()` fixture copied here.
- Test: `tests/station-v3-tasks.test.js`

**Interfaces:**
- Consumes: `threadOf(root, stamp: bare) → { stamp, state, reqs: [{ id, text, components, tasks, commits, evidence, gaps, more: { commits, evidence } }] }` from `lib/thread.js` (group C, index 共用介面); `tasksIn(model)`, `bareOf`, `libOf`, `limitOf`, `newestFirst`, `str`, `routeOf`, `stateOf`, `KINDS`, `num` from Task 1 in the same file; `median(values: number[]) → number | null` from `lib/spend.js`.
- Produces: `threadPayloadOf(root, id: session id, opts?: { memo?: Map, thread?, model? }) → threadOf result (called with the entry's bare stamp) + { stages: [{ stage, path: string | null, plain: { done, result, decide, risk } | null }], gate: { question: string, options: string[] } | null, spend: { stages: [{ stage, tokens: number }], median: { [stage]: number } | null } } | null` — `spend.stages` is the route's stages in order, then any other stage the day rows name, each with this task's tokens (all five kinds); `median` is per stage over the same project's `done` tasks in `opts.model` (a done task with nothing at a stage counts 0), null when the project has none or no model is passed — `path` is the stage's newest-lap report (`<stage>.md`, `<stage>-<n>.md` from lap 2, lib/handoff.js:155) relative to `root` with `/` separators, e.g. `.fankeel/build/task-<stamp>/design.md`, null when that file is absent; group E opens it through `/station/files` (R22); `threadsOf(model, q: { kind: 'req'|'commit'|'evidence', cursor?, limit?, project? }, opts?: { memo?: Map, thread? }) → { rows, next }`; `THREAD_MAX = 50 * 1024`; routes `GET /station/v3/s/<id>/thread` and `GET /station/v3/threads?kind=&cursor=&limit=&project=`.

**Dispatch:** implementer, opus — the task is architectural (dispatch.floor opus); the paging over lazily built threads and the byte budget trim have to be reasoned about.

Steps:

1. Write the failing tests. In `tests/station-v3-tasks.test.js`, below the last test of Task 1, add:

```js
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
```

2. Run it and watch it fail:

```
node --test tests/station-v3-tasks.test.js
```

Expected: `tasks.threadPayloadOf is not a function`.

3. Write the lib. In `lib/station-v3-tasks.js`, below `const { stampOf } = require('./phonetodos.js');`, add:

```js
const fs = require('node:fs');
const path = require('node:path');
const registry = require('./registry.js');
const handoff = require('./handoff.js');
const card = require('./station-v3-card.js');
const spend = require('./spend.js');
```

In `lib/station-v3-tasks.js`, below `const bareOf = (started) => stampOf(started).replace(/^task-/, '');`, add:

```js
// R20's budget for one thread payload, and the room left under it for `more`'s digits.
const THREAD_MAX = 50 * 1024;
const THREAD_ROOM = 1024;
const THREAD_KINDS = ['req', 'commit', 'evidence'];
```

In `lib/station-v3-tasks.js`, above `module.exports`, add:

```js
// Each stage on the route: its newest lap's report file (lib/handoff.js fileFor: `<stage>.md`, then
// `<stage>-<n>.md`) relative to `root` with `/` separators — the path group E opens through
// /station/files (R22) — and the four plain lines its gate block filed (handoff.readGate). `path` is
// null for a stage with no report on disk; `plain` is null then too, or for a report with no readable block.
function stagesOf(root, data) {
    return routeOf(data).map((stage) => {
        const file = handoff.handoffPath(root, data, stage, handoff.lapOf(data, stage));
        const there = Boolean(file) && fs.existsSync(file);
        const gate = there ? handoff.readGate(file) : null;
        const p = gate && !gate.invalid && gate.plain && typeof gate.plain === 'object' ? gate.plain : null;
        return {
            stage,
            path: there ? path.relative(root, file).replace(/\\/g, '/') : null,
            plain: p ? { done: str(p.done), result: str(p.result), decide: str(p.decide), risk: str(p.risk) } : null,
        };
    });
}

// The 去批准 box: the question still out and its option labels. A gate is out while the entry is live
// and carries `gateAt` (lib/registry.js gateOpen stamps it, gateClose deletes it); null otherwise.
function gateNow(root, id, data, memo) {
    if (data.active !== true || !Number.isFinite(data.gateAt)) return null;
    const g = card.gateOf(root, id, { memo });
    return g ? { question: g.question, options: g.options.map((o) => o.label) } : null;
}

// One task's tokens per stage, all five kinds, from its sessions' day rows (lib/detail.js daysOf — the
// rows /v3#/review/spend splits by stage, lib/station-v3-spend.js factsOf). A row with no stage counts
// toward none, as the spend page files it under 沒有 stage.
function stageTokens(sessions) {
    const by = new Map();
    for (const s of sessions) {
        const days = s && s.detail && Array.isArray(s.detail.days) ? s.detail.days : [];
        for (const d of days) {
            if (!d || typeof d.stage !== 'string' || !d.stage || !d.tokens || typeof d.tokens !== 'object') continue;
            by.set(d.stage, (by.get(d.stage) || 0) + KINDS.reduce((n, k) => n + num(d.tokens[k]), 0));
        }
    }
    return by;
}

// R13's 花費 by stage: this task's tokens per stage (the route's stages in order, then any other the
// rows name) and, per stage, lib/spend.js median over the same project's done tasks — a done task with
// nothing at a stage counts 0 there. The task is found by session id, not root, so a root spelt
// another way by focusRoot still matches. median is null when the project has no done task.
function spendFor(model, id, data) {
    const all = tasksIn(model);
    const own = all.find((t) => t.sessions.some((s) => s.sessionId === id));
    const route = routeOf(data);
    const mine = stageTokens(own ? own.sessions : []);
    const names = [...route, ...[...mine.keys()].filter((k) => !route.includes(k))];
    const project = own ? str(own.sessions[0].project) : null;
    const done = all.filter((t) => stateOf(t.sessions) === 'done' && str(t.sessions[0].project) === project).map((t) => stageTokens(t.sessions));
    let median = null;
    if (done.length) {
        median = {};
        for (const stage of names) median[stage] = spend.median(done.map((m) => m.get(stage) || 0));
    }
    return { stages: names.map((stage) => ({ stage, tokens: mine.get(stage) || 0 })), median };
}

// R20: keep the payload under THREAD_MAX by dropping, one at a time, the last item of the longest
// commits or evidence list, counted into that R's `more` so the panel says 還有 <n>.
function fit(payload) {
    const reqs = Array.isArray(payload.reqs) ? payload.reqs : [];
    for (const r of reqs) {
        if (!r.more || typeof r.more !== 'object') r.more = { commits: 0, evidence: 0 };
        if (!Array.isArray(r.commits)) r.commits = [];
        if (!Array.isArray(r.evidence)) r.evidence = [];
    }
    let size = Buffer.byteLength(JSON.stringify(payload));
    while (size > THREAD_MAX - THREAD_ROOM) {
        let pick = null;
        let kind = null;
        for (const r of reqs) {
            for (const k of ['commits', 'evidence']) if (r[k].length && (!pick || r[k].length > pick[kind].length)) { pick = r; kind = k; }
        }
        if (!pick) break;
        const item = pick[kind].pop();
        pick.more[kind] = num(pick.more[kind]) + 1;
        size -= Buffer.byteLength(JSON.stringify(item)) + 1;
    }
    return payload;
}

// One task's panel (index 共用介面 `GET /station/v3/s/<id>/thread`): `id` is a session id, as every v3
// `s/<id>/…` route takes; threadOf gets the bare stamp of that entry's `started`, then its stages'
// report paths and plain lines, the gate still out and R13's spend by stage (over `opts.model`, the
// server's shared model) are added. null for an id with no entry under `root`.
function threadPayloadOf(root, id, opts) {
    const o = opts || {};
    const data = registry.sessionPath(root, id) ? registry.readSession(root, id) : null;
    if (!data) return null;
    const memo = o.memo instanceof Map ? o.memo : null;
    const thread = libOf(o).threadOf(root, bareOf(data.started));
    return fit(Object.assign({}, thread, { stages: stagesOf(root, data), gate: gateNow(root, id, data, memo), spend: spendFor(o.model || null, id, data) }));
}

// A task's thread for the cross-task tables. One whose sessions are all down is held in the memo while
// its newest session's update and its session count stay the same; a live one is read every time.
function threadFor(t, lib, memo) {
    const down = t.sessions.every((s) => s.state === 'down');
    const slot = 'v3:thread|' + t.key;
    const key = t.updatedAt + '|' + t.sessions.length;
    const held = down && memo ? memo.get(slot) : null;
    if (held && held.key === key) return held.thread;
    const thread = lib.threadOf(t.root, t.stamp);
    if (down && memo) memo.set(slot, { key, thread });
    return thread;
}

// The rows of one kind a thread gives: each R without its lists, or each commit or evidence row with
// the R it sits under.
function itemsOf(thread, kind) {
    const out = [];
    for (const r of thread && Array.isArray(thread.reqs) ? thread.reqs : []) {
        if (kind === 'req') {
            out.push({ id: r.id, text: r.text, components: r.components, tasks: r.tasks, gaps: r.gaps, more: r.more });
            continue;
        }
        const list = kind === 'commit' ? r.commits : r.evidence;
        for (const x of Array.isArray(list) ? list : []) out.push(Object.assign({ req: r.id }, x));
    }
    return out;
}

// The threads cursor: the task the next row sits in and how many of its rows came before it.
const threadCursorOf = (t, skip) => Buffer.from(t.updatedAt + ':' + skip + ':' + t.key, 'utf8').toString('base64url');
function threadAfterOf(cursor) {
    if (typeof cursor !== 'string' || !cursor) return null;
    const m = /^(\d+):(\d+):(.+)$/s.exec(Buffer.from(cursor, 'base64url').toString('utf8'));
    return m ? { updatedAt: Number(m[1]), skip: Number(m[2]), key: m[3] } : null;
}

// The 需求、Commit、證據 tables (index 共用介面 `GET /station/v3/threads`): tasks newest first, filtered by
// project, each task's rows of `kind` in thread order, `limit` (100) a page. Threads are read only
// until the page fills, so a page costs the tasks it shows and one more.
function threadsOf(model, q, opts) {
    q = q || {};
    const o = opts || {};
    const lib = libOf(o);
    const memo = o.memo instanceof Map ? o.memo : null;
    const kind = THREAD_KINDS.includes(q.kind) ? q.kind : 'req';
    const project = str(q.project);
    const all = tasksIn(model).filter((t) => !project || str(t.sessions[0].project) === project);
    const limit = limitOf(q.limit);
    const after = threadAfterOf(q.cursor);
    let start = 0;
    if (after) {
        start = all.findIndex((t) => newestFirst(t, after) >= 0);
        if (start < 0) start = all.length;
    }
    const rows = [];
    let next = null;
    for (let i = start; i < all.length && next === null; i++) {
        const t = all[i];
        const items = itemsOf(threadFor(t, lib, memo), kind);
        const head = t.sessions[0];
        for (let j = after && t.key === after.key ? after.skip : 0; j < items.length; j++) {
            if (rows.length === limit) {
                next = threadCursorOf(t, j);
                break;
            }
            rows.push(Object.assign({ stamp: t.stamp, project: str(head.project), title: str(head.task) }, items[j]));
        }
    }
    return { rows, next };
}
```

In `lib/station-v3-tasks.js`, replace `module.exports = { tasksOf, LIMIT };` with:

```js
module.exports = { tasksOf, threadPayloadOf, threadsOf, LIMIT, THREAD_MAX };
```

4. Register the routes. In `scripts/station.js`, replace the regex line Task 1 wrote at :937 with:

```js
        const v3Hit = /^\/station\/v3\/(now\.json|sessions|spend|tasks|threads|s\/([0-9A-Za-z-]+)\/(card|gate|thread|tab\/([a-z]+)))$/.exec(url.pathname);
```

In `scripts/station.js`, after the closing `}` of the `if (v3Hit[1] === 'tasks') {` branch Task 1 added, add:

```js
                // PM station R21: every task's R, commit or evidence rows, 100 a page, newest task first.
                if (v3Hit[1] === 'threads') {
                    const kind = q.get('kind') || 'req';
                    if (!['req', 'commit', 'evidence'].includes(kind)) return v3(400, { error: 'kind is req, commit or evidence' });
                    const limit = q.get('limit') ? Number(q.get('limit')) : 100;
                    if (!Number.isInteger(limit) || limit < 1 || limit > 100) return v3(400, { error: 'limit is a whole number from 1 to 100' });
                    return v3(200, require('../lib/station-v3-tasks.js').threadsOf(sharedModel(),
                        { kind, cursor: q.get('cursor') || undefined, limit, project: q.get('project') || '' }, { memo: focusMemo }));
                }
```

In `scripts/station.js`, after the line `if (v3Hit[3] === 'gate') return v3(200, card.gateOf(root, id, { memo: focusMemo }));`, add:

```js
                // PM station R20, R13: one task's thread, its stages' plain lines, the gate still out and its spend by stage.
                if (v3Hit[3] === 'thread') {
                    const out = require('../lib/station-v3-tasks.js').threadPayloadOf(root, id, { memo: focusMemo, model: sharedModel() });
                    return out ? v3(200, out) : v3(404, { error: 'no such session' });
                }
```

5. Run it and watch it pass:

```
node --test tests/station-v3-tasks.test.js
```

6. Commit: `git add lib/station-v3-tasks.js tests/station-v3-tasks.test.js scripts/station.js`, then `node scripts/commit.js` with subject `feat: /station/v3 thread and threads routes` (add `--req R20,R21` once group B's flag is in).

## Coverage

| R | promise | task |
|---|---|---|
| R19 | A new `/station/v3/tasks?cursor=&limit=100` returns task rows; n/m and 缺 n come from the ledger and the Coverage table counts, without git. Its first page with 1,600 fixture tasks stays under 200 KB, a test asserts it. | Task 1 |
| R13 | Selecting a row opens the right panel: … 花費 by stage against the median of finished tasks, … | group E2 — draws it from the thread payload's `spend` (Task 2 serves it), index 共用介面 `GET /station/v3/s/<id>/thread` |
| R20 | The panel fetches `/station/v3/s/<id>/thread` when a row is selected; a test asserts a 20-`R` fixture stays under 50 KB. | Task 2 |
| R21 | 需求、Commit、證據 read `/station/v3/threads?kind=req\|commit\|evidence&cursor=`, built from each task's thread, a hundred rows a page. | Task 2 |
| R22 | A stage's full report is fetched only when opened, as html from the shared renderer task-20261127T211413 is building; until that lands the panel shows the report as plain text. | group E2 — opens `stages[].path` (Task 2 serves it) through the existing `/station/files` content route, index 共用介面 `GET /station/v3/s/<id>/thread` |
