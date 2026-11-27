---
status: design-intent
task: task-20261127T011637
---

# Station v3 spend payload Implementation Plan

**Goal:** `spendOf(model, q, nowMs)` in `lib/station-v3-spend.js` turns the server's shared model into the 回顧・花費 page's `SpendPayload`: 7, 30 or 90 days summed by task, kind, model, session, stage or agent type, top 8 plus 其他, a sparkline per row, and the selected row's detail.
**Architecture:** Task 1 reads every visible session's `detail.days` rows (lib/detail.js `daysOf`, or the `keptDays` fallback lib/station.js:1001 uses for an older cache) into flat facts, filtered by account, and builds the range's local days. Task 2 splits the facts by the chosen dimension, ranks them, prices the model view from `lib/prices.js`, and builds the detail panel, daily bars, kinds, models, agents and the heat grid. It is pure computation over the model and opens no file, except `station.accountQuota` when an account is asked for.
**Tech Stack:** Node >=22.13 (package.json `engines`), CommonJS, `node:test` + `node:assert/strict`, no dependencies.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** cb1e47a67

## Global Constraints

- Node `>=22.13` (package.json `engines.node`). package.json has no `dependencies` and none may be added.
- `'use strict';` CommonJS, 4-space indent, single quotes, the style of lib/spend.js and lib/prices.js.
- Tests are `tests/*.test.js`, run by `npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`. An implementer runs only its own file: `node --test tests/station-v3-spend.test.js`.
- Prices come only from `lib/prices.js` (`rateFor`, rows in USD per million tokens, `verified = '2026-11-04'`). Do not copy a rate.
- Spend kinds are exactly `input`, `output`, `cacheRead`, `cacheWrite5m`, `cacheWrite1h` (lib/detail.js:520 `KINDS`; `costSplit` :616 returns those five keys, or null when the model is unpriced).
- Local calendar days come from `detail.dayOf` (lib/detail.js:524), taken at noon of each day as `seriesOf` does (lib/station.js:1188).
- A project hidden with `station.hide` stays out (`station.hiddenPkeys`, `station.pkeyOf`, exported by lib/station.js:1617), the same rule as `flatten` (:984).
- The shape is the index's `SpendPayload` and `spendOf` rows exactly (docs/90-agent/plans/2026-11-27-station-v3-index.md `## 共用介面`). The `rows` are the top 8, `days` is 7, 30 or 90 with 30 as the default, and `by` defaults to `task`.
- v2's `station-ui/src/lib/spend.ts` stays untouched. Its labels are reused verbatim so v2 and v3 name things the same: `未命名的任務`, `不明 model`, `沒有 stage`, `主 session`, `沒有類型`, `沒有分成分`, `其他`.

## Risks

- `accountQuota(model)` reads the quota files of every root, and calling it on each `/station/v3/spend` request with an account could be slow. This hits Task 1. That task calls it only when `q.account` is set, wraps it in `try`, and falls back to matching the session's raw uuid.
- `index.md` names the heat grid's rows `stages`, while mockup-review-F4.md:8 and :39 say the rows are agent types when the split is by stage. This hits Task 2. That task keeps the field name `stages` and fills it with agent types under `by=stage`, and the notes file says so for D and H.
- A day row whose model is unpriced has `cost: null, usd: null` (lib/detail.js:684). It counts as zero and is dropped, the same as v2 `factsOf`. This hits Task 1, which tests it.

## Task 1: facts and range

**Files:**
- Modify: `lib/station-v3-spend.js` — new module: kinds, labels, `rangeDays`, `keptDays`, account match, `factsOf`
- Read: `lib/station.js` — `hiddenPkeys` (:930), `pkeyOf` (:975), `accountQuota` (:1155), `keptDays` (:1001), `accountKeyOf` (:1142), and the serialized `days:` and `account:` lines (:1318, :1324) this mirrors
- Read: `lib/detail.js` — `dayOf` (:524), `daysOf` row shape (:666)
- Read: `station-ui/src/lib/spend.ts` — `factsOf` (:87), whose labels this reuses
- Test: `tests/station-v3-spend.test.js`

