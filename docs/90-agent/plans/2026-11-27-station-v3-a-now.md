---
status: design-intent
task: task-20261127T011637
---

# Station v3 group A — now and sessions payloads Implementation Plan

**Goal:** `lib/station-v3.js` turns the server's shared model into the `/v3` home payload (`nowOf`) and the paged task list (`sessionsOf`), with the `Row` and `GateSummary` shapes the other groups read.
**Architecture:** Pure functions over the object `gather()` returns (scripts/station.js:566 `sharedModel()`, which reuses `rowMemo`). One walk of the model's registries, with `station.js`'s hidden-project rule (`hiddenPkeys`, `pkeyOf`), builds one small `Row` per session. `nowOf` adds the waiting gates, 30 days of spend from each row's `detail.days`, and the quota from `station.accountQuota`. Nothing here touches disk except `accountQuota`, and no page gets the full model.
**Tech Stack:** Node >= 22.13 (package.json `engines`), CommonJS, `node:test` + `node:assert/strict`, no dependencies.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** cb1e47a67

Index: [2026-11-27-station-v3-index.md](2026-11-27-station-v3-index.md), row `A now`. Shapes are copied from its `## 共用介面`: `Row`, `GateSummary`, `NowPayload`, `SessionsPage`, `nowOf`, `sessionsOf`.

## Global Constraints

- Node `>=22.13` (package.json `engines.node`). package.json has no `dependencies` or `devDependencies`. Add none.
- Tests: `npm test` runs `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`. The fast suite is `test:fast`, the same with `--test-skip-pattern=@slow`. An implementer runs only `node --test tests/station-v3-now.test.js`.
- Test files are CommonJS with `'use strict'`, `require('node:test')`, `require('node:assert/strict')`, and temp dirs from `tests/tmp.js` (`tmp('<prefix>')`), as tests/station-gather-cache.test.js:8-15 does. Never use the system temp directly.
- Library style follows lib/station.js: `'use strict'`, 4-space indent, single quotes, a comment above each function saying why.
- `lib/station.js` is not owned by any group. Do not modify it. Use only its exports (lib/station.js:1617): `hiddenPkeys`, `pkeyOf`, `accountQuota`.
- The payload shapes are exactly those in the index's `## 共用介面`. A key that is added, renamed or missing breaks groups B, C, D, F and G.
- The design's budget is a home payload of ≤ 50 KB with 987 sessions (design `## What proves it done`, design-2.md `budget:`).
- A hidden project (`station.hide: true`) is in no row, count or total (lib/station.js:921-941).

## Risks

- `station.accountQuota(model)` reads limits files under each root (lib/station.js:1155, lib/quota.js:284). A test model whose root is an empty `tmp()` directory has to give `accounts: []` and not throw. This would hit Task 2. Before writing `nowOf`, Task 2 runs `node -e "const s=require('./lib/station.js');console.log(s.accountQuota({generatedAt:new Date().toISOString(),registries:[{root:require('./tests/tmp.js')('q-'),gone:false,sessions:[],profiles:{},list:null}]}).accounts)"` and expects `[]`.
- `Row.flags.ask` uses the entry hooks/inject.js:117 writes, `{ active: true, stage: 'ask', class: 'ask', task: '' }`. A row has no `class`, so the test is `task === '' && stage === 'ask'`. This would hit Task 1, which checks the hooks/inject.js:117 comment first.
- `Row.flags.stuck` is the away mark `stuck` (`awayFieldsOf`, lib/station.js:475-486, unseen stuck records). It is not a "quiet for 10 minutes" timer. Task 1 checks the gather row carries `stuck` through `...awayFieldsOf(data)` (lib/station.js:799).
- `GateSummary.root` is the row's root (`sessionsIn` copies the registry root onto each row). Group E1's `postAnswer` posts it with the id, so a gate built from a row without `root` would answer nowhere. Task 1's test asserts it on the full and the bare gate.
- `GateSummary.plain` and `basis` come from `row.gate`, which gather sets only when a detail was read (lib/station.js:819). A waiting session with no detail gives `plain: null, basis: []`. Group C's `gateOf` is the full read. This would hit Task 1, and its test asserts the bare case.

## Task 1: Row, GateSummary and sessionsOf

**Files:**
- Modify: `lib/station-v3.js` — new file: the session walk, `rowOf`, `gateSummaryOf`, `sessionsOf`
- Read: `lib/station.js` — `hiddenPkeys`, `pkeyOf` (:930, :975, exported :1617); gather's row fields `gateAt`, `pending`, `gate`, `claims`, `stuck`, `cost`, `agentCost`, `ended`, `updated` (:722-825)
- Read: `lib/replay.js` — the `kind: 'gate'` event, `{ t, askedAt, qs: [{ q, a, labels }] }` (:127-136)
- Read: `lib/gatereport.js` — `read()` returns `{ stage, path, text, gate, parts }` (:462-502)
- Read: `hooks/inject.js` — the ask-only entry, `stage: 'ask'`, `task: ''` (:117)
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/station-v3-now.test.js`

**Interfaces:**
- Consumes: `station.hiddenPkeys(model) → Set<string>`, `station.pkeyOf(registry, session) → string` from `lib/station.js`
- Produces: `sessionsOf(model: object, q: { cursor?: string, limit?: number|string, q?: string, state?: 'all'|'live'|'stale'|'down' }, nowMs: number) → SessionsPage` (`waitedMs` measured from `nowMs`; a non-finite `nowMs` falls back to `clockOf(model)`, as `nowOf` does; group D passes its 15 s-floored `nowMs`, group C passes `tickOf(opts)`), `rowOf(s: object, nowMs: number, clashed: Set<string>) → Row`, `gateSummaryOf(s: object) → GateSummary|null`, `sessionsIn(model) → object[]` (gather rows each with `root`), `clashesOf(flat: object[]) → Set<string>`, `isWaiting(s) → boolean`, `usdOf(s) → number|null`, `countsOf(rows: Row[]) → { all, live, stale, down }`, `newestFirst(a: Row, b: Row) → number`, `round2(n) → number`, `toMs(t) → number`, `fin(n) → number|null`, all exported from `lib/station-v3.js`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/station-v3-now.test.js`, write:

