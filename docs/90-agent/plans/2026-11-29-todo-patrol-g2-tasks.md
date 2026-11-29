---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 G2 tasks Implementation Plan

**Goal:** the PM task table's data agrees with itself and with the detail panel: one gap count, a project for single-repo tasks, `updatedAt` on every row, and `counts` for the four tabs.
**Architecture:** lib/thread.js gets one `gapsOf(thread)` and `summaryOf` counts its gaps through it, so the table and the panel read one number. lib/station-v3-tasks.js gets one `projectOf(t)` (the `project` field, else the root's folder name) used by the row, the `/threads` filter and the spend median. Rows carry `updatedAt`, and `tasksOf` adds `counts` built from each task's thread and held in the memo the summary already uses.
**Tech Stack:** Node >= 22.13 (package.json `engines`), `node:test` and `node:assert/strict`, no dependencies.
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md) §8 station-121, station-123, station-124, station-ui-33 data
**Planned at:** a6c1576db

## Global Constraints

- package.json: `"engines": { "node": ">=22.13" }`, and no `dependencies` block. Add no package.
- Every lib and test file opens with `'use strict';`. Tests use `node:test` and `node:assert/strict`, and take temp dirs from `tests/tmp.js` (`tmp('<prefix>')`), never the system temp.
- Indentation follows the file: lib/station-v3-tasks.js, lib/thread.js and tests/station-v3-tasks.test.js use 4 spaces. tests/thread.test.js uses 2.
- The response shapes of lib/station-v3-tasks.js are a shared interface (lib/station-v3-tasks.js:4). Add fields only. Rename or remove none.
- `counts` is exactly what the index's 共用介面 says: `counts: { projects: number, reqs: number, commits: number, evidence: number }`, the tab ids station-ui/src/v3/pm/Shell.tsx:17-21 uses for its four tabs; all four keys always sent.
- Caps already pinned, which stay as they are: `LIMIT = 100` (lib/station-v3-tasks.js:18), `THREAD_MAX = 50 * 1024` (:25), `THREAD_BUILDS = 10` (:31), `MEMO_CAP = 4000` (:33). The first tasks page over 1,600 tasks stays under 200 KB (tests/station-v3-tasks.test.js:87).
- lib/thread.js `commitsIn` throws on any git failure other than an unreadable range (lib/thread.js:193-211). Nothing in this plan turns that throw into "no commits".
- An implementer runs only its own test files. The parent runs `node scripts/suite.js --fast` before committing the group.
- The TODO entries are closed by `record.js write` at land. No entry file is edited (index line 46).

## Risks

- `summaryOf` now runs `git log` through `threadOf` for every task with R ids and ledger ranges. The tasks page polls every 15 s (station-ui/src/v3/pm/Shell.tsx:15). Affects Task 1 and Task 2. The memo holds a finished task's summary, so only live tasks pay each poll. Task 2 checks first that a throwing `summaryOf` leaves the row at 0/0 with nothing held.
- `counts` reads every task's thread, not just one page's. lib/station-v3-tasks.js:28-31 records that reading ~900 threads synchronously stopped the station answering `/healthz`. Affects Task 3. The memo holds each finished task's counts after the first request, so only the first request after a restart pays. Task 3's 1,600-task test runs on a stub, so the real first-request cost is not measured. The notes file says so.
- `registry.updatedAt(data)` (lib/station.js:739) may not equal the entry's `updated` field. Affects Task 2's route test, which asserts only that `updatedAt` is a finite number no earlier than the task's start. The exact value is pinned at lib level.

## Task 1: one gap count for the table and the panel

`summaryOf`'s gaps came from Coverage rows. `threadOf`'s came from each R's missing hops. The detail panel (station-ui/src/v3/pm/Detail.tsx:113) counts the R with any gap, and 1 for a `no-ids` spec. After this task both read that count from `gapsOf`.

**Components:** none