**Interfaces:**
- Consumes: `station.hiddenPkeys(model) → Set<string>`, `station.pkeyOf(r, s) → string`, `station.accountQuota(model) → { accounts: { key, uuids }[], bySession: Record<string, string> }`, `detail.dayOf(ms) → 'YYYY-MM-DD'`
- Produces: `rangeDays(n: number, nowMs: number) → string[]` (n local days, oldest first, the last one today); `factsOf(model: object, account: string|null) → Fact[]` with `Fact = { day: string, sid: string, task: string, sessTask: string, model: string, stage: string, who: 'main'|'agent', agent: string, cost: Record<Kind, number>|null, usd: number }`; `KINDS`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/station-v3-spend.test.js`, write:

```js
'use strict';
// Station v3 回顧・花費 payload (docs/90-agent/plans/2026-11-27-station-v3-design.md §1, spendOf).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const detail = require('../lib/detail.js');
const v3spend = require('../lib/station-v3-spend.js');

const NOW = new Date(2026, 10, 27, 15).getTime();
const dayBack = (n) => detail.dayOf(new Date(2026, 10, 27 - n, 12).getTime());
const TODAY = dayBack(0);
const FIVE = { input: 1, output: 2, cacheRead: 0.5, cacheWrite5m: 0.25, cacheWrite1h: 0.25 };
const row = (day, o) => Object.assign({ day, stage: 'build', model: 'claude-opus-5-5', who: 'main', type: null, tokens: null, cost: { ...FIVE } }, o);
const S1 = '11111111-aaaa-4aaa-8aaa-111111111111';
const S2 = '22222222-bbbb-4bbb-8bbb-222222222222';
const S3 = '33333333-cccc-4ccc-8ccc-333333333333';
const ROOT = path.resolve('v3-spend-root');

// S1 alpha: today main 4 + today agent 2 + ten days ago at plan 4; S2 beta: yesterday 4 on an unpriced id;
// S3 gamma: an older cache with no days, 3 spent whole on the day it started.
function fixture() {
    return {
        generatedAt: new Date(NOW).toISOString(),
        registries: [{
            root: ROOT, profiles: {},
            sessions: [
                { sessionId: S1, task: 'alpha', account: 'aaaaaaaa-0000-4000-8000-000000000001', detail: { days: [
                    row(TODAY),
                    row(TODAY, { who: 'agent', type: 'fankeel-reader', model: 'claude-sonnet-5-5', cost: { input: 1, output: 1, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } }),
                    row(dayBack(10), { stage: 'plan' }),
                ] } },
                { sessionId: S2, task: 'beta', account: 'bbbbbbbb-0000-4000-8000-000000000002', detail: { days: [row(dayBack(1), { model: 'gpt-x' })] } },
                { sessionId: S3, task: 'gamma', started: new Date(2026, 10, 25, 9).toISOString(), detail: { usd: 3, model: 'claude-opus-5-5' } },
            ],
        }],
    };
}

test('rangeDays: n local days ending today, oldest first', () => {
    const d = v3spend.rangeDays(7, NOW);
    assert.equal(d.length, 7);
    assert.equal(d[6], TODAY);
    assert.equal(d[0], dayBack(6));
    assert.equal(v3spend.rangeDays(90, NOW).length, 90);
});

test('factsOf: one fact per priced day row, labelled the way v2 labels them', () => {
    const facts = v3spend.factsOf(fixture(), null);
    assert.equal(facts.length, 5);
    assert.deepEqual(facts[0], { day: TODAY, sid: S1, task: 'alpha', sessTask: 'alpha', model: 'claude-opus-5-5', stage: 'build', who: 'main', agent: '主 session', cost: FIVE, usd: 4 });
    assert.equal(facts[1].who, 'agent');
    assert.equal(facts[1].agent, 'fankeel-reader');
    assert.equal(facts[1].usd, 2);
    assert.equal(facts[2].stage, 'plan');
});

test('factsOf: an older cache with no days is spent whole on its start day at no stage', () => {
    const kept = v3spend.factsOf(fixture(), null).find((f) => f.sid === S3);
    assert.deepEqual(kept, { day: dayBack(2), sid: S3, task: 'gamma', sessTask: 'gamma', model: 'claude-opus-5-5', stage: '沒有 stage', who: 'main', agent: '主 session', cost: null, usd: 3 });
});