```js
'use strict';
// lib/station-v3.js (docs/90-agent/plans/2026-11-27-station-v3-design.md §1):
// the Row and GateSummary shapes of 2026-11-27-station-v3-index.md 共用介面,
// sessionsOf's paging, search and state filter, and nowOf's home payload.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const detail = require('../lib/detail.js');
const v3 = require('../lib/station-v3.js');
const tmp = require('./tmp.js');

const NOW = Date.UTC(2026, 10, 27, 4, 0, 0);
const MIN = 60e3;
const DAY = 864e5;
const id = (n) => String(n).padStart(8, '0') + '-0000-4000-8000-000000000000';
// The local day `n` days before NOW, noon-based as lib/station.js seriesOf counts them.
const dayAgo = (n) => { const a = new Date(NOW); return detail.dayOf(new Date(a.getFullYear(), a.getMonth(), a.getDate() - n, 12).getTime()); };

// A gather() row (lib/station.js:722) carrying only what station-v3 reads.
function sess(n, o) {
    return Object.assign({
        sessionId: id(n), task: 'task ' + n, project: 'fankeel', stage: 'build', route: ['plan', 'build', 'verify'],
        state: 'live', updated: NOW - n * MIN, started: new Date(NOW - 3600e3).toISOString(), ended: null,
        cost: null, agentCost: null, gateAt: null, pending: null, gate: null, next: null,
        claims: [], stuck: [], detail: null,
    }, o);
}

function model(sessions, o) {
    o = o || {};
    const root = o.root || tmp('fankeel-v3-now-');
    return {
        generatedAt: new Date(NOW).toISOString(), configDir: '', machineProfile: o.machineProfile || { values: {} },
        registries: [{ root, gone: false, sessions, profiles: o.profiles || {}, list: null }],
    };
}

const bySid = (rows) => Object.fromEntries(rows.map((r) => [r.sid8, r]));

test('rowOf: the Row shape, usd from both priced halves, null when neither', () => {
    const m = model([
        sess(1, { cost: { usd: 1.25, priced: ['opus'] }, agentCost: { usd: 0.5, priced: ['sonnet'] } }),
        sess(2, { cost: { usd: 0, priced: [] } }),
        sess(3, { task: '', stage: 'init', route: [] }),
    ]);
    const r = bySid(v3.sessionsOf(m, {}).rows);
    assert.deepEqual(Object.keys(r['00000001']).sort(), ['endedAt', 'flags', 'id', 'lastAnswer', 'project', 'root', 'route', 'sid8', 'stage', 'state', 'task', 'updatedAt', 'usd', 'waitedMs']);
    assert.equal(r['00000001'].id, id(1));
    assert.equal(r['00000001'].usd, 1.75);
    assert.equal(r['00000002'].usd, null);
    assert.equal(r['00000003'].stage, '初始化中');
    assert.deepEqual(r['00000001'].flags, { stuck: false, clash: false, gate: false, ask: false });
    assert.equal(r['00000001'].updatedAt, NOW - MIN);
    assert.equal(r['00000001'].endedAt, null);
    assert.equal(r['00000001'].lastAnswer, null);
});

test('rowOf: flags for stuck, a claim two live rows share, a waiting gate, an ask-only entry', () => {
    const m = model([
        sess(1, { claims: ['lib/a.js', 'lib/b.js'] }),
        sess(2, { claims: ['lib/a.js'] }),
        sess(3, { claims: ['lib/a.js'], state: 'stale' }),
        sess(4, { stuck: [{ why: 'push refused', run: null }] }),
        sess(5, { gateAt: NOW - 41 * MIN }),
        sess(6, { task: '', stage: 'ask', route: [] }),
        sess(7, { gateAt: NOW - 5 * MIN, state: 'down', ended: { at: new Date(NOW - 2 * MIN).toISOString() } }),
    ]);
    const r = bySid(v3.sessionsOf(m, {}).rows);
    assert.equal(r['00000001'].flags.clash, true);
    assert.equal(r['00000002'].flags.clash, true);
    assert.equal(r['00000003'].flags.clash, false, 'a stale row does not clash');
    assert.equal(r['00000004'].flags.stuck, true);
    assert.equal(r['00000005'].flags.gate, true);
    assert.equal(r['00000005'].waitedMs, 41 * MIN);
    assert.equal(r['00000006'].flags.ask, true);
    assert.equal(r['00000007'].flags.gate, false, 'a down row keeps a leftover gateAt');
    assert.equal(r['00000007'].waitedMs, null);
    assert.equal(r['00000007'].endedAt, NOW - 2 * MIN);
});

test('sessionsOf: waitedMs follows nowMs, the model clock when nowMs is missing', () => {
    const m = model([sess(1, { gateAt: NOW - 41 * MIN })]);
    assert.equal(v3.sessionsOf(m, {}, NOW + 4 * MIN).rows[0].waitedMs, 45 * MIN, 'measured from nowMs');
    assert.equal(v3.sessionsOf(m, {}, NOW + 19 * MIN).rows[0].waitedMs, 60 * MIN, 'a later tick waits longer');
    assert.equal(v3.sessionsOf(m, {}).rows[0].waitedMs, 41 * MIN, 'no nowMs: generatedAt');
    assert.equal(v3.sessionsOf(m, {}, NaN).rows[0].waitedMs, 41 * MIN, 'a non-finite nowMs: generatedAt');
});

test('gateSummaryOf: question, options with recommended, plain, basis, last answer', () => {
    const s = Object.assign(sess(1, {
        gateAt: NOW - 10 * MIN, stage: 'design', next: '看完 spec 再決定進 plan',
        pending: { at: NOW - 10 * MIN, until: NOW + 3600e3, questions: [{ header: 'Design→Plan', question: '照 spec 進 plan？', options: [
            { label: 'Go to Plan (Recommended)', description: '收下 spec' }, { label: 'Stay in Design' }] }] },
        gate: { stage: 'design', path: '.fankeel/build/task-1/design.md', gate: { plain: { done: 'd', result: 'r', decide: 'c', risk: 'k' }, next: 'from block' },
            parts: { spec: '`docs/90-agent/plans/x-design.md`', mockup: { path: '.fankeel/build/x/mockup.html' } } },
        detail: { events: [
            { t: NOW - 90 * MIN, kind: 'gate', askedAt: NOW - 95 * MIN, qs: [{ q: 'Survey？', a: 'Go to Design', labels: ['Go to Design'] }] },
            { t: NOW - 80 * MIN, kind: 'stage', stage: 'design' },
        ] },
    }), { root: 'R' });
    assert.deepEqual(v3.gateSummaryOf(s), {
        id: id(1), sid8: '00000001', root: 'R', task: 'task 1', stage: 'design', next: 'from block',
        header: 'Design→Plan', question: '照 spec 進 plan？',
        options: [
            { label: 'Go to Plan (Recommended)', description: '收下 spec', recommended: true },
            { label: 'Stay in Design', description: '', recommended: false },
        ],
        plain: { done: 'd', result: 'r', decide: 'c', risk: 'k' }, askedAt: NOW - 10 * MIN,
        basis: [
            { label: '報告', path: '.fankeel/build/task-1/design.md' },
            { label: 'spec', path: 'docs/90-agent/plans/x-design.md' },
            { label: 'mockup', path: '.fankeel/build/x/mockup.html' },
        ],
        lastAnswer: { text: 'Go to Design', at: NOW - 90 * MIN },
    });
    assert.equal(v3.gateSummaryOf(sess(2)), null);
    const bare = v3.gateSummaryOf(Object.assign(sess(3, { gateAt: NOW - MIN }), { root: 'F:/other' }));
    assert.equal(bare.root, 'F:/other', 'root from the row, for postAnswer');
    assert.equal(bare.question, '');
    assert.equal(bare.header, '');
    assert.equal(bare.next, null);
    assert.deepEqual(bare.options, []);
    assert.equal(bare.plain, null);
    assert.deepEqual(bare.basis, []);
    assert.equal(bare.lastAnswer, null);
});

test('sessionsOf: 50 a page newest first, the cursor chains, limit capped at 100', () => {
    const m = model(Array.from({ length: 120 }, (_, i) => sess(i + 1, { state: 'down' })));
    const p1 = v3.sessionsOf(m, {});
    assert.equal(p1.rows.length, 50);
    assert.equal(p1.total, 120);
    assert.deepEqual(p1.counts, { all: 120, live: 0, stale: 0, down: 120 });
    assert.equal(p1.rows[0].sid8, '00000001');
    const p2 = v3.sessionsOf(m, { cursor: p1.next });
    assert.equal(p2.rows[0].sid8, '00000051');
    const p3 = v3.sessionsOf(m, { cursor: p2.next });
    assert.equal(p3.rows.length, 20);
    assert.equal(p3.next, null);
    assert.equal(v3.sessionsOf(m, { limit: 500 }).rows.length, 100);
    assert.equal(v3.sessionsOf(m, { limit: '10' }).rows.length, 10);
    assert.equal(v3.sessionsOf(m, { limit: 'x' }).rows.length, 50);
    assert.equal(v3.sessionsOf(m, { cursor: 'not-a-cursor' }).rows[0].sid8, '00000001');
});

test('sessionsOf: state filter, search over task, id and project, a hidden project left out', () => {
    const root = tmp('fankeel-v3-now-');
    const m = model([
        sess(1, { task: 'Station 前端重新設計' }),
        sess(2, { state: 'stale', project: 'Medical' }),
        sess(3, { state: 'down' }),
        sess(4, { project: 'secret', task: 'hidden one' }),
    ], { root, profiles: { [path.join(root, 'secret')]: { values: { 'station.hide': true } } } });
    assert.deepEqual(v3.sessionsOf(m, { state: 'stale' }).rows.map((r) => r.sid8), ['00000002']);
    assert.deepEqual(v3.sessionsOf(m, { q: 'station' }).rows.map((r) => r.sid8), ['00000001']);
    assert.deepEqual(v3.sessionsOf(m, { q: 'medical' }).rows.map((r) => r.sid8), ['00000002']);
    assert.deepEqual(v3.sessionsOf(m, { q: '00000003' }).rows.map((r) => r.sid8), ['00000003']);
    const all = v3.sessionsOf(m, { state: 'all' });
    assert.equal(all.total, 3);
    assert.deepEqual(all.counts, { all: 3, live: 1, stale: 1, down: 1 });
    assert.equal(v3.sessionsOf(m, { q: 'hidden' }).total, 0);
});
```