**Files:**
- Modify: `lib/thread.js` — add `gapsOf`, split `threadOf` into `threadOf` + `threadFrom`, and make `summaryOf` count gaps with `gapsOf(threadFrom(...))`
- Modify: `tests/thread.test.js` — the four summaryOf tests at :44-69 now expect the thread's gap count
- Test: `tests/thread-gap-agree.test.js`
- Read: `tests/fixtures/thread/` — spec.md, plan.md, nor-spec.md, legacy-plan.md, index.md, evidence.md, the design and plan handoffs
- Read: `tests/helpers/repo.js` — `init(root, { commit: true })`, `git(root, args)`
- Read: `tests/tmp.js` — `tmp(prefix)`

**Interfaces:**
- Consumes: none
- Produces: `gapsOf(thread: { state: string, reqs: { gaps: string[] }[] } | null) → number` exported from lib/thread.js. `summaryOf(root, stamp) → { planDone, planTotal, gaps } | null` keeps its shape, and `gaps` is now `gapsOf(threadOf(root, stamp))`. It can now throw where `threadOf` throws (git cannot run).

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/thread-gap-agree.test.js`:

```js
'use strict';
// station-124: the task table's 缺 n (summaryOf) and the detail panel's (threadOf, counted as
// station-ui/src/v3/pm/Detail.tsx:113 counts it) are one number for every fixture task.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { summaryOf, threadOf, gapsOf } = require('../lib/thread.js');
const repos = require('./helpers/repo.js');
const tmp = require('./tmp.js');

const FIX = path.join(__dirname, 'fixtures', 'thread');
const STAMP = '20260101T000000';
const TASK_DIR = '.fankeel/build/task-' + STAMP;

function lay(map, dir) {
    const root = dir || tmp('fankeel-gap-agree-');
    for (const [to, from] of Object.entries(map)) {
        const file = path.join(root, to);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, typeof from === 'string' ? fs.readFileSync(path.join(FIX, from), 'utf8') : from.text);
    }
    return root;
}

const DEMO = {
    'docs/plans/demo-design.md': 'spec.md',
    'docs/plans/demo.md': 'plan.md',
    [TASK_DIR + '/design.md']: 'design-handoff.md',
    [TASK_DIR + '/plan.md']: 'plan-handoff.md',
};
const progress = (lines) => ({ text: ['# fankeel build ledger — plan: docs/plans/demo.md', ...lines, ''].join('\n') });
const BOTH = ['Task 1: complete [aaaaaaa..bbbbbbb] — retry', 'Task 2: complete [bbbbbbb..ccccccc] — mail'];

// Detail.tsx:113, restated: a spec with no R ids is 缺 1, else every R with a missing hop.
const detailGaps = (t) => (t.state === 'no-ids' ? 1 : t.reqs.filter((r) => r.gaps.length > 0).length);

// tests/thread.test.js built(): Task 1 as two commits, Task 2 as one naming R4, evidence for R1 and R2 only.
function built() {
    const root = lay(DEMO);
    repos.init(root, { commit: true });
    const commit = (file, subject, req) => {
        fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
        fs.writeFileSync(path.join(root, file), subject + '\n');
        repos.git(root, ['add', file]);
        const trailers = 'Fankeel-Task: task-' + STAMP + (req ? '\nFankeel-Req: ' + req : '');
        repos.git(root, ['commit', '-q', '-m', subject, '-m', trailers]);
        return repos.git(root, ['rev-parse', 'HEAD']);
    };
    const base = repos.git(root, ['rev-parse', 'HEAD']);
    commit('lib/push.js', 'push: retry three times', 'R1');
    const c2 = commit('tests/push.test.js', 'push: test the wait', null);
    const c3 = commit('lib/mail.js', 'mail: daily summary', 'R4');
    lay({
        '.fankeel/build/demo/progress.md': progress([`Task 1: complete [${base}..${c2}] — retry`, `Task 2: complete [${c2}..${c3}] — mail`]),
        '.fankeel/build/demo/evidence-task-1.md': 'evidence.md',
    }, root);
    return root;
}