test('factsOf: unpriced, dayless and detail-less rows are left out; a row task and a workflow are read', () => {
    const m = { registries: [{ root: ROOT, sessions: [
        { sessionId: S1, task: '', detail: { days: [
            row(TODAY, { cost: null, usd: null }),
            row(null),
            row(TODAY, { who: 'workflow', type: null, task: 'sub task', stage: null, model: null }),
        ] } },
        { sessionId: S2, task: 'no detail' },
    ] }] };
    const facts = v3spend.factsOf(m, null);
    assert.equal(facts.length, 1);
    assert.equal(facts[0].task, 'sub task');
    assert.equal(facts[0].sessTask, '未命名的任務');
    assert.equal(facts[0].who, 'agent');
    assert.equal(facts[0].agent, '沒有類型');
    assert.equal(facts[0].stage, '沒有 stage');
    assert.equal(facts[0].model, '不明 model');
});

test('factsOf: a project hidden with station.hide is left out', () => {
    const m = fixture();
    m.registries[0].profiles = { [ROOT]: { values: { 'station.hide': true } } };
    assert.deepEqual(v3spend.factsOf(m, null), []);
});

test('factsOf: account narrows to the sessions under it, by uuid or its first 8', () => {
    assert.deepEqual([...new Set(v3spend.factsOf(fixture(), 'aaaaaaaa').map((f) => f.sid))], [S1]);
    assert.deepEqual([...new Set(v3spend.factsOf(fixture(), 'bbbbbbbb-0000-4000-8000-000000000002').map((f) => f.sid))], [S2]);
    assert.deepEqual(v3spend.factsOf(fixture(), 'cccccccc'), []);
});
```

2. Run it and watch it fail.

```
node --test tests/station-v3-spend.test.js
```

Expected: `Cannot find module '../lib/station-v3-spend.js'`.

3. Write the minimal implementation.

In `lib/station-v3-spend.js`, write:

```js
'use strict';
// Station v3 回顧・花費 (docs/90-agent/plans/2026-11-27-station-v3-design.md §1, mockup-F4.html):
// the server sums every session's `days[]` rows so the page gets one split at a
// time and never the 12.9 MB station-data.js. The rows are lib/detail.js
// `daysOf`'s, priced there by `costSplit`; an older cache with no `days` is
// spent whole on its start day, as lib/station.js `keptDays` (:1001) reads it.
// Labels are station-ui/src/lib/spend.ts `factsOf`'s, so v2 and v3 agree.
const station = require('./station.js');
const detail = require('./detail.js');

const KINDS = ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];
const NO_TASK = '未命名的任務';
const NO_MODEL = '不明 model';
const NO_STAGE = '沒有 stage';
const NO_TYPE = '沒有類型';
const MAIN = '主 session';

const sum5 = (x) => KINDS.reduce((n, k) => n + (Number(x[k]) || 0), 0);

// The range's local days, oldest first, the last one today. Noon of each, so
// a daylight-saving day neither repeats nor drops (lib/station.js seriesOf).
function rangeDays(n, nowMs) {
    const at = new Date(nowMs);
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
        out.push(detail.dayOf(new Date(at.getFullYear(), at.getMonth(), at.getDate() - i, 12).getTime()));
    }
    return out;
}

// lib/station.js keptDays, which it does not export.
function keptDays(s) {
    const started = Date.parse(s.started);
    return [{
        day: Number.isFinite(started) ? detail.dayOf(started) : null,
        stage: null, model: s.detail.model, who: 'main', type: null, tokens: null, cost: null,
        usd: typeof s.detail.usd === 'number' ? s.detail.usd : null,
    }];
}

// The session's quota account key the way serialize writes `account:`
// (lib/station.js:1324, `accountKeyOf` :1142), read only when an account is
// asked for: accountQuota opens every root's limits files.
function accountKeys(model) {
    let q = { accounts: [], bySession: {} };
    try {
        q = station.accountQuota(model) || q;
    } catch {
        // No readable quota: the raw uuid match below still answers.
    }
    return (s) => {
        const uuid = typeof s.account === 'string' ? s.account : '';
        const has = (a) => Array.isArray(a.uuids) && a.uuids.includes(uuid);
        const hit = uuid ? ((q.accounts || []).find((a) => has(a) && a.uuids[0] === uuid) || (q.accounts || []).find(has)) : null;
        return hit ? hit.key : (q.bySession || {})[s.sessionId] || null;
    };
}

function accountHit(keyOf, s, account) {
    const uuid = typeof s.account === 'string' ? s.account : '';
    return keyOf(s) === account || (uuid && (uuid === account || uuid.slice(0, 8) === account));
}