2. Run it and watch it fail.

```
node --test tests/station-v3-now.test.js
```

Expected: `Cannot find module '../lib/station-v3.js'`.

3. Write the implementation.

In `lib/station-v3.js`, write:

```js
'use strict';
// Station v3 data (docs/90-agent/plans/2026-11-27-station-v3-design.md §1):
// the small payloads the /v3 pages read, built from the server's shared model
// (scripts/station.js sharedModel, gather() with rowMemo). No page gets the
// full model. The shapes are 2026-11-27-station-v3-index.md's 共用介面:
// change one here and groups B, C, D, F and G read the wrong thing.
const station = require('./station.js');

// lib/station.js INIT_LABEL: an entry a `/fankeel` prompt wrote and nothing has started yet.
const INIT_LABEL = '初始化中';
const LIMIT = 50;
const LIMIT_MAX = 100;
const STATES = ['live', 'stale', 'down'];
// lib/station.js bareLabel's suffix: option one carries it when it is the recommendation.
const RECOMMENDED = /[(（]\s*(?:Recommended|建議)\s*[)）]\s*$/i;

const toMs = (t) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
const fin = (n) => (Number.isFinite(n) ? n : null);
const str = (v) => (typeof v === 'string' ? v : '');
const round2 = (n) => Math.round(n * 100) / 100;
// The model's own clock, so two requests inside one shared model build one body (group D's ETag).
const clockOf = (model) => fin(Date.parse(model && model.generatedAt)) ?? Date.now();

// Every session the page may show, each carrying the root it came from:
// lib/station.js flatten's rule (hiddenPkeys, pkeyOf), which that file does
// not export. A hidden project is in no row, count or total.
function sessionsIn(model) {
    const hidden = station.hiddenPkeys(model);
    const out = [];
    for (const r of (model && model.registries) || []) {
        for (const s of r.sessions || []) {
            if (hidden.has(station.pkeyOf(r, s))) continue;
            out.push(Object.assign({ root: r.root }, s));
        }
    }
    return out;
}

// A question still out: `gateAt` (hooks/gate.js) on a session that is not
// down. A down session's `gateAt` is a leftover (lib/station.js segmentsFor).
const isWaiting = (s) => Boolean(s) && Number.isFinite(s.gateAt) && s.state !== 'down';

// The ids of live sessions that claim a file another live session claims
// (station-ui Now.tsx clashesOf): the 衝突 mark on a 在跑 row.
function clashesOf(flat) {
    const by = new Map();
    for (const s of flat) {
        if (s.state !== 'live') continue;
        for (const f of new Set(Array.isArray(s.claims) ? s.claims : [])) {
            if (!by.has(f)) by.set(f, []);
            by.get(f).push(s.sessionId);
        }
    }
    const out = new Set();
    for (const ids of by.values()) if (ids.length > 1) for (const x of ids) out.add(x);
    return out;
}

// The parent's and its agents' priced spend added, as serialize's usd +
// agentUsd. null when neither side has a priced model, so the page prints —
// rather than $0.00 for a session the price table does not know.
function usdOf(s) {
    const own = s.cost && Array.isArray(s.cost.priced) && s.cost.priced.length ? s.cost.usd : null;
    const theirs = s.agentCost && Array.isArray(s.agentCost.priced) && s.agentCost.priced.length ? s.agentCost.usd : null;
    return own === null && theirs === null ? null : round2((own || 0) + (theirs || 0));
}

// The newest answered gate question in the detail's replay (lib/replay.js
// `kind: 'gate'`). null without a detail or with no answer in it.
function lastAnswerOf(s) {
    const events = s.detail && Array.isArray(s.detail.events) ? s.detail.events : [];
    for (let i = events.length - 1; i >= 0; i--) {
        const e = events[i];
        if (!e || e.kind !== 'gate' || !Array.isArray(e.qs)) continue;
        for (let j = e.qs.length - 1; j >= 0; j--) {
            const a = e.qs[j] && e.qs[j].a;
            if (typeof a === 'string' && a) return { text: a, at: fin(e.t) ?? fin(e.askedAt) ?? 0 };
        }
    }
    return null;
}

// One session as every v3 list draws it (共用介面 `Row`). `ask` is the entry
// hooks/inject.js:117 writes for a prompt that only asked: no task, stage `ask`.
function rowOf(s, nowMs, clashed) {
    const updatedAt = fin(toMs(s.updated)) ?? fin(toMs(s.started)) ?? 0;
    const waiting = isWaiting(s);
    const endedAt = s.ended && typeof s.ended === 'object' ? fin(toMs(s.ended.at)) : null;
    const last = lastAnswerOf(s);
    const task = str(s.task);
    return {
        id: s.sessionId,
        sid8: String(s.sessionId).slice(0, 8),
        root: str(s.root),
        project: str(s.project),
        task,
        state: STATES.includes(s.state) ? s.state : 'down',
        stage: s.stage === 'init' && !task ? INIT_LABEL : (str(s.stage) || null),
        route: Array.isArray(s.route) ? s.route.filter((x) => typeof x === 'string') : [],
        usd: usdOf(s),
        waitedMs: waiting ? Math.max(0, nowMs - s.gateAt) : null,
        endedAt: s.state === 'down' ? (endedAt ?? updatedAt) : null,
        updatedAt,
        flags: {
            stuck: Array.isArray(s.stuck) && s.stuck.length > 0,
            clash: Boolean(clashed && clashed.has(s.sessionId)),
            gate: waiting,
            ask: !task && s.stage === 'ask',
        },
        lastAnswer: last ? last.text : null,
    };
}

// A waiting gate in full (共用介面 `GateSummary`): the first question the
// gate handed the station (`pending`, lib/handoff.js readPending), the plain
// lines and basis from the stage's report (`gate`, lib/gatereport.js read,
// present only with a detail), and the last answer. `root` is the row's, so
// group E1's postAnswer posts { id, root }. null when nothing waits.
function gateSummaryOf(s) {
    if (!isWaiting(s)) return null;
    const qs = s.pending && Array.isArray(s.pending.questions) ? s.pending.questions : [];
    const q = qs[0] && typeof qs[0] === 'object' ? qs[0] : null;
    const report = s.gate && typeof s.gate === 'object' && !s.gate.error ? s.gate : null;
    const block = report && report.gate && typeof report.gate === 'object' ? report.gate : null;
    const p = block && block.plain && typeof block.plain === 'object' ? block.plain : null;
    const parts = (report && report.parts) || {};
    const basis = [];
    if (report && typeof report.path === 'string' && report.path) basis.push({ label: '報告', path: report.path });
    const spec = str(parts.spec).replace(/`/g, '').trim();
    if (spec && !/\s/.test(spec)) basis.push({ label: 'spec', path: spec });
    if (typeof parts.planPath === 'string' && parts.planPath) basis.push({ label: '計畫', path: parts.planPath });
    if (parts.mockup && typeof parts.mockup.path === 'string') basis.push({ label: 'mockup', path: parts.mockup.path });
    return {
        id: s.sessionId,
        sid8: String(s.sessionId).slice(0, 8),
        root: str(s.root),
        task: str(s.task),
        stage: str(s.stage),
        next: (block && typeof block.next === 'string' && block.next) || (typeof s.next === 'string' && s.next) || null,
        header: q ? str(q.header) : '',
        question: q ? str(q.question) : '',
        options: (q && Array.isArray(q.options) ? q.options : [])
            .filter((o) => o && typeof o.label === 'string')
            .map((o) => ({ label: o.label, description: str(o.description), recommended: RECOMMENDED.test(o.label) })),
        plain: p ? { done: str(p.done), result: str(p.result), decide: str(p.decide), risk: str(p.risk) } : null,
        askedAt: s.gateAt,
        basis,
        lastAnswer: lastAnswerOf(s),
    };
}