const CASES = [
    ['built and committed, R4 without evidence — the panel says 缺 1', built, 1],
    ['one task done, no commit readable', () => lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress([BOTH[0]]) }), 3],
    ['a split plan read through its index', () => lay({
        ...DEMO,
        'docs/plans/demo-index.md': 'index.md',
        [TASK_DIR + '/plan.md']: { text: 'docs/plans/demo-index.md — 3 tasks\n' },
        '.fankeel/build/demo/progress.md': progress(BOTH),
    }), 3],
    ['a spec with no R ids under an id-carrying plan', () => lay({ ...DEMO, 'docs/plans/demo-design.md': 'nor-spec.md' }), 1],
    ['a legacy two-column plan', () => lay({ ...DEMO, 'docs/plans/demo-design.md': 'nor-spec.md', 'docs/plans/demo.md': 'legacy-plan.md' }), 0],
];

for (const [name, make, want] of CASES) {
    test('summaryOf and the panel agree: ' + name, () => {
        const root = make();
        const t = threadOf(root, STAMP);
        assert.equal(detailGaps(t), want, JSON.stringify(t.reqs.map((r) => [r.id, r.gaps])));
        assert.equal(gapsOf(t), want);
        assert.equal(summaryOf(root, STAMP).gaps, want);
    });
}

test('the built task\'s one gap is R4 missing evidence', () => {
    const t = threadOf(built(), STAMP);
    assert.deepEqual(t.reqs.filter((r) => r.gaps.length).map((r) => [r.id, r.gaps]), [['R4', ['evidence']]]);
});

test('gapsOf of no thread is 0', () => {
    assert.equal(gapsOf(null), 0);
});
```

2. Run it and watch it fail (`gapsOf` is not exported, and the built case's `summaryOf` gaps differ):

```
node --test tests/thread-gap-agree.test.js
```

3. Write the implementation. In `lib/thread.js`, replace the header comment's last two lines (:8-9) with:

```js
// `summaryOf` is the half the task table needs on every row: the ledger's
// n/m, and the same 缺 n the panel shows (`gapsOf`), which reads git.
```

4. In `lib/thread.js`, replace `summaryOf` (:116-137, its comment included) with:

```js
// The task table's n/m and 缺 n: tasks the ledger marks complete over tasks
// the plan has, and gapsOf of the task's thread — the count the detail panel
// shows (station-ui/src/v3/pm/Detail.tsx:113), so the two never disagree.
// Null before there is a plan. Throws where threadOf throws (git cannot run).
function summaryOf(root, stamp) {
    const src = sourcesOf(root, stamp);
    if (!src.plans.length) return null;
    let planDone = 0;
    let planTotal = 0;
    for (const p of src.plans) {
        const ns = new Set(p.tasks.map((t) => t.n));
        planTotal += ns.size;
        planDone += new Set(p.done.map((c) => c.n).filter((n) => ns.has(n))).size;
    }
    return { planDone, planTotal, gaps: gapsOf(threadFrom(root, stamp, src)) };
}