// Every visible session's priced day rows as flat facts. A row with no spend
// (unpriced model, or zero) or no day is left out, as v2 factsOf leaves it.
function factsOf(model, account) {
    const hidden = station.hiddenPkeys(model);
    const keyOf = account ? accountKeys(model) : null;
    const out = [];
    for (const r of model.registries || []) {
        for (const s of r.sessions || []) {
            if (!s || !s.detail || hidden.has(station.pkeyOf(r, s))) continue;
            if (account && !accountHit(keyOf, s, account)) continue;
            const rows = Array.isArray(s.detail.days) ? s.detail.days : keptDays(s);
            for (const d of rows) {
                if (!d || !d.day) continue;
                const cost = d.cost && typeof d.cost === 'object' ? d.cost : null;
                const usd = cost ? sum5(cost) : typeof d.usd === 'number' ? d.usd : 0;
                if (!(usd > 0)) continue;
                const main = d.who === 'main';
                out.push({
                    day: d.day, sid: s.sessionId, task: d.task || s.task || NO_TASK, sessTask: s.task || NO_TASK,
                    model: d.model || NO_MODEL, stage: d.stage || NO_STAGE, who: main ? 'main' : 'agent',
                    agent: main ? MAIN : d.type || NO_TYPE, cost, usd,
                });
            }
        }
    }
    return out;
}

module.exports = { KINDS, rangeDays, factsOf };
```

4. Run it and watch it pass.

```
node --test tests/station-v3-spend.test.js
```

Expected: 6 tests pass.

5. Commit.

```
git add lib/station-v3-spend.js tests/station-v3-spend.test.js
git commit -m "feat: station v3 spend facts and range"
```

## Task 2: spendOf — split, top 8, prices, detail

**Files:**
- Modify: `lib/station-v3-spend.js` — add `partsOf`, `priceOf`, `detailOf`, `spendOf`; export `spendOf`
- Read: `lib/prices.js` — `rateFor` (:62), the per-million rows
- Read: `.fankeel/build/task-20261127T011637/mockup-review-F4.md` — heat rows are agent types under the stage split (:8, :39)
- Test: `tests/station-v3-spend.test.js`

**Interfaces:**
- Consumes: `rangeDays(n, nowMs) → string[]`, `factsOf(model, account) → Fact[]`, `KINDS` from Task 1; `prices.rateFor(id) → { input, output, cacheRead, cacheWrite5m, cacheWrite1h, estimated? } | null`
- Produces: `spendOf(model: object, q: { days?: number, by?: By, account?: string, row?: string }, nowMs: number) → SpendPayload`, exactly the index's shape. Every amount is rounded to 4 decimals. `pct` is a fraction from 0 to 1 of `total`. Under `by=kind` the row keys are the five `Kind`s plus `unsplit` (沒有分成分) for spend that has no split. `account` echoes the query, or null for none or `all`. `detail.label` is `全部` when nothing is selected. `heat.stages` holds stages, or agent types under `by=stage`, with the top 7 plus `其他` when there are more than 7.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/station-v3-spend.test.js`, append:

```js
const prices = require('../lib/prices.js');
const ALL_KEYS = ['days', 'by', 'account', 'total', 'avgPerDay', 'rows', 'other', 'selected', 'detail'];

test('spendOf: default is 30 days by task, sorted, with pct, main/agent and a sparkline', () => {
    const p = v3spend.spendOf(fixture(), {}, NOW);
    assert.deepEqual(Object.keys(p), ALL_KEYS);
    assert.equal(p.days, 30);
    assert.equal(p.by, 'task');
    assert.equal(p.account, null);
    assert.equal(p.total, 17);
    assert.equal(p.avgPerDay, 0.5667);
    assert.deepEqual(p.rows.map((r) => [r.key, r.label, r.usd]), [['alpha', 'alpha', 10], ['beta', 'beta', 4], ['gamma', 'gamma', 3]]);
    assert.equal(p.rows[0].pct, 0.5882);
    assert.equal(p.rows[0].main, 8);
    assert.equal(p.rows[0].agent, 2);
    assert.equal(p.rows[0].spark.length, 30);
    assert.equal(p.rows[0].spark[29], 6);
    assert.equal(p.rows[0].spark[19], 4);
    assert.equal(p.rows[0].prices, null);
    assert.deepEqual(p.other, { n: 0, usd: 0 });
    assert.equal(p.selected, null);
});

test('spendOf: 7 days leaves out the row ten days back; a bad days or by falls back', () => {
    const p = v3spend.spendOf(fixture(), { days: 7 }, NOW);
    assert.equal(p.total, 13);
    assert.equal(p.rows[0].usd, 6);
    assert.equal(p.rows[0].spark.length, 7);
    const bad = v3spend.spendOf(fixture(), { days: 45, by: 'bogus' }, NOW);
    assert.equal(bad.days, 30);
    assert.equal(bad.by, 'task');
    assert.equal(v3spend.spendOf(fixture(), { days: '90' }, NOW).days, 90);
});

test('spendOf: top 8 rows and the rest folded into other', () => {
    const sessions = Array.from({ length: 10 }, (_, i) => ({ sessionId: 's' + i, task: 't' + i,
        detail: { days: [row(TODAY, { cost: { input: i + 1, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } })] } }));
    const p = v3spend.spendOf({ registries: [{ root: ROOT, sessions }] }, {}, NOW);
    assert.deepEqual(p.rows.map((r) => r.key), ['t9', 't8', 't7', 't6', 't5', 't4', 't3', 't2']);
    assert.deepEqual(p.other, { n: 2, usd: 3 });
    assert.equal(p.total, 55);
});

test('spendOf by kind: the five kinds and 沒有分成分, ties by key', () => {
    const p = v3spend.spendOf(fixture(), { by: 'kind' }, NOW);
    assert.deepEqual(p.rows.map((r) => [r.key, r.label, r.usd]), [
        ['output', 'output', 7], ['input', 'input', 4], ['unsplit', '沒有分成分', 3],
        ['cacheRead', 'cache read', 1.5], ['cacheWrite1h', 'cache write 1h', 0.75], ['cacheWrite5m', 'cache write 5m', 0.75],
    ]);
    const sel = v3spend.spendOf(fixture(), { by: 'kind', row: 'output' }, NOW);
    assert.equal(sel.selected, 'output');
    assert.deepEqual(sel.detail.kinds, { input: 0, output: 7, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 });
});

test('spendOf by model: five prices per million from lib/prices.js, null when unpriced', () => {
    const p = v3spend.spendOf(fixture(), { by: 'model' }, NOW);
    assert.deepEqual(p.rows.map((r) => [r.key, r.usd]), [['claude-opus-5-5', 11], ['gpt-x', 4], ['claude-sonnet-5-5', 2]]);
    const r = prices.rateFor('claude-opus-5-5');
    assert.deepEqual(p.rows[0].prices, { input: r.input, output: r.output, cacheRead: r.cacheRead, cacheWrite5m: r.cacheWrite5m, cacheWrite1h: r.cacheWrite1h });
    assert.equal(p.rows[1].prices, null);
});

test('spendOf by agent and by session: 主 session and agent types; task · sid8', () => {
    assert.deepEqual(v3spend.spendOf(fixture(), { by: 'agent' }, NOW).rows.map((r) => [r.key, r.usd]), [['主 session', 15], ['fankeel-reader', 2]]);
    const s = v3spend.spendOf(fixture(), { by: 'session' }, NOW);
    assert.equal(s.rows[0].key, S1);
    assert.equal(s.rows[0].label, 'alpha · 11111111');
});

test('spendOf: the detail of every row, or of the selected one', () => {
    const all = v3spend.spendOf(fixture(), {}, NOW).detail;
    assert.equal(all.label, '全部');
    assert.equal(all.daily.length, 30);
    assert.deepEqual(all.daily[29], { day: TODAY, usd: 6 });
    assert.deepEqual(all.kinds, { input: 4, output: 7, cacheRead: 1.5, cacheWrite5m: 0.75, cacheWrite1h: 0.75 });
    assert.deepEqual(all.models, { 'claude-opus-5-5': 11, 'claude-sonnet-5-5': 2, 'gpt-x': 4 });
    assert.deepEqual(all.heat.stages, ['build', 'plan', '沒有 stage']);
    assert.equal(all.heat.days.length, 30);
    assert.equal(all.heat.cells[0][29], 6);
    assert.equal(all.heat.cells[0][28], 4);
    const one = v3spend.spendOf(fixture(), { row: 'alpha' }, NOW);
    assert.equal(one.selected, 'alpha');
    assert.equal(one.detail.label, 'alpha');
    assert.equal(one.detail.daily[19].usd, 4);
    assert.deepEqual(one.detail.kinds, { input: 3, output: 5, cacheRead: 1, cacheWrite5m: 0.5, cacheWrite1h: 0.5 });
    assert.deepEqual(one.detail.agents, { '主 session': 8, 'fankeel-reader': 2 });
    assert.deepEqual(one.detail.heat.stages, ['build', 'plan']);
    assert.equal(one.detail.heat.cells[1][19], 4);
    const none = v3spend.spendOf(fixture(), { row: 'nobody' }, NOW);
    assert.equal(none.selected, null);
    assert.equal(none.detail.label, '全部');
});

test('spendOf heat: top 7 plus 其他; under by=stage the rows are agent types', () => {
    const days = Array.from({ length: 9 }, (_, i) => row(TODAY, { stage: 's' + (i + 1), cost: { input: 9 - i, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } }));
    const m = { registries: [{ root: ROOT, sessions: [{ sessionId: S1, task: 'alpha', detail: { days } }] }] };
    const heat = v3spend.spendOf(m, { days: 7 }, NOW).detail.heat;
    assert.deepEqual(heat.stages, ['s1', 's2', 's3', 's4', 's5', 's6', 's7', '其他']);
    assert.equal(heat.cells[7][6], 3);
    assert.deepEqual(v3spend.spendOf(m, { days: 7, by: 'stage' }, NOW).detail.heat.stages, ['主 session']);
});

test('spendOf: account is echoed and narrows the sums; all means none', () => {
    const p = v3spend.spendOf(fixture(), { account: 'aaaaaaaa' }, NOW);
    assert.equal(p.account, 'aaaaaaaa');
    assert.equal(p.total, 10);
    assert.equal(v3spend.spendOf(fixture(), { account: 'all' }, NOW).account, null);
});
```