function countsOf(rows) {
    const c = { all: rows.length, live: 0, stale: 0, down: 0 };
    for (const r of rows) if (STATES.includes(r.state)) c[r.state]++;
    return c;
}

// Newest `updatedAt` first, the id breaking a tie, so a cursor has one place to resume.
const newestFirst = (a, b) => b.updatedAt - a.updatedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// The opaque `next`: the last row's sort key. A page resumes strictly after
// it, so a session that moves between two requests is not shown twice.
const cursorOf = (r) => Buffer.from(r.updatedAt + ':' + r.id, 'utf8').toString('base64url');
function afterOf(cursor) {
    if (typeof cursor !== 'string' || !cursor) return null;
    const text = Buffer.from(cursor, 'base64url').toString('utf8');
    const at = text.indexOf(':');
    const updatedAt = Number(text.slice(0, at));
    return at > 0 && Number.isFinite(updatedAt) && text.length > at + 1 ? { updatedAt, id: text.slice(at + 1) } : null;
}

function limitOf(v) {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= 1 ? Math.min(LIMIT_MAX, n) : LIMIT;
}

// The task list (共用介面 `sessionsOf`): every session, `limit` a page (50,
// at most 100), newest first, filtered by `state` and by `q` over the task
// name, the session id and the project. `counts` is over every session, the
// tabs' numbers. `total` is over the filtered ones. `waitedMs` is measured
// from `nowMs` (group D's 15 s tick, group C's tickOf), the model's own clock
// when the caller gives none, as nowOf does.
function sessionsOf(model, q, nowMs) {
    q = q || {};
    const t = Number.isFinite(nowMs) ? nowMs : clockOf(model);
    const flat = sessionsIn(model);
    const clashed = clashesOf(flat);
    const all = flat.map((s) => rowOf(s, t, clashed));
    const state = STATES.includes(q.state) ? q.state : 'all';
    const needle = typeof q.q === 'string' ? q.q.trim().toLowerCase() : '';
    const hit = all.filter((r) => (state === 'all' || r.state === state)
        && (!needle || [r.task, r.id, r.project].some((t) => t.toLowerCase().includes(needle))));
    hit.sort(newestFirst);
    const limit = limitOf(q.limit);
    const after = afterOf(q.cursor);
    let start = 0;
    if (after) {
        start = hit.findIndex((r) => newestFirst(r, after) > 0);
        if (start < 0) start = hit.length;
    }
    const rows = hit.slice(start, start + limit);
    return {
        rows,
        next: start + limit < hit.length && rows.length ? cursorOf(rows[rows.length - 1]) : null,
        total: hit.length,
        counts: countsOf(all),
    };
}