// 缺 n: a spec with no R ids is one gap, else every R missing a task, a
// commit or evidence. 0 for no thread.
function gapsOf(thread) {
    if (!thread) return 0;
    if (thread.state === 'no-ids') return 1;
    return (Array.isArray(thread.reqs) ? thread.reqs : []).filter((r) => Array.isArray(r.gaps) && r.gaps.length > 0).length;
}
```

5. In `lib/thread.js`, replace the first two lines of `threadOf`'s body (:244-245, the `function threadOf(root, stamp) {` line and `const src = sourcesOf(root, stamp);`) with the lines below. The rest of the body stays as it is and becomes `threadFrom`'s:

```js
function threadOf(root, stamp) {
    return threadFrom(root, stamp, sourcesOf(root, stamp));
}

// threadOf over sources already read, so summaryOf reads the disk once.
function threadFrom(root, stamp, src) {
```

6. In `lib/thread.js`, replace the last line (:304) with:

```js
module.exports = { threadOf, summaryOf, gapsOf };
```

7. In `tests/thread.test.js`, replace the four tests at :44-69 (from `test('summaryOf counts done tasks` through the split-plan test's closing `});`) with the code below. No commit is readable in these roots and no evidence file is laid, so R1, R2 and R4 each have a gap:

```js
test('summaryOf counts done tasks, and its gaps are the thread\'s R with a missing hop', () => {
  const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress([BOTH[0]]) });
  assert.deepEqual(summaryOf(root, STAMP), { planDone: 1, planTotal: 3, gaps: 3 });
});

test('summaryOf counts both tasks done; with no commit or evidence on disk every R is still a gap', () => {
  const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress(BOTH) });
  assert.deepEqual(summaryOf(root, STAMP), { planDone: 2, planTotal: 3, gaps: 3 });
});

test('summaryOf does not count the R behind a bare struck row', () => {
  const bare = coverageOf(fs.readFileSync(path.join(FIX, 'plan.md'), 'utf8')).filter((r) => r.id && r.struck === '');
  assert.equal(bare.length, 1);
  const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress(BOTH) });
  assert.equal(threadOf(root, STAMP).reqs.some((r) => r.id === bare[0].id), false);
  assert.equal(summaryOf(root, STAMP).gaps, 3);
});

test('summaryOf reads a split plan through its index, each group plan with its own ledger', () => {
  const root = lay({
    ...DEMO,
    'docs/plans/demo-index.md': 'index.md',
    [TASK_DIR + '/plan.md']: { text: 'docs/plans/demo-index.md — 3 tasks\n' },
    '.fankeel/build/demo/progress.md': progress(BOTH),
  });
  assert.deepEqual(summaryOf(root, STAMP), { planDone: 2, planTotal: 3, gaps: 3 });
});
```

8. Run both and watch them pass:

```
node --test tests/thread-gap-agree.test.js tests/thread.test.js
```

9. Commit:

```
git add lib/thread.js tests/thread.test.js tests/thread-gap-agree.test.js
git commit -m "fix: task table and detail share one gap count (station-124)"
```

## Task 2: project falls back to the folder name, rows carry updatedAt

A task with no `project` field showed an empty 專案 cell. Every such task then fell into one `''` group in the `/threads` filter and the spend median. After this task `projectOf(t)` is used in all three places. Each row also carries `updatedAt`, the same number `tasksIn` already sorts by (lib/station-v3-tasks.js:81). `taskRow` catches a `summaryOf` that throws, because Task 1 made `summaryOf` read git.

**Components:** none

**Files:**
- Modify: `lib/station-v3-tasks.js` — `folderOf`, `projectOf`; `taskRow` gains `updatedAt`, uses `projectOf` and catches a throwing summary; `spendFor` and `threadsOf` group by `projectOf`
- Test: `tests/station-v3-task-project.test.js`
- Test: `tests/station-v3-task-updated.test.js`
- Read: `scripts/station.js` — `serve({ configDir, port, idleMs, memoMs, open, clock })`, the `/station/v3/tasks` route at :987-991
- Read: `lib/registry.js` — `ensureLayout`, `writeSession`
- Read: `tests/tmp.js` — `tmp(prefix)`

**Interfaces:**
- Consumes: none (`summaryOf` is reached through `opts.thread` or the lazy require in `libOf`)
- Produces: in lib/station-v3-tasks.js, module-private `projectOf(t: { root: string, sessions: object[] }) → string` (the head session's `project`, else the root's last path segment), which Task 3 calls. Each `GET /station/v3/tasks` row gains `updatedAt: number` (ms since epoch, the newest session's update, 0 when none), and its `project` is `projectOf(t)`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. Create `tests/station-v3-task-project.test.js`:

```js
'use strict';
// station-121: a task with no `project` field is filed under its root's folder name — the row's
// 專案 cell, the /threads project filter and the spend median all group by it.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const registry = require('../lib/registry.js');
const tasks = require('../lib/station-v3-tasks.js');
const tmp = require('./tmp.js');

const CLOCK = Date.parse('2026-11-28T12:00:00.000Z');
const iso = (ms) => new Date(ms).toISOString();
const uuid = (i) => 'd5000000-0000-4000-8000-' + String(i).padStart(12, '0');
const ROUTE = ['survey', 'design', 'plan'];
const day = (input) => ({ day: '2026-11-28', stage: 'survey', tokens: { input, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } });
// Task `i`, started i hours before CLOCK, with no project field; down at plan, the route's last stage, is done.
const session = (i, over) => Object.assign({
    sessionId: uuid(i), task: '任務 ' + i, stage: 'plan', route: ROUTE, state: 'down', claims: [],
    started: iso(CLOCK - i * 3600e3), updated: iso(CLOCK - i * 3600e3 + 600e3), detail: { usd: 1, days: [day(100 * i)] },
}, over || {});
const bareStamp = (i) => iso(CLOCK - i * 3600e3).replace(/[-:]/g, '').slice(0, 15);
// One single-repo project per root: alpha holds a live task and a done one, beta one done task.
const model = () => ({ generatedAt: iso(CLOCK), registries: [
    { root: '/ws/alpha', sessions: [session(1, { state: 'live', stage: 'design' }), session(2)] },
    { root: 'F:\\ws\\beta', sessions: [session(3, { detail: { usd: 1, days: [day(9000)] } })] },
] });
const oneReq = { id: 'R1', text: '', components: [], tasks: [], gaps: [], more: { commits: 0, evidence: 0 }, commits: [], evidence: [] };
const stub = { summaryOf: () => null, threadOf: (root, stamp) => ({ stamp, state: 'ok', reqs: [oneReq] }) };

test('a row with no project field reads its root\'s folder name, / or \\ separated', () => {
    const got = tasks.tasksOf(model(), {}, { thread: stub });
    assert.deepEqual(got.rows.map((r) => [r.stamp, r.project]), [[bareStamp(1), 'alpha'], [bareStamp(2), 'alpha'], [bareStamp(3), 'beta']]);
});

test('a row keeps its own project field when it has one', () => {
    const m = model();
    m.registries[0].sessions[0].project = 'named';
    assert.equal(tasks.tasksOf(m, {}, { thread: stub }).rows[0].project, 'named');
});

test('/threads filters by the folder name and labels each row with it', () => {
    const got = tasks.threadsOf(model(), { kind: 'req', project: 'beta' }, { thread: stub });
    assert.deepEqual(got.rows.map((r) => [r.stamp, r.project]), [[bareStamp(3), 'beta']]);
});

test('the spend median counts only the done tasks under the same folder name', () => {
    const root = tmp('fankeel-v3-project-');
    registry.ensureLayout(root);
    registry.writeSession(root, uuid(1), { active: true, task: '任務 1', stage: 'design', route: ROUTE,
        started: iso(CLOCK - 3600e3), claims: [], configDir: path.join(root, 'cfg') });
    const got = tasks.threadPayloadOf(root, uuid(1), { thread: stub, model: model() });
    // alpha's one done task spent 200 at survey; beta's 9000 is another project's.
    assert.deepEqual(got.spend.median, { survey: 200, design: 0, plan: 0 });
});
```

2. Create `tests/station-v3-task-updated.test.js`:

```js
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
```

3. Run them and watch them fail (`project` is `''`, `updatedAt` is missing, and the throwing summary escapes `tasksOf`):

```
node --test tests/station-v3-task-project.test.js tests/station-v3-task-updated.test.js
```

4. Write the implementation. In `lib/station-v3-tasks.js`, after the `libOf` line (:43), add:

```js
// station-121: a task with no `project` field is filed under its root's folder name, so the 專案
// cell, the /threads filter and the spend median group single-repo tasks as well.
const folderOf = (root) => str(root).split(/[\\/]+/).filter(Boolean).pop() || '';
const projectOf = (t) => str(t.sessions[0].project) || folderOf(t.root);
```

5. In `lib/station-v3-tasks.js`, replace `taskRow` (:129-148, its comment included) with:

```js
// One 任務 row (index 共用介面 `GET /station/v3/tasks`). plan n/m and 缺 n are summaryOf's, the same 缺 n
// the panel shows; a task it cannot read shows 0/0 and no gap. summaryOf reads git now, and git that cannot
// run throws: that row shows 0/0 this time and nothing is held, so the next poll reads it again.
// updatedAt is the ms tasksIn sorts by, for the table's 「在跑 N 分前」 (station-123).
function taskRow(t, lib, memo) {
    const head = t.sessions[0];
    let sum = null;
    try {
        sum = memoOf(memo, 'v3:summary|', t, () => lib.summaryOf(t.root, t.stamp));
    } catch (e) {
        sum = null;
    }
    return {
        stamp: t.stamp,
        title: str(head.task),
        project: projectOf(t),
        root: str(t.root),
        stage: str(head.stage),
        route: routeOf(head),
        state: stateOf(t.sessions),
        updatedAt: t.updatedAt,
        planDone: sum ? num(sum.planDone) : 0,
        planTotal: sum ? num(sum.planTotal) : 0,
        gaps: sum ? num(sum.gaps) : 0,
        tokens: t.sessions.reduce((n, s) => n + tokensOf(s), 0),
        sessions: t.sessions.map((s) => s.sessionId),
    };
}
```

6. In `lib/station-v3-tasks.js` `spendFor`, replace the two lines at :221-222 with:

```js
    const project = own ? projectOf(own) : null;
    const done = all.filter((t) => stateOf(t.sessions) === 'done' && projectOf(t) === project).map((t) => stageTokens(t.sessions));
```

7. In `lib/station-v3-tasks.js` `threadsOf`, replace the filter line at :325 with the first line below. Then replace the `rows.push(...)` line at :354 with the second line:

```js
    const all = tasksIn(model).filter((t) => !project || projectOf(t) === project);
            rows.push(Object.assign({ stamp: t.stamp, project: projectOf(t), title: str(head.task) }, items[j]));
```

8. Run them and watch them pass, then run the file whose shapes they sit beside:

```
node --test tests/station-v3-task-project.test.js tests/station-v3-task-updated.test.js tests/station-v3-tasks.test.js
```

9. Commit:

```
git add lib/station-v3-tasks.js tests/station-v3-task-project.test.js tests/station-v3-task-updated.test.js
git commit -m "fix: PM task rows fall back to the folder name and carry updatedAt (station-121, station-123)"
```

## Task 3: counts for the four tabs

The 專案, 需求, Commit and 證據 tabs show no number, because `/station/v3/tasks` sends none (station-ui/src/v3/pm/Shell.tsx:25). After this task `tasksOf` returns `counts`:
- `projects`: the number of distinct `projectOf` values over every task the station shows.
- `reqs`, `commits` and `evidence`: the number of rows `/station/v3/threads?kind=req|commit|evidence` gives once its cursors are walked to the end. That is `itemsOf` over each task's thread. Commits and evidence are therefore the capped lists `threadOf` returns, at most 20 per R (lib/thread.js:142).

Each task's three numbers are held in the memo under `v3:count|`, as its summary is.

**Components:** none

**Files:**
- Modify: `lib/station-v3-tasks.js` — `countsOf`, and `tasksOf` returns `counts`
- Modify: `tests/station-v3-tasks.test.js` — the MEMO_CAP test at :386-397 now sees three counts entries go in beside the three summaries
- Test: `tests/station-v3-tasks-counts.test.js`
- Read: `scripts/station.js` — `serve(...)`, the `/station/v3/tasks` route at :987-991
- Read: `lib/registry.js` — `ensureLayout`, `writeSession`
- Read: `tests/tmp.js` — `tmp(prefix)`

**Interfaces:**
- Consumes: `projectOf(t) → string` from Task 2, module-private in lib/station-v3-tasks.js
- Produces: `tasksOf(model, q, opts) → { rows, next, counts: { projects: number, reqs: number, commits: number, evidence: number } }`. These are the index's `counts`, keyed by the Shell.tsx tab ids. `GET /station/v3/tasks` returns the same object, because scripts/station.js:990 passes `tasksOf`'s result through unchanged.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/station-v3-tasks-counts.test.js`:

```js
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
```

2. Run it and watch it fail (`counts` is undefined):

```
node --test tests/station-v3-tasks-counts.test.js
```

3. Write the implementation. In `lib/station-v3-tasks.js`, directly above `tasksOf` (its comment at :150), add:

```js
// station-ui-33: the four tabs' counts (index 共用介面 `counts`), keyed by the tab ids
// station-ui/src/v3/pm/Shell.tsx uses. projects is the distinct projectOf over every task shown; reqs,
// commits and evidence are the rows /station/v3/threads gives for that kind, walked to the end — itemsOf
// over each task's thread, so commits and evidence are threadOf's capped lists. A finished task's three
// numbers are held under 'v3:count|' as its summary is; a thread git cannot read counts nothing this
// time and is held nowhere, so the next poll reads it again.
function countsOf(all, lib, memo) {
    const counts = { projects: new Set(all.map(projectOf)).size, reqs: 0, commits: 0, evidence: 0 };
    for (const t of all) {
        let n = null;
        try {
            n = memoOf(memo, 'v3:count|', t, () => {
                const thread = lib.threadOf(t.root, t.stamp);
                return { reqs: itemsOf(thread, 'req').length, commits: itemsOf(thread, 'commit').length, evidence: itemsOf(thread, 'evidence').length };
            });
        } catch (e) {
            n = null;
        }
        if (!n) continue;
        counts.reqs += n.reqs;
        counts.commits += n.commits;
        counts.evidence += n.evidence;
    }
    return counts;
}
```

4. In `lib/station-v3-tasks.js` `tasksOf`, replace its `return { ... };` (:164-167) with the code below. `rows` is built first, so the page's summaries go into the memo before the counts do:

```js
    return {
        rows: page.map((t) => taskRow(t, lib, memo)),
        next: start + limit < all.length && page.length ? cursorOf(page[page.length - 1]) : null,
        counts: countsOf(all, lib, memo),
    };
```

5. In `tests/station-v3-tasks.test.js`, replace the MEMO_CAP test (:386-397) with:

```js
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
```

6. Run them and watch them pass:

```
node --test tests/station-v3-tasks-counts.test.js tests/station-v3-tasks.test.js
```

7. Commit:

```
git add lib/station-v3-tasks.js tests/station-v3-tasks.test.js tests/station-v3-tasks-counts.test.js
git commit -m "feat: /station/v3/tasks answers counts for the four PM tabs (station-ui-33)"
```

## Coverage

| promise | task |
|---|---|
| station-121 「任務表專案欄｜單 repo 空白」 and station-123 「PM 任務表｜列沒有時間」: both change the same function, lib/station-v3-tasks.js:137. | Task 2 |
| The project cell falls back to the folder name. | Task 2 |
| Each row carries `updatedAt`. | Task 2 |
| station-124 「PM 任務表｜缺數和詳情不同」: lib/thread.js:133 and :286 count missing items two ways. One count serves both. | Task 1 |
| station-ui-33 「PM shell 四個分頁｜沒有數量」, data half: the lib/station-v3-tasks.js response gains a `counts` field. | Task 3 |
| station-119 「v3 卡片端點｜blocks 沒測」: tests/station-v3-card.test.js:562 tests only `cardOf`. | struck — group G1's (2026-11-29-todo-patrol-g1-card.md) |
| station-120 「變更圖｜fk 分支新提交不更新」: the cache key at lib/station-v3-card.js:438 does not include the fk branch ref. | struck — group G1's (2026-11-29-todo-patrol-g1-card.md) |
| entries closed: every entry in §6–§12 is closed by `record.js write` at land | struck — done at land for station-121, -123, -124 and station-ui-33 data, not by a task (index line 46) |