2. Run it and watch it fail.

```
node --test tests/station-v3-spend.test.js
```

Expected: the new tests fail with `v3spend.spendOf is not a function`, and Task 1's 6 tests still pass.

3. Write the minimal implementation.

In `lib/station-v3-spend.js`, replace the line `module.exports = { KINDS, rangeDays, factsOf };` with:

```js
const prices = require('./prices.js');

const BYS = ['task', 'kind', 'model', 'session', 'stage', 'agent'];
const RANGES = [7, 30, 90];
const TOP = 8;
const HEAT = 7;
const OTHER = '其他';
const UNSPLIT = 'unsplit';
const KIND_LABEL = { input: 'input', output: 'output', cacheRead: 'cache read', cacheWrite5m: 'cache write 5m', cacheWrite1h: 'cache write 1h', unsplit: '沒有分成分' };

const r4 = (x) => Math.round(x * 1e4) / 1e4;
const zero5 = () => ({ input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 });
const keyFor = (f, by) => (by === 'task' ? f.task : by === 'model' ? f.model : by === 'session' ? f.sid : by === 'stage' ? f.stage : f.agent);
const labelFor = (key, by, f) => (by === 'session' ? f.sessTask + ' · ' + String(key).slice(0, 8) : by === 'kind' ? KIND_LABEL[key] || key : key);
const ranked = (m) => [...m.keys()].sort((a, b) => m.get(b) - m.get(a) || (a < b ? -1 : a > b ? 1 : 0));
const roundMap = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, r4(v)]));

// One fact as the parts a split counts. By kind a fact is one part per kind
// it spent on, or one 沒有分成分 part when it carries no split; otherwise it
// is one part under its key.
function partsOf(f, by) {
    if (by !== 'kind') return [{ key: keyFor(f, by), f, usd: f.usd, kinds: f.cost }];
    if (!f.cost) return [{ key: UNSPLIT, f, usd: f.usd, kinds: null }];
    return KINDS.filter((k) => f.cost[k] > 0).map((k) => ({ key: k, f, usd: f.cost[k], kinds: { [k]: f.cost[k] } }));
}

// The five rates of lib/prices.js, USD per million tokens; null when unpriced.
function priceOf(id) {
    const r = prices.rateFor(id);
    return r ? { input: r.input, output: r.output, cacheRead: r.cacheRead, cacheWrite5m: r.cacheWrite5m, cacheWrite1h: r.cacheWrite1h } : null;
}

// The detail panel over some parts: daily bars, kinds, models, agent types
// and the day × stage heat grid. Under the stage split the grid's rows are
// agent types (mockup-review-F4.md:8), since stage is already the table.
function detailOf(parts, days, label, by) {
    const at = new Map(days.map((d, i) => [d, i]));
    const daily = days.map(() => 0);
    const kinds = zero5();
    const models = {};
    const agents = {};
    const rowOf = by === 'stage' ? (f) => f.agent : (f) => f.stage;
    const heatSum = new Map();
    for (const p of parts) {
        daily[at.get(p.f.day)] += p.usd;
        if (p.kinds) for (const k of KINDS) kinds[k] += p.kinds[k] || 0;
        models[p.f.model] = (models[p.f.model] || 0) + p.usd;
        agents[p.f.agent] = (agents[p.f.agent] || 0) + p.usd;
        heatSum.set(rowOf(p.f), (heatSum.get(rowOf(p.f)) || 0) + p.usd);
    }
    const order = ranked(heatSum);
    const stages = order.length > HEAT ? [...order.slice(0, HEAT), OTHER] : order;
    const index = new Map(stages.map((s, i) => [s, i]));
    const cells = stages.map(() => days.map(() => 0));
    for (const p of parts) {
        const i = index.has(rowOf(p.f)) ? index.get(rowOf(p.f)) : index.get(OTHER);
        cells[i][at.get(p.f.day)] += p.usd;
    }
    return {
        label,
        daily: days.map((day, i) => ({ day, usd: r4(daily[i]) })),
        kinds: roundMap(kinds), models: roundMap(models), agents: roundMap(agents),
        heat: { stages, days, cells: cells.map((c) => c.map(r4)) },
    };
}

function spendOf(model, q, nowMs) {
    const query = q || {};
    const n = RANGES.includes(Number(query.days)) ? Number(query.days) : 30;
    const by = BYS.includes(query.by) ? query.by : 'task';
    const account = typeof query.account === 'string' && query.account && query.account !== 'all' ? query.account : null;
    const days = rangeDays(n, Number.isFinite(nowMs) ? nowMs : Date.now());
    const at = new Map(days.map((d, i) => [d, i]));
    const parts = [];
    for (const f of factsOf(model, account)) {
        if (at.has(f.day)) parts.push(...partsOf(f, by));
    }
    const groups = new Map();
    for (const p of parts) {
        let g = groups.get(p.key);
        if (!g) {
            g = { key: p.key, label: labelFor(p.key, by, p.f), usd: 0, main: 0, agent: 0, spark: days.map(() => 0), parts: [] };
            groups.set(p.key, g);
        }
        g.usd += p.usd;
        g[p.f.who] += p.usd;
        g.spark[at.get(p.f.day)] += p.usd;
        g.parts.push(p);
    }
    const order = ranked(new Map([...groups].map(([k, g]) => [k, g.usd]))).map((k) => groups.get(k));
    const total = order.reduce((s, g) => s + g.usd, 0);
    const rest = order.slice(TOP);
    const sel = typeof query.row === 'string' && groups.has(query.row) ? groups.get(query.row) : null;
    return {
        days: n, by, account, total: r4(total), avgPerDay: r4(total / n),
        rows: order.slice(0, TOP).map((g) => ({
            key: g.key, label: g.label, usd: r4(g.usd), pct: total > 0 ? r4(g.usd / total) : 0,
            main: r4(g.main), agent: r4(g.agent), spark: g.spark.map(r4),
            prices: by === 'model' ? priceOf(g.key) : null,
        })),
        other: { n: rest.length, usd: r4(rest.reduce((s, g) => s + g.usd, 0)) },
        selected: sel ? sel.key : null,
        detail: detailOf(sel ? sel.parts : parts, days, sel ? sel.label : '全部', by),
    };
}

module.exports = { KINDS, rangeDays, factsOf, spendOf };
```

4. Run it and watch it pass.

```
node --test tests/station-v3-spend.test.js
```

Expected: 15 tests pass.

5. Commit.

```
git add lib/station-v3-spend.js tests/station-v3-spend.test.js
git commit -m "feat: station v3 spendOf — split, top 8, prices, detail"
```

## Coverage

| promise | task |
|---|---|
| `spendOf(model, query)` sums 7, 30 or 90 days of `days[]` rows by task, kind, model, session, stage or agent type. It returns the top rows plus 其他, a 30-day sparkline per row, and the detail of the selected row: daily, kinds, models, agents, and the day × stage heat grid. | Task 1 (the `days[]` rows, the range), Task 2 (the split, top 8 plus 其他, the sparkline, the detail and heat grid) |