module.exports = {
    sessionsOf, rowOf, gateSummaryOf, sessionsIn, clashesOf, isWaiting, usdOf, countsOf, newestFirst,
    round2, toMs, fin, clockOf, INIT_LABEL,
};
```

4. Run it and watch it pass.

```
node --test tests/station-v3-now.test.js
```

Expected: 6 tests pass.

5. Commit: `git add lib/station-v3.js tests/station-v3-now.test.js`, `git commit -m "feat: station v3 Row, GateSummary and paged sessions"`.

## Task 2: nowOf, the home payload

**Files:**
- Modify: `lib/station-v3.js` — `nowOf`, spend by day, quota rows, landed today, stopped; exports
- Read: `lib/station.js` — `accountQuota(model) → { accounts, bySession }` (:1155-1178); `keptDays` (:1001) and `seriesOf` (:1188) for the day rule copied here
- Read: `lib/detail.js` — `dayOf(ms) → 'YYYY-MM-DD'` local (exported); the day row `{ day, model, cost: Record<Kind, number>|null, usd }` (:666-687)
- Read: `lib/quota.js` — an account's `windows: [{ start, end, steps: [{ from, to, v }] }]` and `forecast: { at, pct, resets, out }|null` (:233-261, :284-295)
- Read: `station-ui/src/components/Now.tsx` — `namesOf` and `quotaOf` (:96-115), the same reading of `station.accounts` and the open 5h window
- Test: `tests/station-v3-now.test.js`

**Interfaces:**
- Consumes: `sessionsIn`, `clashesOf`, `rowOf`, `gateSummaryOf`, `isWaiting`, `usdOf`, `countsOf`, `newestFirst`, `round2`, `toMs`, `fin`, `clockOf` from Task 1's `lib/station-v3.js`; `station.accountQuota(model) → { accounts: object[] }` from `lib/station.js`; `detail.dayOf(ms: number) → string` from `lib/detail.js`
- Produces: `nowOf(model: object, nowMs: number) → NowPayload`, `quotaRowsOf(accounts: object[], names: Record<string, string>, nowMs: number) → NowPayload['quota']`, `namesOf(model: object) → Record<string, string>`, exported from `lib/station-v3.js`. `NowPayload.quota[].w5.pct` and `w7.pct` are percent **used** (lib/quota.js `v` and `forecast.pct`), not left.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests.

In `tests/station-v3-now.test.js`, append:

```js
test('nowOf: waiting longest first, running live rows only, five recent ended, counts over all', () => {
    const list = [
        sess(1, { gateAt: NOW - 5 * MIN }),
        sess(2, { gateAt: NOW - 50 * MIN, state: 'stale' }),
        sess(3), sess(4), sess(5, { state: 'stale' }),
        ...Array.from({ length: 7 }, (_, i) => sess(10 + i, { state: 'down', ended: { at: new Date(NOW - (10 + i) * MIN).toISOString() } })),
    ];
    const p = v3.nowOf(model(list), NOW);
    assert.equal(p.at, NOW);
    assert.deepEqual(p.waiting.map((g) => g.sid8), ['00000002', '00000001']);
    assert.deepEqual(p.running.map((r) => r.sid8), ['00000003', '00000004']);
    assert.deepEqual(p.recent.map((r) => r.sid8), ['00000010', '00000011', '00000012', '00000013', '00000014']);
    assert.deepEqual(p.counts, { all: 12, live: 3, stale: 2, down: 7 });
    // oldestMs is idle ms, nowMs minus the oldest stale row's last update, not a timestamp.
    assert.deepEqual(p.stopped, { n: 1, oldestId: id(5), oldestMs: 5 * MIN });
    assert.equal(v3.nowOf(model(list), NOW + MIN).stopped.oldestMs, 6 * MIN, 'measured from nowMs');
    assert.deepEqual(Object.keys(p).sort(), ['at', 'counts', 'landedToday', 'quota', 'recent', 'running', 'spend', 'stopped', 'waiting']);
});

test('nowOf: 30 days of spend oldest first, by kind and model, today, week and total', () => {
    const cost = (input, output) => ({ input, output, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 });
    const list = [
        sess(1, { detail: { days: [
            { day: dayAgo(0), model: 'claude-opus-4', cost: cost(1, 2), usd: 3 },
            { day: dayAgo(3), model: 'claude-sonnet-4', cost: cost(0.5, 0.5), usd: 1 },
            { day: dayAgo(10), model: 'claude-opus-4', cost: cost(2, 0), usd: 2 },
            { day: dayAgo(40), model: 'claude-opus-4', cost: cost(9, 0), usd: 9 },
            { day: dayAgo(0), model: 'x', cost: null, usd: null },
        ] } }),
        // A cache from before `days`: spent whole on the day it started (lib/station.js keptDays).
        sess(2, { detail: { usd: 4, model: 'claude-haiku-4' }, started: new Date(new Date(NOW).setHours(9, 0, 0, 0)).toISOString() }),
    ];
    const p = v3.nowOf(model(list), NOW);
    assert.equal(p.spend.days.length, 30);
    assert.ok(p.spend.days.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.day)), 'days[].day is local YYYY-MM-DD');
    assert.equal(p.spend.days[0].day, dayAgo(29));
    assert.equal(p.spend.days[29].day, dayAgo(0));
    assert.deepEqual(p.spend.days[29], { day: dayAgo(0), usd: 7, kinds: cost(1, 2), models: { 'claude-opus-4': 3, 'claude-haiku-4': 4 } });
    assert.equal(p.spend.today, 7);
    assert.equal(p.spend.week, 8);
    assert.equal(p.spend.total30, 10);
});

test('nowOf: landed today with its average spend; no quota readings is an empty list', () => {
    const list = [
        sess(1, { stage: 'land', state: 'down', cost: { usd: 2, priced: ['o'] } }),
        sess(2, { stage: 'land', state: 'down', cost: { usd: 4, priced: ['o'] } }),
        sess(3, { stage: 'land', state: 'down', updated: NOW - 2 * DAY }),
        sess(4, { stage: 'land', state: 'live' }),
    ];
    const p = v3.nowOf(model(list), NOW);
    assert.deepEqual(p.landedToday, { n: 2, usdPer: 3 });
    assert.deepEqual(p.quota, []);
    assert.deepEqual(v3.nowOf(model([]), NOW).landedToday, { n: 0, usdPer: null });
    assert.deepEqual(v3.nowOf(model([]), NOW).stopped, { n: 0, oldestId: null, oldestMs: null });
});

test('quotaRowsOf: 5h from the open window, 7d from the forecast, names from station.accounts', () => {
    const accounts = [
        { key: '4 12:00', forecast: { at: NOW - 600e3, pct: 61, resets: NOW + 2 * DAY, out: NOW + DAY }, windows: [
            { start: NOW - 6 * 3600e3, end: NOW - 3600e3, steps: [{ from: NOW - 5 * 3600e3, to: NOW - 3600e3, v: 90 }] },
            { start: NOW - 3600e3, end: NOW + 4 * 3600e3, steps: [{ from: NOW - 3600e3, to: NOW - 600e3, v: 10 }, { from: NOW - 600e3, to: NOW, v: 22 }] },
        ] },
        { key: '1 09:00', forecast: null, windows: [{ start: NOW - 9 * 3600e3, end: NOW - 4 * 3600e3, steps: [{ from: NOW - 8 * 3600e3, to: NOW - 4 * 3600e3, v: 40 }] }] },
    ];
    const names = v3.namesOf({ machineProfile: { values: { 'station.accounts': '4 12:00=工作;bad' } } });
    assert.deepEqual(names, { '4 12:00': '工作' });
    assert.deepEqual(v3.quotaRowsOf(accounts, names, NOW), [
        { key: '4 12:00', name: '工作', w5: { pct: 22, resetAt: NOW + 4 * 3600e3, lastReadAt: NOW - 600e3 }, w7: { pct: 61, resetAt: NOW + 2 * DAY, runOutAt: NOW + DAY } },
        { key: '1 09:00', name: '帳號 2', w5: { pct: null, resetAt: null, lastReadAt: null }, w7: { pct: null, resetAt: null, runOutAt: null } },
    ]);
});

test('nowOf: 987 sessions, 30 running and 3 waiting fit in 50 KB', () => {
    const list = Array.from({ length: 987 }, (_, i) => sess(i + 1, {
        state: i < 30 ? 'live' : 'down', task: '中英混合任務名 Station v3 '.repeat(5),
        route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
        gateAt: i < 3 ? NOW - (i + 1) * MIN : null,
        pending: i < 3 ? { questions: [{ header: 'Plan→Build', question: '問題'.repeat(60), options: [
            { label: 'Go (Recommended)', description: '說明'.repeat(80) }, { label: 'Stay', description: '說明'.repeat(80) }] }] } : null,
        detail: { days: Array.from({ length: 30 }, (_, d) => ({ day: dayAgo(d), model: 'claude-opus-4', cost: null, usd: 0.1 })) },
    }));
    const bytes = Buffer.byteLength(JSON.stringify(v3.nowOf(model(list), NOW)));
    assert.ok(bytes <= 50 * 1024, bytes + ' B > 50 KB');
});
```

2. Check the quota seam (Risks, first line), then run the tests and watch them fail.

```
node -e "const s=require('./lib/station.js');console.log(s.accountQuota({generatedAt:new Date().toISOString(),registries:[{root:require('./tests/tmp.js')('q-'),gone:false,sessions:[],profiles:{},list:null}]}).accounts)"
node --test tests/station-v3-now.test.js
```

Expected: the first prints `[]`. The second fails the five new tests with `v3.nowOf is not a function` and `v3.quotaRowsOf is not a function`.

3. Write the implementation.

In `lib/station-v3.js`, below `const station = require('./station.js');`, add:

```js
const detail = require('./detail.js');
```

In `lib/station-v3.js`, above `module.exports`, add:

```js
// lib/detail.js KINDS: the five token kinds a day row's `cost` is split into.
const KINDS = ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];
const SPEND_DAYS = 30;
const WEEK_DAYS = 7;
const RECENT = 5;

// The last `n` local days, oldest first. Each is read at noon, as
// lib/station.js seriesOf does, so a daylight-saving hour cannot skip one.
function lastDays(nowMs, n) {
    const at = new Date(nowMs);
    const out = [];
    for (let k = n - 1; k >= 0; k--) out.push(detail.dayOf(new Date(at.getFullYear(), at.getMonth(), at.getDate() - k, 12).getTime()));
    return out;
}

// A session's spend rows: its detail's `days`, or, for a cache kept from
// before they existed, the whole spend on the local day it started
// (lib/station.js keptDays, which that file does not export).
function dayRowsOf(s) {
    if (!s.detail) return [];
    if (Array.isArray(s.detail.days)) return s.detail.days;
    const started = toMs(s.started);
    return [{ day: Number.isFinite(started) ? detail.dayOf(started) : null, model: s.detail.model || null, cost: null, usd: s.detail.usd }];
}

// The home's 30-day spend bars and their hover split: per local day, the
// total, the five kinds and each model. A row from before `cost` was split
// adds to the total and its model, not to a kind.
function spendByDay(flat, nowMs) {
    const days = lastDays(nowMs, SPEND_DAYS).map((day) => ({ day, usd: 0, kinds: Object.fromEntries(KINDS.map((k) => [k, 0])), models: {} }));
    const slot = new Map(days.map((d, i) => [d.day, i]));
    for (const s of flat) {
        for (const x of dayRowsOf(s)) {
            const i = x && typeof x.usd === 'number' ? slot.get(x.day) : undefined;
            if (i === undefined) continue;
            const d = days[i];
            d.usd += x.usd;
            if (x.cost && typeof x.cost === 'object') for (const k of KINDS) d.kinds[k] += Number(x.cost[k]) || 0;
            const m = typeof x.model === 'string' && x.model ? x.model : '其他';
            d.models[m] = (d.models[m] || 0) + x.usd;
        }
    }
    for (const d of days) {
        d.usd = round2(d.usd);
        for (const k of KINDS) d.kinds[k] = round2(d.kinds[k]);
        for (const m of Object.keys(d.models)) d.models[m] = round2(d.models[m]);
    }
    const sumOf = (list) => round2(list.reduce((n, d) => n + d.usd, 0));
    return { today: days[days.length - 1].usd, week: sumOf(days.slice(-WEEK_DAYS)), total30: sumOf(days), days };
}

// The machine profile's `station.accounts`, `key=name;…` (station-ui
// Now.tsx namesOf). A piece without one `=` or with an empty key names nothing.
function namesOf(model) {
    const values = model && model.machineProfile && model.machineProfile.values;
    const raw = values ? values['station.accounts'] : '';
    return Object.fromEntries(String(raw ?? '').split(';').map((p) => p.split('='))
        .filter((p) => p.length === 2 && p[0].trim()).map(([k, v]) => [k.trim(), v.trim()]));
}

// One quota bar pair per account (lib/station.js accountQuota). 5h reads
// only the window still open, its last step's used percent. 7d reads
// lib/quota.js forecast: used percent, reset, and when it runs out at the
// last day's pace. An unnamed account is 帳號 N, as on today's home.
function quotaRowsOf(accounts, names, nowMs) {
    return (accounts || []).map((a, i) => {
        const w = Array.isArray(a.windows) && a.windows.length ? a.windows[a.windows.length - 1] : null;
        const open = w && w.end > nowMs ? w : null;
        const step = open && Array.isArray(open.steps) && open.steps.length ? open.steps[open.steps.length - 1] : null;
        const f = a.forecast && typeof a.forecast === 'object' ? a.forecast : null;
        return {
            key: a.key,
            name: (names && names[a.key]) || '帳號 ' + (i + 1),
            w5: { pct: step ? fin(step.v) : null, resetAt: open ? fin(open.end) : null, lastReadAt: step ? fin(step.from) : null },
            w7: { pct: f ? fin(f.pct) : null, resetAt: f ? fin(f.resets) : null, runOutAt: f ? fin(f.out) : null },
        };
    });
}

// 今日落地: sessions ended at land (stage `land`, state `down`) whose last
// update is today, local (lib/station.js seriesOf's rule). `usdPer` is over
// the priced ones and null with none.
function landedOf(flat, nowMs) {
    const today = detail.dayOf(nowMs);
    const landed = flat.filter((s) => s.stage === 'land' && s.state === 'down'
        && Number.isFinite(toMs(s.updated)) && detail.dayOf(toMs(s.updated)) === today);
    const priced = landed.map(usdOf).filter((v) => v !== null);
    return { n: landed.length, usdPer: priced.length ? round2(priced.reduce((n, v) => n + v, 0) / priced.length) : null };
}

// 停了沒收: stale sessions with no gate out, and the one quiet longest.
// `oldestMs` is its idle ms, measured from nowMs (group D's 15 s tick), not a timestamp.
function stoppedOf(flat, nowMs) {
    const last = (s) => fin(toMs(s.updated)) ?? fin(toMs(s.started)) ?? 0;
    const list = flat.filter((s) => s.state === 'stale' && !isWaiting(s)).sort((a, b) => last(a) - last(b));
    return list.length
        ? { n: list.length, oldestId: list[0].sessionId, oldestMs: Math.max(0, nowMs - last(list[0])) }
        : { n: 0, oldestId: null, oldestMs: null };
}

// The home payload (共用介面 `nowOf`, design §1): the waiting gates in full,
// longest wait first; the live rows with no gate out; the five most recently
// ended; counts over every session; quota; 30 days of spend; landed today;
// and the stopped count with its oldest.
function nowOf(model, nowMs) {
    const at = Number.isFinite(nowMs) ? nowMs : clockOf(model);
    const flat = sessionsIn(model);
    const clashed = clashesOf(flat);
    const rows = flat.map((s) => rowOf(s, at, clashed));
    const waiting = flat.map((s) => gateSummaryOf(s)).filter(Boolean)
        .sort((a, b) => a.askedAt - b.askedAt || (a.id < b.id ? -1 : 1));
    return {
        at,
        waiting,
        running: rows.filter((r) => r.state === 'live' && !r.flags.gate).sort(newestFirst),
        recent: rows.filter((r) => r.state === 'down').sort((a, b) => b.endedAt - a.endedAt || newestFirst(a, b)).slice(0, RECENT),
        counts: countsOf(rows),
        quota: quotaRowsOf(station.accountQuota(model).accounts, namesOf(model), at),
        spend: spendByDay(flat, at),
        landedToday: landedOf(flat, at),
        stopped: stoppedOf(flat, at),
    };
}
```

In `lib/station-v3.js`, replace the `module.exports` block with:

```js
module.exports = {
    nowOf, sessionsOf, rowOf, gateSummaryOf, quotaRowsOf, namesOf,
    sessionsIn, clashesOf, isWaiting, usdOf, countsOf, newestFirst,
    round2, toMs, fin, clockOf, INIT_LABEL,
};
```

4. Run it and watch it pass.

```
node --test tests/station-v3-now.test.js
```

Expected: 11 tests pass.

5. Commit: `git add lib/station-v3.js tests/station-v3-now.test.js`, `git commit -m "feat: station v3 nowOf home payload"`.

## Coverage

| promise | task |
|---|---|
| New module `lib/station-v3.js` turns the server's shared model (`sharedModel()`, which reuses `rowMemo`) into the small payloads below. Its pages never get the full model. | Task 1, Task 2 |
| `nowOf(model, nowMs)` returns the home payload: | Task 2 |
| `sessionsOf(model, query)` pages every session 50 at a time. It filters by `state` and searches task name, session id and project. | Task 1 (`sessionsOf(model, q, nowMs)`: `waitedMs` follows the caller's `nowMs`, tested) |
| `spendOf(model, query)` sums 7, 30 or 90 days of `days[]` rows by task, kind, model, session, stage or agent type. | group B (2026-11-27-station-v3-b-spend.md) |
| `cardOf(root, id, opts)` builds one task card from `focusOf` (lib/station.js:1436) | group C (2026-11-27-station-v3-c-card.md) |
| `tabOf(root, id, tab, opts)` loads one tab on open: files, diff, chat, dispatch or spend. | group C (2026-11-27-station-v3-c-card.md) |
| `gateOf(root, id, opts)` returns the gate's question, its options with their descriptions, the plain lines, the basis links and the last answer. | group C (2026-11-27-station-v3-c-card.md). This plan's `gateSummaryOf` gives the same shape from the model row (Task 1). |
| The `/v3` home makes no `station-data.js` request and its requests total ≤50 KB with 987 sessions | Task 2 bounds the `now.json` body at ≤ 50 KB with 987 sessions. The network log is groups D and M. |
| A poll with nothing changed gets 304 with an empty body | group D. Task 1's `sessionsOf` and Task 2's `nowOf` measure from the caller's floored `nowMs` (or `clockOf` without one), so one model's body is byte-identical across requests. |
| A task card and the list's first page each load ≤100 KB | Task 1 gives the list's first page (50 `Row`s). The card is group C. The network log is group M. |
| Every v3 page at 1440×900 has no page scroll | groups F, G, H, M |
| SKILL.md is under the new cap, a screenless design task does not read `mockup.md`, and the eval is not worse | group J |
| Editing `station-ui/src/v3/` with no confirmed Situation is refused | group K |
| Removing a `data-block` makes `blocks.js --affected` name the test that covers it | group L |
