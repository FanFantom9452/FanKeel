---
status: design-intent
task: task-20261111T131810
---

# 攔截日誌、誤判清理、plan 關卡交棒 — A 組（日誌、誤判、交棒）Implementation Plan

**Goal:** 每次 hook 攔下 tool call 就記一行日誌；用日誌與判決盤點修掉 11 種誤判；讓 plan 關卡成為交出方向盤的唯一一點，之後關卡與站內題走 (Recommended)、收不回來的動作排進收工清單、換站順序由 `task.js stage` 擋。
**Architecture:** 新檔 `lib/intercepts.js` 仿 `lib/timing.js` 寫 `<root>/.fankeel/build/intercepts/<UTC 日期>.jsonl`，由 `lib/hook.js` 的 `refuse()` 與一支新的 `intercept()` 寫入，guard／gate／stop 直接寫 stdout 的地方各補一次呼叫；誤判在 `lib/guard.js` 內修正規則；交棒是 `lib/stages.js` 的固定四個關卡選項，`hooks/resume.js` 依答案寫 `handoverAt` 與預答，`registry.gateClose` 寫 `gateAnswered`，`scripts/task.js stage` 依它擋錯序換站。落地順序：日誌（Task 1-3）→ 誤判（Task 4-6）→ 交棒（Task 7-12）。
**Tech Stack:** Node >= 22.13，零依賴，`node:test`。
**Spec:** [2026-11-11-plan-handover-design.md](2026-11-11-plan-handover-design.md)

索引：[2026-11-11-plan-handover-index.md](2026-11-11-plan-handover-index.md)，本檔是 A 列。B 組只讀 `lib/intercepts.js`（Task 1 完成後可開始），C 組寫本組做出的行為。

## Global Constraints

- Node `>=22.13`，`package.json` 沒有 dependencies，不得新增任何依賴。
- `npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；`test:fast` 另加 `--test-skip-pattern=@slow`。被派出的 implementer 只跑自己的測試檔（`node --test tests/<file>.test.js`），全套由父 session 跑。
- CONTRIBUTING.md：`lib/` 永不 require `scripts/` 或 `hooks/`；每個 hook 在每條路徑都 exit 0（`lib/hook.js:19-23`）；每個 export 都要有 importer（測試算，解構 require 也算；`tests/source.test.js`）；新檔要先 `git add` 才會被 `tests/source.test.js` 看到；版本只經 `scripts/version.js` 改。
- 縮排：`lib/`、`hooks/`、`scripts/task.js` 4 格；`scripts/sessions.js` 2 格；測試跟各自檔案。每檔開頭 `'use strict';`。
- 測試的暫存目錄一律用 `tests/tmp.js` 的 `tmp(prefix)`，不碰系統 temp。
- 注入的 stage rules 區塊上限 2400 字元（`tests/render.test.js`）；新規則文字要短。
- `lib/timing.js` 的 `SLOW_MS = 2000`；日誌寫入在 hook 的工作做完之後，失敗一律吞掉，hook 的 stdout 與 exit code 不得因日誌改變（spec §1 第三個 bullet）。
- 日誌列 `at` 是 ISO 8601 字串（`new Date().toISOString()`），B 組頁面用 `Date.parse` 讀。日檔名是 `at` 的 UTC 日期，由 `lib/intercepts.js` 內部的 `dayOf` 算（不 export，不在索引的介面裡）；B 組只經 `summary`、`read` 讀日誌。
- `scripts/task.js` 1997 行，超過 READ_CAP 1500，`Modify:` 一律寫範圍 `scripts/task.js:a-b`。

## Risks

- spec 字面的 `cd build && rm -f "$S/a.tmp"`，若 `$S` 是在更早一次 Bash 呼叫裡設的，hook 看不到它的值，仍會問；只有同一行 `S=<絕對 scratch 路徑> && …` 會放行 — Task 4 — 先跑 Task 4 測試裡的同行版本與「前一次呼叫設 S」版本，確認後者仍回 `delete`，並把這點寫進 Task 4 commit message。
- `bench/` 也直接連跑 `task.js stage`，Task 9 加上換站順序檢查後它沒有作答紀錄，會被擋；本組沒有檢查 `bench/`（不在 suite 內） — Task 9 — 先 `grep -rn "task.js.*stage\|'stage'" bench/` 看有沒有呼叫，有的話在報告裡列出，不在本組修。
- `lib/plain.js` 與 `lib/handoff.js` 不在索引 A 列的檔案清單，但 Task 5、Task 7 必須改它們 — Task 5、Task 7 — 兩檔都沒有其他組寫，先確認 B、C 兩份計畫的 Files 沒有列它們。
- stage rules 2400 字元上限 — Task 5、Task 7 — 改完先跑 `node --test tests/render.test.js`。
- `hooks/inject.js` 的 `clearAway` 在使用者下一句話仍清掉 `stopped`（不是本組的檔），交棒後排隊的項目可能在 land 前被清 — Task 11 — 收工清單在進 land 時從當時的 `stopped` 寫出，先讀 `hooks/inject.js:280-300` 確認 `queued.sh` 路徑是 `dirFor(root, mine)/queued.sh`，兩邊同一個檔。
- `hooks/resume.js` 在 `renderResume` 回空字串時於 `if (!context) return;` 提前返回，`gateClose` 不會跑 — Task 9 — 把 `gateClose`／`touch` 的 try 區塊搬到 `if (!context) return;` 之前。
- 既有 `tests/guard-launch-exe.test.js`、`tests/guard-split.test.js`、`tests/guard-preanswer.test.js`、`tests/guard-false-positives.test.js` 必須保持綠 — Task 4、Task 10 — 改 `lib/guard.js` 前後各跑一次這四檔。
- 重放驗收是近似的：盤點表 §4 的指令摘要只留前 80 字，截斷的指令可能重放出不同結果 — Task 4 — 只對摘要長度 < 80 的列下斷言，其餘列只列出差異。
- Task 5 的 200ms 測試受機器速度影響：hook 啟動慢於 200ms 時訊息已在，測不到重讀 — Task 5 — 測試另加一條「hook 讀到時訊息不在、300ms 內出現」的單元測試直接測 `waitForPlain`。
- 現有測試直接連跑 `task.js stage` 的 fixture 要補 `gateAnswered`：relay 實測 14 檔／50 條／13 個 helper，本組依那份名單改，名單之外若還有，跑 `npm run test:fast` 才會現形 — Task 9 — 父 session 跑 fast suite 時把新紅的檔加進 Task 9。

## Task 1: `lib/intercepts.js` — 日誌的寫、讀與彙總

**Files:**
- Modify: `lib/intercepts.js` — 新檔：record、read、summary、dirFor、rowOf、ruleOf、DECISIONS
- Read: `lib/timing.js` — 複製 record／read 的寫法
- Test: `tests/intercepts.test.js`

**Interfaces:**
- Consumes: none
- Produces: `record(root, row) → boolean`（從不丟例外；沒有 `<root>/.fankeel` 回 false 且不建檔）；`dirFor(root) → string`（`<root>/.fankeel/build/intercepts`）；`read(root, day) → row[]`（壞行略過）；`summary(root, {since, until, session, task}) → {total, byRule: [{hook, rule, n, decisions}], recent: row[≤10]}`；`since`、`until` 是 `YYYY-MM-DD`，兩端都含、各自可省；省略 `session` 或 `task`（`null`／`undefined`）就不依它篩，`task: ''` 只取沒有 task 的列；無檔 `{total: 0, byRule: [], recent: []}`，讀檔失敗多 `error`；`rowOf({at, payload, data, hook, rule, decision, digest}) → row`；`ruleOf(reason) → string`；`DECISIONS = ['deny', 'ask', 'block', 'queued', 'answered']`。row 欄位 `{at, session, task, agent, stage, hook, rule, decision, digest, mode}`，`at` 是 ISO 字串。

**Dispatch:** implementer, opus, high

1. Write the failing test. Create `tests/intercepts.test.js`:

In `tests/intercepts.test.js`:

```js
'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §1: one line per
// intercepted tool call, one file per UTC day, never changing the decision.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const lib = require('../lib/intercepts.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
const project = () => { const root = tmp('fankeel-intercepts-'); fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true }); return root; };
const row = (over) => Object.assign({ at: '2026-11-11T03:00:00.000Z', session: SID, task: 'task-20261111T131810', agent: '', stage: 'build', hook: 'guard', rule: 'delete', decision: 'ask', digest: 'rm -rf src', mode: 'preanswer' }, over);

test('record appends one line to the UTC day file and read gives it back', () => {
    const root = project();
    assert.equal(lib.record(root, row()), true);
    assert.equal(lib.record(root, row({ at: '2026-11-11T23:59:59.000Z' })), true);
    const file = path.join(lib.dirFor(root), '2026-11-11.jsonl');
    assert.equal(fs.readFileSync(file, 'utf8').trim().split('\n').length, 2);
    assert.equal(lib.read(root, '2026-11-11').length, 2);
    assert.equal(typeof lib.read(root, '2026-11-11')[0].at, 'string');
});

test('no .fankeel: false and nothing created; an unwritable directory: false, no throw', () => {
    const bare = tmp('fankeel-intercepts-bare-');
    assert.equal(lib.record(bare, row()), false);
    assert.equal(fs.existsSync(path.join(bare, '.fankeel')), false);
    const root = project();
    fs.mkdirSync(path.join(root, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'build', 'intercepts'), 'a file, not a directory');
    assert.equal(lib.record(root, row()), false);
});

test('a torn line is skipped', () => {
    const root = project();
    lib.record(root, row());
    fs.appendFileSync(path.join(lib.dirFor(root), '2026-11-11.jsonl'), '{"at":"2026-11-11T0\n');
    assert.equal(lib.read(root, '2026-11-11').length, 1);
});

test('summary groups by hook and rule, filters by session and task, newest ten first', () => {
    const root = project();
    for (let i = 0; i < 12; i++) lib.record(root, row({ at: '2026-11-11T03:00:' + String(i).padStart(2, '0') + '.000Z' }));
    lib.record(root, row({ rule: 'push', decision: 'queued' }));
    lib.record(root, row({ session: 'bbbbbbbb-0000-4000-8000-000000000002', task: '' }));
    const all = lib.summary(root, { since: '2026-11-11' });
    assert.equal(all.total, 14);
    const mine = lib.summary(root, { since: '2026-11-11', session: SID });
    assert.equal(mine.total, 13);
    assert.deepEqual(mine.byRule[0], { hook: 'guard', rule: 'delete', n: 12, decisions: { ask: 12 } });
    assert.equal(mine.byRule[1].decisions.queued, 1);
    assert.equal(mine.recent.length, 10);
    assert.ok(Date.parse(mine.recent[0].at) >= Date.parse(mine.recent[9].at));
    // task '' is the rows with no task, not "no filter": only the second session's row.
    assert.equal(lib.summary(root, { since: '2026-11-11', task: '' }).total, 1);
    assert.equal(lib.summary(root, { since: '2026-11-11', task: 'task-20261111T131810' }).total, 13);
});

test('until bounds the last day file; both ends are inclusive and either may be left out', () => {
    const root = project();
    lib.record(root, row({ at: '2026-11-10T23:59:59.000Z' }));
    lib.record(root, row({ at: '2026-11-11T00:00:00.000Z' }));
    lib.record(root, row({ at: '2026-11-12T00:00:00.000Z' }));
    assert.equal(lib.summary(root, { since: '2026-11-10', until: '2026-11-11' }).total, 2);
    assert.equal(lib.summary(root, { since: '2026-11-11', until: '2026-11-11' }).total, 1);
    assert.equal(lib.summary(root, { until: '2026-11-10' }).total, 1);
    assert.equal(lib.summary(root, {}).total, 3);
});

test('summary with no log is empty; an unreadable directory carries error', () => {
    assert.deepEqual(lib.summary(project(), { since: '2026-11-11' }), { total: 0, byRule: [], recent: [] });
    const root = project();
    fs.mkdirSync(path.join(root, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'build', 'intercepts'), 'not a directory');
    const out = lib.summary(root, { since: '2026-11-11' });
    assert.equal(out.total, 0);
    assert.equal(typeof out.error, 'string');
});

test('rowOf: task from started, mode from the record, digest one line of 200', () => {
    const payload = { session_id: SID, agent_type: 'fankeel-reader', tool_input: { command: 'rm -rf src\n' + 'x'.repeat(300) } };
    const data = { started: '2026-09-19T09:30:12.345Z', stage: 'build', active: true, preanswer: { answers: { build: 'Recommended' } } };
    const r = lib.rowOf({ at: '2026-11-11T03:00:00.000Z', payload, data, hook: 'guard', rule: 'delete', decision: 'ask' });
    assert.equal(r.task, 'task-20260919T093012');
    assert.equal(r.mode, 'preanswer');
    assert.equal(r.agent, 'fankeel-reader');
    assert.equal(r.digest.includes('\n'), false);
    assert.equal(r.digest.length, 200);
    assert.equal(lib.rowOf({ at: r.at, payload, data: null, hook: 'guard', decision: 'deny' }).task, '');
    assert.equal(lib.rowOf({ at: r.at, payload, data: null, hook: 'guard', decision: 'deny' }).rule, 'other');
    assert.equal(lib.rowOf({ at: r.at, payload, data: Object.assign({}, data, { handoverAt: '2026-11-11T02:00:00.000Z' }), hook: 'guard', decision: 'ask' }).mode, 'handover');
    assert.equal(lib.rowOf({ at: r.at, payload, data: Object.assign({}, data, { leavingAt: 1 }), hook: 'guard', decision: 'ask' }).mode, 'away');
    assert.equal(lib.rowOf({ at: r.at, payload, data: { started: data.started }, hook: 'guard', decision: 'ask' }).mode, 'present');
    const q = { session_id: SID, tool_input: { questions: [{ question: '進 build？' }] } };
    assert.equal(lib.rowOf({ at: r.at, payload: q, data: null, hook: 'gate', rule: 'x', decision: 'answered' }).digest, '進 build？');
});

test('ruleOf names the refusal from its words', () => {
    assert.equal(lib.ruleOf('fankeel: this is a subagent call (agent_id is set) with the read-only agent_type x'), 'read-only-agent');
    assert.equal(lib.ruleOf('fankeel: build is a controlled stage — this command writes'), 'controlled-stage');
    assert.equal(lib.ruleOf('fankeel: the user has not seen this gate\'s plain explanation.'), 'plain-unprinted');
    assert.equal(lib.ruleOf('fankeel: already awaiting a1 — another await'), 'one-await');
    assert.equal(lib.ruleOf('something new'), 'other');
});
```

2. Run it and watch it fail:

```
node --test tests/intercepts.test.js
```

Expected: `Cannot find module '../lib/intercepts.js'`.

3. Write the implementation. Create `lib/intercepts.js`:

In `lib/intercepts.js` (new file):

```js
'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §1: every time a hook
// stops a tool call, one JSON line in `.fankeel/build/intercepts/<UTC day>.jsonl`
// (ignored by `.fankeel/.gitignore`'s `build/`). Written by lib/hook.js after
// the hook's own output; read by scripts/sessions.js --intercepts and
// lib/station.js. Nothing here may throw, and nothing here changes a decision.

const fs = require('node:fs');
const path = require('node:path');

const DECISIONS = ['deny', 'ask', 'block', 'queued', 'answered'];
const DIGEST_MAX = 200;
const RECENT = 10;

function dirFor(root) {
    return path.join(root, '.fankeel', 'build', 'intercepts');
}

// `at` is an ISO 8601 string (the station page reads it with Date.parse).
function dayOf(at) {
    return new Date(Date.parse(at)).toISOString().slice(0, 10);
}

function record(root, row) {
    try {
        if (!fs.existsSync(path.join(root, '.fankeel'))) return false;
        const dir = dirFor(root);
        fs.mkdirSync(dir, { recursive: true });
        fs.appendFileSync(path.join(dir, dayOf(row.at) + '.jsonl'), JSON.stringify(row) + '\n');
        return true;
    } catch (e) {
        return false;
    }
}

function parseLines(text) {
    const rows = [];
    for (const line of text.split('\n')) {
        if (!line) continue;
        try {
            const r = JSON.parse(line);
            if (r && typeof r.at === 'string' && typeof r.hook === 'string') rows.push(r);
        } catch (e) { /* a torn line is not a row */ }
    }
    return rows;
}

function read(root, day) {
    try {
        return parseLines(fs.readFileSync(path.join(dirFor(root), day + '.jsonl'), 'utf8'));
    } catch (e) {
        return [];
    }
}

// The day files from `since` to `until` (YYYY-MM-DD, both inclusive, either left out). ENOENT is "no log yet"; any
// other failure is reported, never thrown, so a page can tell the two apart.
function summary(root, opts) {
    const o = opts || {};
    let names;
    try {
        names = fs.readdirSync(dirFor(root)).filter((n) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(n)).sort();
    } catch (e) {
        if (e && e.code === 'ENOENT') return { total: 0, byRule: [], recent: [] };
        return { total: 0, byRule: [], recent: [], error: String((e && e.message) || e) };
    }
    const rows = [];
    try {
        for (const n of names) {
            if (o.since && n.slice(0, 10) < o.since) continue;
            if (o.until && n.slice(0, 10) > o.until) continue;
            rows.push(...parseLines(fs.readFileSync(path.join(dirFor(root), n), 'utf8')));
        }
    } catch (e) {
        return { total: 0, byRule: [], recent: [], error: String((e && e.message) || e) };
    }
    // An omitted session or task (null or undefined) is no filter; task '' is the rows with no task.
    const kept = rows.filter((r) => (o.session == null || r.session === o.session) && (o.task == null || r.task === o.task));
    const groups = new Map();
    for (const r of kept) {
        const key = r.hook + '\0' + r.rule;
        const g = groups.get(key) || { hook: r.hook, rule: r.rule, n: 0, decisions: {} };
        g.n += 1;
        g.decisions[r.decision] = (g.decisions[r.decision] || 0) + 1;
        groups.set(key, g);
    }
    const byRule = [...groups.values()].sort((a, b) => b.n - a.n || a.hook.localeCompare(b.hook) || a.rule.localeCompare(b.rule));
    const recent = kept.slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, RECENT);
    return { total: kept.length, byRule, recent };
}

function taskOf(data) {
    const started = data && typeof data.started === 'string' ? data.started : '';
    return started ? 'task-' + started.replace(/[-:]/g, '').slice(0, 15) : '';
}

function modeOf(data) {
    if (data && Number.isFinite(data.leavingAt)) return 'away';
    if (data && typeof data.handoverAt === 'string' && data.handoverAt) return 'handover';
    if (data && data.preanswer && typeof data.preanswer === 'object' && data.preanswer.answers) return 'preanswer';
    return 'present';
}

function digestOf(payload, given) {
    const input = (payload && payload.tool_input) || {};
    const q = Array.isArray(input.questions) && input.questions[0] ? input.questions[0].question : '';
    const raw = given != null ? given : (input.command || q || input.file_path || '');
    return String(raw).replace(/\s+/g, ' ').trim().slice(0, DIGEST_MAX);
}

function rowOf(o) {
    const payload = o.payload || {};
    const data = o.data || null;
    return {
        at: o.at || new Date().toISOString(),
        session: typeof payload.session_id === 'string' ? payload.session_id : '',
        task: taskOf(data),
        agent: typeof payload.agent_type === 'string' ? payload.agent_type : '',
        stage: data && typeof data.stage === 'string' ? data.stage : '',
        hook: String(o.hook || ''),
        rule: String(o.rule || 'other'),
        decision: String(o.decision || ''),
        digest: digestOf(payload, o.digest),
        mode: modeOf(data),
    };
}

// The refusals lib/hook.js refuse() prints, named by their opening words.
const RULES = [
    [/read-only agent_type/, 'read-only-agent'],
    [/fankeel-brain .*git|git .*fankeel-brain/i, 'brain-git'],
    [/already awaiting/, 'one-await'],
    [/is a controlled stage/, 'controlled-stage'],
    [/handoff file/i, 'handoff-write'],
    [/fankeel-brain.*Write|Write.*fankeel-brain/, 'brain-write'],
    [/is not on stage\.agents/, 'stage-agents'],
    [/plain explanation/, 'plain-unprinted'],
    [/"plain"|`plain`/, 'plain-shape'],
    [/no report|holds no `json gate` block|does not exist/, 'no-report'],
    [/gate-19|header .* must be/, 'gate19-format'],
    [/patrol/i, 'patrol-report'],
    [/not the judgement waiting/, 'judgement-mismatch'],
    [/errors? in (?:the )?gate|gate-check/, 'gate-errors'],
    [/word for word/, 'not-word-for-word'],
    [/already answered/, 'already-answered'],
    [/unchanged/, 'unchanged'],
    [/away|holding/i, 'away-hold'],
];
function ruleOf(reason) {
    const text = String(reason || '');
    const hit = RULES.find(([re]) => re.test(text));
    return hit ? hit[1] : 'other';
}

module.exports = { DECISIONS, dirFor, record, read, summary, rowOf, ruleOf };
```

4. Run it and watch it pass:

```
node --test tests/intercepts.test.js
```

5. Commit: `git add lib/intercepts.js tests/intercepts.test.js && git commit -m "feat: lib/intercepts.js, one line per intercepted tool call"`.

## Task 2: 掛上共同出口 — `refuse()`、guard 硬停、stop block

**Files:**
- Modify: `lib/hook.js` — `run()` 記下 input 與 hook 名；新 `intercept(rule, decision, extra)`；`refuse(reason, rule)` 印完後記一行
- Modify: `hooks/guard.js` — 硬停（219-231）、`emitCommit`（92-111）、profile Edit（281-297）、collision verdict（339-345）各記一行
- Modify: `hooks/stop.js` — block（89-98）記一行
- Read: `lib/intercepts.js` — `record`、`rowOf`、`ruleOf`
- Read: `lib/registry.js` — `launchRoot`、`findStateRoot`、`readSession`
- Test: `tests/intercepts.test.js`

**Interfaces:**
- Consumes: Task 1 的 `record(root, row)`、`rowOf(o)`、`ruleOf(reason)`
- Produces: `require('lib/hook.js').intercept(rule: string|null, decision: string, extra?: {digest?, reason?}) → boolean`，從不丟例外；`refuse(reason: string, rule?: string)`。Task 12 用 `intercept('handover'|'preanswer', 'answered', {digest})`。

**Dispatch:** implementer, opus, high

1. Write the failing tests. Append to `tests/intercepts.test.js`:

In `tests/intercepts.test.js`, after the last test:

```js
const { spawnSync } = require('node:child_process');
const HOOKS = path.join(__dirname, '..', 'hooks');

function seeded(over) {
    const root = tmp('fankeel-intercepts-hook-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }, over)) + '\n');
    return root;
}
function hook(name, root, payload) {
    return spawnSync(process.execPath, [path.join(HOOKS, name + '.js')], {
        cwd: root, encoding: 'utf8', input: JSON.stringify(Object.assign({ session_id: SID, cwd: root }, payload)),
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    });
}
const lines = (root) => {
    try {
        return fs.readdirSync(lib.dirFor(root)).flatMap((n) => fs.readFileSync(path.join(lib.dirFor(root), n), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
    } catch (e) { return []; }
};
const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };

test('guard: rm -rf src while pre-answered writes exactly one row; a command let through writes none', () => {
    const root = seeded(PRE);
    const r = hook('guard', root, { tool_name: 'Bash', tool_input: { command: 'rm -rf src' } });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /"permissionDecision":"ask"/);
    const rows = lines(root);
    assert.equal(rows.length, 1);
    assert.deepEqual([rows[0].hook, rows[0].rule, rows[0].decision, rows[0].mode, rows[0].task], ['guard', 'delete', 'ask', 'preanswer', 'task-20260919T093012']);
    hook('guard', root, { tool_name: 'Bash', tool_input: { command: 'git status' } });
    assert.equal(lines(root).length, 1);
});

test('guard: a log that cannot be written leaves stdout and exit code as they were', () => {
    const plain = seeded(PRE);
    const blocked = seeded(PRE);
    fs.mkdirSync(path.join(blocked, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(blocked, '.fankeel', 'build', 'intercepts'), 'a file');
    const a = hook('guard', plain, { tool_name: 'Bash', tool_input: { command: 'rm -rf src' } });
    const b = hook('guard', blocked, { tool_name: 'Bash', tool_input: { command: 'rm -rf src' } });
    assert.equal(b.stdout, a.stdout);
    assert.equal(b.status, a.status);
});

test('no .fankeel at all: the hook creates nothing', () => {
    const bare = tmp('fankeel-intercepts-none-');
    hook('guard', bare, { tool_name: 'Bash', tool_input: { command: 'rm -rf src' }, agent_id: 'a1', agent_type: 'fankeel-reader' });
    assert.equal(fs.existsSync(path.join(bare, '.fankeel')), false);
});

test('refuse(): a read-only agent writing is one deny row named read-only-agent', () => {
    const root = seeded({});
    hook('guard', root, { tool_name: 'Bash', agent_id: 'a1', agent_type: 'fankeel-reader', tool_input: { command: 'echo x > a.txt' } });
    const rows = lines(root);
    assert.equal(rows.length, 1);
    assert.deepEqual([rows[0].rule, rows[0].decision, rows[0].agent], ['read-only-agent', 'deny', 'fankeel-reader']);
});

test('every row carries the session task, or an empty string with no task', () => {
    const root = seeded(PRE);
    hook('guard', root, { tool_name: 'Bash', tool_input: { command: 'rm -rf src' } });
    assert.equal(lines(root)[0].task, 'task-20260919T093012');
    const none = seeded({ active: false, started: undefined });
    hook('guard', none, { tool_name: 'Bash', agent_id: 'a1', agent_type: 'fankeel-reader', tool_input: { command: 'echo x > a.txt' } });
    assert.equal(lines(none)[0].task, '');
});

test('stop: a block is one row', () => {
    const root = seeded({});
    const transcript = path.join(root, 't.jsonl');
    const record = 'fankeel — judgement filed: x.md\n\nreply:\njudged: Which?\nmodel: m\nfiled: x.md\n\n選 b。';
    fs.writeFileSync(transcript, [
        JSON.stringify({ type: 'user', message: { role: 'user', content: '/fankeel-ask x' } }),
        JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't', content: record }] } }),
    ].join('\n') + '\n');
    const r = hook('stop', root, { hook_event_name: 'Stop', transcript_path: transcript, last_assistant_message: 'done' });
    assert.match(r.stdout, /"decision":"block"/);
    const rows = lines(root).filter((x) => x.hook === 'stop');
    assert.equal(rows.length, 1);
    assert.deepEqual([rows[0].rule, rows[0].decision], ['judgement-reply', 'block']);
});
```

2. Run them and watch them fail: `node --test tests/intercepts.test.js` — the five hook tests fail (no rows written).

3. Write the implementation.

In `lib/hook.js`, replace `run` and `refuse`, and add `intercept`:

```js
// What this run was handed and which hook it is, for intercept() below.
let current = null;

function run(main) {
    let input = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => { input += chunk; });
    process.stdin.on('end', () => {
        const t0 = Date.now();
        current = { input, hook: require('node:path').basename(process.argv[1] || '', '.js') };
        try {
            main(input);
        } catch (e) {
            // The reason is at the call site. What is here is that there is one.
        } finally {
            stamp(input, t0);
        }
    });
    process.stdin.on('error', () => {});
}

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §1: one row in
// `.fankeel/build/intercepts/<day>.jsonl` (lib/intercepts.js) per stopped
// tool call, written after the hook printed its decision. Never throws and
// never prints: rootFor would print, so the root is found without it.
function intercept(rule, decision, extra) {
    try {
        if (!current) return false;
        const payload = parse(current.input);
        if (!payload) return false;
        const registry = require('./registry.js');
        const launch = registry.launchRoot(payload);
        const root = registry.findStateRoot(launch) || launch;
        let data = null;
        try { data = registry.readSession(root, payload.session_id); } catch (e) { /* no record: task '' */ }
        const lib = require('./intercepts.js');
        const more = extra || {};
        return lib.record(root, lib.rowOf({
            at: new Date().toISOString(), payload, data, hook: current.hook,
            rule: rule || lib.ruleOf(more.reason), decision, digest: more.digest,
        }));
    } catch (e) {
        return false;
    }
}

function refuse(reason, rule) {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: deny(reason) }));
    intercept(rule || null, 'deny', { reason });
}

module.exports = { run, parse, deny, refuse, intercept };
```

In `hooks/guard.js`, change the require on line 22 to `const { run, parse, refuse, intercept } = require('../lib/hook.js');`, then in `emitCommit` replace the write on line 108:

```js
    process.stdout.write(JSON.stringify({ hookSpecificOutput: verdict }));
    if (verdict.permissionDecision === 'ask' || verdict.permissionDecision === 'deny') {
        intercept(stop && verdict.permissionDecisionReason === stop ? null : 'sensitive', verdict.permissionDecision === 'deny' && stop && verdict.permissionDecisionReason === stop ? 'queued' : verdict.permissionDecision, { reason: verdict.permissionDecisionReason });
    }
```

In `hooks/guard.js`, the hard stop (lines 222-231) becomes:

```js
        const emitted = emitCommit(root, mine, payload, stop, decision);
        if (!emitted && stop) {
            process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: stop } }));
        }
        if (hit && (!emitted || emitted === 'ask')) {
            if (!emitted) intercept(hit, decision === 'deny' ? 'queued' : 'ask', { digest: command });
            const extra = away
                ? { why: input.description, cwd: payload.cwd, head: payload.cwd ? headAt(payload.cwd) : null, queued: true }
                : { why: input.description, cwd: payload.cwd };
            try { registry.setStopped(root, payload.session_id, hit, command, extra); } catch (e) { /* housekeeping */ }
        }
        return;
```

and `emitCommit`'s own intercept above names the rule `hit` when the stop is the output — so pass it in: change the signature to `function emitCommit(root, mine, payload, stop, decision = 'ask', hit = null)`, call it as `emitCommit(root, mine, payload, stop, decision, hit)`, and use `hit` in place of `null` in its intercept call:

In `hooks/guard.js`:

```js
        intercept(stop && verdict.permissionDecisionReason === stop ? hit : 'sensitive', verdict.permissionDecision === 'deny' && stop && verdict.permissionDecisionReason === stop ? 'queued' : verdict.permissionDecision, { reason: verdict.permissionDecisionReason });
```

In `hooks/guard.js`, the profile Edit stop (line 288) gets its row right after the write:

```js
            process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: away ? 'deny' : 'ask', permissionDecisionReason: stop } }));
            intercept('rules', away ? 'queued' : 'ask', { digest: payload.tool_name + ' ' + targetOf(payload) });
```

In `hooks/guard.js`, after the collision verdict write (line 345):

```js
    intercept('claim', verdict.decision, { digest: payload.tool_name + ' ' + file });
```

In `hooks/stop.js`, change the require on line 31 to `const { run, parse, intercept } = require('../lib/hook.js');` and the block (lines 89-98) to:

```js
    if (payload.stop_hook_active !== true) {
        let reason = refusal(mine, payload.transcript_path);
        let rule = reason ? 'idle-stage' : null;
        // judge-12: a turn that filed a judgement reports it in record's block.
        if (!reason) {
            try { reason = askReplyReason(payload.transcript_path, payload.last_assistant_message); } catch (e) { /* housekeeping */ }
            if (reason) rule = 'judgement-reply';
        }
        if (reason) {
            process.stdout.write(JSON.stringify({ decision: 'block', reason }));
            intercept(rule, 'block', { digest: reason });
            return;
        }
    }
```

If `hooks/stop.js` returns before line 89 for a session with no active record (check `mine` handling above line 80), the stop test seeds `active: true` — keep the seed as written and confirm the hook reaches the block.

4. Run: `node --test tests/intercepts.test.js` passes; also run `node --test tests/guard-split.test.js tests/guard-preanswer.test.js tests/stop-ask-reply.test.js` to see the old outputs unchanged.

5. Commit: `git commit -am "feat: hooks write one intercept row per stopped call"`.

## Task 3: `scripts/sessions.js --intercepts`

**Files:**
- Modify: `scripts/sessions.js` — `parseArgs` 加 `intercepts`／`session`／`task`／`root`；`main` 在最前面處理 `--intercepts`；新 `interceptsReport`
- Read: `lib/intercepts.js` — `summary`、`DECISIONS`
- Read: `lib/registry.js` — `findStateRoot`
- Test: `tests/sessions-intercepts.test.js`

**Interfaces:**
- Consumes: Task 1 的 `summary(root, {since, until, session, task})`、`DECISIONS`
- Produces: CLI `node scripts/sessions.js --intercepts [--since <YYYY-MM-DD>] [--until <YYYY-MM-DD>] [--session <id>] [--task <id>] [--root <dir>]`（`--until` 含當天；`--task ''` 只算沒有 task 的列；不給 `--session`／`--task` 不篩）；每列 `<hook>  <rule>  <n>  <decision>=<n>,…`（decision 依 DECISIONS 順序，只印非零），最後一列 `total <n>`；空時只印 `沒有攔截`；讀不到時印 `攔截日誌讀不到：<訊息>`。`interceptsReport(root, {since, until, session, task}) → string`（exported）。

**Dispatch:** implementer, opus, high

1. Write the failing test.

In `tests/sessions-intercepts.test.js` (new file):

```js
'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §1: the CLI summary
// of the intercept log, the same summary() the station reads.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const lib = require('../lib/intercepts.js');
const { main, interceptsReport } = require('../scripts/sessions.js');

const A = 'aaaaaaaa-0000-4000-8000-000000000001';
const B = 'bbbbbbbb-0000-4000-8000-000000000002';
function project() {
    const root = tmp('fankeel-sessions-intercepts-');
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    const row = (o) => lib.record(root, Object.assign({ at: '2026-11-11T03:00:00.000Z', session: A, task: 'task-20261111T131810', agent: '', stage: 'build', hook: 'guard', rule: 'delete', decision: 'ask', digest: 'rm -rf src', mode: 'preanswer' }, o));
    row({}); row({ decision: 'queued' }); row({ hook: 'gate', rule: 'plain-unprinted', decision: 'deny', session: B, task: '' });
    return root;
}

test('one line per hook and rule, then the total', async () => {
    const root = project();
    const out = await main(['--intercepts', '--root', root, '--since', '2026-11-11']);
    assert.deepEqual(out.split('\n'), ['guard  delete  2  ask=1,queued=1', 'gate  plain-unprinted  1  deny=1', 'total 3']);
});

test('the total equals the line count of the day file', async () => {
    const root = project();
    const text = fs.readFileSync(path.join(lib.dirFor(root), '2026-11-11.jsonl'), 'utf8');
    const out = await main(['--intercepts', '--root', root]);
    assert.equal(out.split('\n').pop(), 'total ' + text.trim().split('\n').length);
});

test('--session and --task narrow it', () => {
    const root = project();
    assert.equal(interceptsReport(root, { session: A }).split('\n').pop(), 'total 2');
    assert.equal(interceptsReport(root, { task: 'task-20261111T131810' }).split('\n').pop(), 'total 2');
    assert.equal(interceptsReport(root, { task: '' }).split('\n').pop(), 'total 1');
});

test('--until is inclusive; a day before the log is empty', async () => {
    const root = project();
    assert.equal((await main(['--intercepts', '--root', root, '--until', '2026-11-11'])).split('\n').pop(), 'total 3');
    assert.equal(await main(['--intercepts', '--root', root, '--until', '2026-11-10']), '沒有攔截');
});

test('empty prints one line; unreadable says so', async () => {
    const empty = tmp('fankeel-sessions-intercepts-empty-');
    fs.mkdirSync(path.join(empty, '.fankeel'), { recursive: true });
    assert.equal(await main(['--intercepts', '--root', empty]), '沒有攔截');
    fs.mkdirSync(path.join(empty, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(empty, '.fankeel', 'build', 'intercepts'), 'x');
    assert.match(await main(['--intercepts', '--root', empty]), /^攔截日誌讀不到：/);
});
```

2. Run it and watch it fail: `node --test tests/sessions-intercepts.test.js` — `interceptsReport` is not a function.

3. Write the implementation.

In `scripts/sessions.js`, replace `parseArgs` (lines 148-157):

```js
function parseArgs(argv) {
  const { values } = parseArgv({
    args: argv, strict: false, allowPositionals: true,
    options: {
      'config-dir': { type: 'string' }, project: { type: 'string' }, since: { type: 'string' }, breakdowns: { type: 'boolean' }, waits: { type: 'boolean' },
      intercepts: { type: 'boolean' }, until: { type: 'string' }, session: { type: 'string' }, task: { type: 'string' }, root: { type: 'string' },
    },
  });
  const configDir = values['config-dir'] || process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  const since = values.since ? Date.parse(values.since) : null;
  if (Number.isNaN(since)) throw new Error('--since takes a date, YYYY-MM-DD.');
  if (values.until && Number.isNaN(Date.parse(values.until))) throw new Error('--until takes a date, YYYY-MM-DD.');
  // `--task ''` stays '' (the rows with no task); no --task at all is null, no filter.
  return {
    configDir, project: values.project || null, since, breakdowns: Boolean(values.breakdowns), waits: Boolean(values.waits),
    intercepts: Boolean(values.intercepts), sinceDay: values.since || null, untilDay: values.until || null,
    session: values.session || null, task: values.task == null ? null : values.task, root: values.root || null,
  };
}

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §1: the intercept
// log by hook and rule, from lib/intercepts.js summary() — the one the station reads.
function interceptsReport(root, opts) {
  const { summary, DECISIONS } = require('../lib/intercepts.js');
  const o = opts || {};
  const s = summary(root, { since: o.since || null, until: o.until || null, session: o.session || null, task: o.task == null ? null : o.task });
  if (s.error) return '攔截日誌讀不到：' + s.error;
  if (!s.total) return '沒有攔截';
  const lines = s.byRule.map((g) => g.hook + '  ' + g.rule + '  ' + g.n + '  '
    + DECISIONS.filter((d) => g.decisions[d]).map((d) => d + '=' + g.decisions[d]).join(','));
  lines.push('total ' + s.total);
  return lines.join('\n');
}
```

In `scripts/sessions.js`, at the top of `main` (line 298), before `const dir = dirFor(opts);`:

```js
  const opts = parseArgs(argv);
  if (opts.intercepts) {
    const root = opts.root || require('../lib/registry.js').findStateRoot(process.cwd()) || process.cwd();
    return interceptsReport(root, { since: opts.sinceDay, until: opts.untilDay, session: opts.session, task: opts.task });
  }
```

(the existing `const opts = parseArgs(argv);` line is the first of these, not a second one), and extend the exports on line 361:

In `scripts/sessions.js`:

```js
module.exports = { parseArgs, dirFor, percentile, processFile, main, kindOf, waitsOf, summariseWaits, waitsReport, interceptsReport };
```

Note `byRule` ties sort by hook name: `gate` before `guard` only when the counts tie; in the first test `guard` has 2 and leads.

4. Run: `node --test tests/sessions-intercepts.test.js`.

5. Commit: `git add tests/sessions-intercepts.test.js && git commit -am "feat: sessions.js --intercepts"`.

## Task 4: `lib/guard.js` 誤判 — launch、delete、merge、rules、寫入判定

**Files:**
- Modify: `lib/guard.js` — HARD_STOPS.launch 的 `start`、`noteLine`、`preanswerHit` 的 text、`freeDelete` 的同行 scratch 變數、`rulesEdit` 的分段與變數、`writesFiles` 的 heredoc／eval／sed／tee；新 export `writesOnlyUnder`、`shellSegments`
- Test: `tests/guard-false-positives.test.js`

**Interfaces:**
- Consumes: none
- Produces: `writesOnlyUnder(command: string, dir: string, cwd?: string) → boolean` — 每個寫入目標都在 `dir` 底下才 true，有任何認不得的寫法就 false；`shellSegments(text) → string[]` — 依 `&& || ; | \n` 在引號外切段。Task 10 用 `writesOnlyUnder`。

**Dispatch:** implementer, opus, high

1. Write the failing tests. Append to `tests/guard-false-positives.test.js`:

In `tests/guard-false-positives.test.js`, after the last test:

```js
const { writesFiles, writesOnlyUnder } = require('../lib/guard.js');

test('launch: Start-Sleep and a JS word start run; Start-Process and a GUI exe still stop', () => {
    for (const c of [
        'Start-Sleep -Seconds 10; Get-CimInstance Win32_Process | Select-Object Name',
        'node -e "const start = 1"',
        'node -e "const t = 1; start()"',
        'ls "C:/tools/tool.exe"',
    ]) assert.equal(kind(c), null, c);
    for (const c of ['Start-Process notepad', 'cmd /c start notepad', 'notepad.exe', 'x; start notepad'])
        assert.equal(kind(c), 'launch', c);
});

test('delete: a same-line scratch variable runs; rm -rf src and an earlier-call $S still stop', () => {
    const S = 'F:/ymlab/fankeel/.fankeel/build/task-20261111T131810/scratch';
    assert.equal(kind('S=' + S + ' && cd build && rm -f "$S/a.tmp"'), null);
    assert.equal(kind('S="' + S + '" && rm -rf "$S/probe"'), null);
    assert.equal(kind('cd build && rm -f "$S/a.tmp"'), 'delete');
    assert.equal(kind('S=' + S + ' && rm -f "$S/../../lib/a.js"'), 'delete');
    assert.equal(kind('S=F:/ymlab/fankeel/lib && rm -f "$S/a.js"'), 'delete');
    assert.equal(kind('rm -rf src'), 'delete');
});

test('merge: a todo.js note quoting git merge and backticks runs; git merge --no-ff still stops', () => {
    for (const c of [
        "node F:/ymlab/fankeel/scripts/todo.js new 'land: `git merge --no-ff fk/x` 之後再收'",
        'node "F:/ymlab/fankeel/scripts/todo.js" new "merge 之後要收工"',
    ]) assert.equal(kind(c), null, c);
    assert.equal(kind('git merge --no-ff x'), 'merge');
    assert.equal(kind('node F:/ymlab/fankeel/scripts/todo.js new x && git merge --no-ff y'), 'merge');
});

test('rules: reading profile.json runs; writing it still stops', () => {
    for (const c of [
        'grep -n "preanswer\\|profile.json" lib/profile.js',
        'P=.fankeel/profile.json; cat "$P"',
        'P=.fankeel/profile.json && jq . "$P"',
    ]) assert.equal(kind(c), null, c);
    for (const c of [
        'P=.fankeel/profile.json; echo {} > "$P"',
        'echo {} > .fankeel/profile.json',
        "sed -i 's/a/b/' .fankeel/profile.json",
    ]) assert.equal(kind(c), 'rules', c);
});

test('writesFiles: reads that look like writes are reads; real writes stay writes', () => {
    for (const c of [
        "sed -n '1,5p' a.js; grep -i x b.js",
        "cat <<'EOF'\na > b\nEOF",
        "node - <<'EOF'\nif (a > b) console.log(1)\nEOF",
        'node -e "const s = `${a}`; console.log(a > b)"',
        'grep -n "a > b" lib/x.js',
        'echo hi | tee /dev/stderr',
        'node "F:/ymlab/fankeel-dist/scripts/context.js" add "the gate > the page" --at lib/a.js:1 --session s',
    ]) assert.equal(writesFiles(c), false, c);
    for (const c of [
        "sed -i 's/a/b/' x.js",
        'echo x > a.txt',
        "cat <<'EOF' > out.md\nhi\nEOF",
        "node - <<'EOF'\nrequire('fs').writeFileSync('a', 'b')\nEOF",
        "bash <<'EOF'\necho x > a.txt\nEOF",
        'node -e "require(\'child_process\').execSync(\'rm -rf x\')"',
        'echo hi | tee out.txt',
    ]) assert.equal(writesFiles(c), true, c);
});

test('writesOnlyUnder: every write target inside the dir, or false', () => {
    const S = 'F:/ymlab/fankeel/.fankeel/build/task-20261111T131810/scratch';
    assert.equal(writesOnlyUnder('echo x > ' + S + '/a.txt', S, 'F:/ymlab/fankeel'), true);
    assert.equal(writesOnlyUnder('node F:/ymlab/fankeel/scripts/commit.js -m m > "' + S + '/commit.log" 2>&1', S, 'F:/ymlab/fankeel'), true);
    assert.equal(writesOnlyUnder('mkdir -p ' + S + '/repo && cp lib/a.js ' + S + '/repo/a.js', S, 'F:/ymlab/fankeel'), true);
    assert.equal(writesOnlyUnder('echo x > a.txt', S, 'F:/ymlab/fankeel'), false);
    assert.equal(writesOnlyUnder('echo x > ' + S + '/../a.txt', S, 'F:/ymlab/fankeel'), false);
    assert.equal(writesOnlyUnder("sed -i 's/a/b/' " + S + '/a.txt', S, 'F:/ymlab/fankeel'), false);
});
```

2. Run them and watch them fail: `node --test tests/guard-false-positives.test.js`.

3. Write the implementation, in `lib/guard.js`.

(a) launch. In `lib/guard.js`, HARD_STOPS.launch.re (line 436): the alternative that ends in start\b now ends in a lookahead, so Start-Sleep, `start = 1` and `start()` stop matching and `start notepad` does not. Leave the `.exe` alternative and its allow list as they are. The alternative becomes:

```js
(?:^|[;&|(]\s*|\bcmd(?:\.exe)?\s+\/[ck]\s+)start(?![\w-]|\s*[=(])
```

(b) merge and notes, in `lib/guard.js` replace `noteLine` (lines 390-394):

```js
// A quoted script path (`node "F:/x/scripts/todo.js" new …`) is the same call
// as an unquoted one; only a double-quoted span can run `$(` or a backtick.
function noteLine(command) {
    const call = command.replace(/^(\s*node(?:\.exe)?[ \t]+)(["'])([^"'\n]*\bscripts[\/\\]\w+\.js)\2/, '$1$3');
    if (/\\['"]|\0/.test(call)) return false;
    if ((call.match(QUOTED) || []).some((s) => s[0] === '"' && /\$\(|`/.test(s))) return false;
    const masked = call.replace(QUOTED, (m) => (m[0] === '\\' ? m : '\0'));
    return masked.split('&&').every(fankeelCall);
}
```

(`maskQuoted` refuses to mask a single-quoted span holding a backtick only through its `/`["']/` check; masking here directly keeps a `'…`git merge`…'` note a note.) In `preanswerHit` (line 701) replace `const text = stop.raw || wrapped ? command : bare;` with:

In `lib/guard.js`:

```js
        const text = (stop.raw && !noteLine(plain)) || wrapped ? command : bare;
```

(c) delete, in `lib/guard.js` above `freeDelete`, add:

```js
// `S=<absolute task scratch> && [cd <plain path> &&] rm … "$S/…"` on one line:
// the variable's value is in the text, so every target is checked. Null when
// the line has no such shape, so freeDelete goes on as before. An `S` set in
// an earlier call is not in the text and still stops.
const SCRATCH_VAR_LINE = /^\s*([A-Za-z_]\w*)=(["']?)([^\s"'$`;&|]+)\2\s*&&\s*(?:cd\s+[A-Za-z0-9._\/-]+\s*&&\s*)?((?:rm|del|Remove-Item)\b[^;&|\n]*)$/i;
function scratchVarFree(command) {
    const m = SCRATCH_VAR_LINE.exec(command);
    if (!m) return null;
    const dir = normPath(m[3]);
    if (!PLAIN.test(m[3].replace(DRIVE, '')) || !noClimb(m[3]) || !/\/\.fankeel\/build\/task-[\w-]+\/scratch(?:\/|$)/.test(dir + '/')) return false;
    const args = m[4].trim().split(/\s+/).slice(1).filter((a) => !a.startsWith('-'));
    const own = new RegExp('^["\']?\\$\\{?' + m[1] + '\\}?/([A-Za-z0-9._\\/-]+)["\']?$');
    return args.length > 0 && args.every((a) => { const p = own.exec(a); return Boolean(p) && noClimb(p[1]); });
}
```

and as the first lines of `freeDelete`, after the backslash-newline join:

In `lib/guard.js`:

```js
    const bound = scratchVarFree(command);
    if (bound !== null) return bound;
```

(d) rules, in `lib/guard.js` replace `rulesEdit` (lines 462-469) and add `shellSegments` above it:

```js
// Segments cut where a shell cuts them: SEGMENT, outside quotes only.
function shellSegments(text) {
    const masked = text.replace(QUOTED, (m) => ' '.repeat(m.length));
    const re = new RegExp(SEGMENT.source, 'g');
    const out = [];
    let from = 0;
    let m;
    while ((m = re.exec(masked))) { out.push(text.slice(from, m.index)); from = m.index + m[0].length; }
    out.push(text.slice(from));
    return out;
}

const ASSIGN = /^([A-Za-z_]\w*)=(["']?)([^\s"']*)\2$/;
function rulesEdit(command) {
    const plain = maskHeredocs(command);
    const bare = maskQuoted(plain, "''");
    const wrapped = SHELL_WRAPPER.test(bare) || PIPED_SHELL.test(bare) || EVAL_WRAPPER.test(bare);
    // A quote opened before `profile` is a note about the verb, not the verb; a wrapper's quote is its command.
    if (PROFILE_KEY.test(command) && PROFILE_SET.test(wrapped ? command : bare)) return true;
    const segs = shellSegments(plain).map((s) => s.trim()).filter(Boolean);
    // A variable bound to a profile path on this line reads as that path wherever it is used.
    const bound = {};
    for (const s of segs) {
        const a = ASSIGN.exec(s);
        if (a && PROFILE_FILE.test(a[3])) bound[a[1]] = a[3];
    }
    return segs.some((s) => {
        if (ASSIGN.test(s)) return false;
        const seen = s.replace(/\$\{?([A-Za-z_]\w*)\}?/g, (all, n) => bound[n] || all);
        return PROFILE_FILE.test(seen) && !readOnlyProfile(seen);
    });
}
```

(e) writes, in `lib/guard.js` change the sed and tee entries of `COMMAND_WORDS` (lines 360-362):

```js
    /\btee\b(?!(?:\s+-a)?\s+\/dev\/(?:stderr|stdout|null)\b(?!\s+\S))/,
    /\b(?:rm|mv|cp)\b/,
    /\bsed\b[^\n;&|]*(?:\s-i\b|--in-place\b)/,
```

and replace `writesFiles` (lines 407-414):

In `lib/guard.js`:

```js
// What an interpreter reading a heredoc body would write with.
const BODY_WRITE = /\b(?:writeFile|appendFile|createWriteStream|rename|unlink|rmSync|rmdir|mkdir|copyFile|cpSync|write_text|write_bytes|rmtree|os\.remove)(?:Sync)?\s*\(|\bopen\s*\([^)]*,\s*['"][wax]|child_process|subprocess|os\.system|shutil/;
// A heredoc body is text, not a command line: it is cut out of the line and
// read as what reads it — a shell's body as a command, an interpreter's for
// BODY_WRITE, anything else (cat, tee) not at all; the opening line keeps
// its own redirect.
function splitHeredocs(command) {
    const bodies = [];
    const line = command.replace(HEREDOC, (all, lead, open, q, tag, rest) => {
        const text = all.slice(all.indexOf('\n') + 1, all.lastIndexOf('\n'));
        const shell = HEREDOC_SHELL.test(lead + ' ' + rest) || PIPED_SHELL.test(lead + ' ' + rest);
        if (shell || HEREDOC_INTERP.test(lead)) bodies.push({ shell, text });
        return lead + open + rest;
    });
    return { line, bodies };
}
// `node -e "…"` / `python -c "…"`: the code is checked by NODE_EVAL_WRITE and
// PYTHON_WRITE, so its `>` and words are not a shell's — unless it spawns one.
const EVAL_ARG = /(\b(?:node|python[\d.]*|py)(?:\.exe)?\b[^\n"']*?\s(?:-[ec]|--eval)\s+)("(?:\\[^]|[^"\\])*"|'[^']*')/gi;
const evalFree = (s) => s.replace(EVAL_ARG, (all, lead, code) => (/child_process|subprocess|os\.system|shutil/.test(code) ? all : lead + "''"));

function writesFiles(command) {
    if (typeof command !== 'string' || !command.trim()) return false;
    const { line, bodies } = splitHeredocs(command);
    if (bodies.some((b) => (b.shell ? writesFiles(b.text) : BODY_WRITE.test(b.text)))) return true;
    const code = evalFree(line);
    const bare = maskQuoted(code, "''");
    const words = noteLine(line) ? bare : code;
    return REDIRECT.test(bare) || COMMAND_WORDS.some((re) => re.test(words))
        || NODE_EVAL_WRITE.test(line) || PYTHON_WRITE.test(line)
        || runsContextJs(bare);
}

// Task 10's exemption: a command whose every write lands under `dir` (a
// task's own scratch). Fail closed: a write this cannot place is outside.
const PLACED_WRITERS = /^(?:tee|mkdir|touch|rm|cp|mv)$/;
function writesOnlyUnder(command, dir, cwd) {
    if (typeof command !== 'string' || !command.trim() || !dir) return false;
    const top = normPath(dir).replace(/\/$/, '');
    const inside = (p) => {
        const raw = p.replace(/^["']|["']$/g, '');
        if (!raw || /[$`*?]/.test(raw) || !noClimb(raw)) return false;
        const n = normPath(path.resolve(cwd || dir, raw));
        return n === top || n.startsWith(top + '/');
    };
    return shellSegments(command).every((seg) => {
        const s = seg.trim();
        if (!s || !writesFiles(s)) return true;
        const masked = s.replace(QUOTED, (m) => ' '.repeat(m.length));
        const targets = [];
        let rest = s;
        for (const m of masked.matchAll(/(?<![=>\d-])>>?(?![&>])\s*/g)) {
            const at = m.index + m[0].length;
            const word = /^("[^"\n]*"|'[^'\n]*'|[^\s;&|]+)/.exec(s.slice(at));
            if (!word) return false;
            if (!/^\/dev\/null$|^\$null$/i.test(word[1])) targets.push(word[1]);
            rest = rest.replace(s.slice(m.index, at) + word[1], ' ');
        }
        rest = rest.replace(/\d?>&\d|\d?>\s*(?:\/dev\/null|NUL)\b/gi, ' ');
        const toks = rest.trim().match(/"[^"]*"|'[^']*'|\S+/g) || [];
        const verb = (toks[0] || '').replace(/^.*[\\/]/, '').replace(/\.exe$/i, '');
        if (PLACED_WRITERS.test(verb)) {
            const args = toks.slice(1).filter((t) => !t.startsWith('-'));
            targets.push(...(verb === 'cp' || verb === 'mv' ? args.slice(-1) : args));
        } else if (writesFiles(rest)) {
            return false;
        }
        return targets.length > 0 && targets.every(inside);
    });
}
```

If `lib/guard.js` does not already `require('node:path')` as `path`, add it at the top. Export both: add `writesOnlyUnder, shellSegments` to `module.exports` (line 773). `shellSegments` needs an importer: the test above imports only `writesOnlyUnder`, so add `shellSegments` to the destructured require in the first test step:

In `tests/guard-false-positives.test.js`, the require line written in step 1 becomes:

```js
const { writesFiles, writesOnlyUnder, shellSegments } = require('../lib/guard.js');
test('shellSegments cuts outside quotes only', () => assert.deepEqual(shellSegments('grep "a\\|b" x; ls'), ['grep "a\\|b" x', ' ls']));
```

4. Run: `node --test tests/guard-false-positives.test.js tests/guard-split.test.js tests/guard-launch-exe.test.js tests/guard-preanswer.test.js`. Where an older assertion now fails, read its comment: a command the old test pinned as a stop that this task frees is a conflict with the spec only if the spec lists it as 仍攔 — then fix the code, not the test.

5. Replay (spec §2 last bullet, acceptance). Write `.fankeel/build/task-20261111T131810/scratch/replay-guard.js` (scratch, not committed):

```
'use strict';
// node .fankeel/build/task-20261111T131810/scratch/replay-guard.js
const fs = require('node:fs');
const { preanswerHit } = require('../../../../lib/guard.js');
const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const text = fs.readFileSync('.fankeel/build/ask/1-intercept-ledger-flow-table.md', 'utf8');
const seen = new Set();
const out = { fp: 0, fpOk: 0, tp: 0, tpOk: 0, skipped: 0, wrong: [] };
for (const line of text.split('\n')) {
  const c = line.split(' | ');
  if (c.length < 9 || !/^preanswer:/.test(c[5])) continue;
  const kind = c[5].slice('preanswer:'.length), cmd = c[6].trim(), verdict = c[7].trim();
  if (seen.has(cmd)) continue; seen.add(cmd);
  if (cmd.length >= 80) { out.skipped++; continue; }
  const got = preanswerHit(PRE, cmd, 'F:\\ymlab\\fankeel');
  if (verdict === 'FP') { out.fp++; if (got === null) out.fpOk++; else out.wrong.push(['FP', kind, got, cmd]); }
  if (verdict === 'TP') { out.tp++; if (got === kind) out.tpOk++; else out.wrong.push(['TP', kind, got, cmd]); }
}
console.log(JSON.stringify(out, null, 1));
```

Run `node .fankeel/build/task-20261111T131810/scratch/replay-guard.js`. Done when `fp === fpOk` and `tp === tpOk`; every row in `wrong` is either fixed in `lib/guard.js` (add its command to the tests above) or named in the report with why it cannot be decided from an 80-character digest.

6. Commit: `git commit -am "fix: guard false positives from the intercept ledger"` — the message names that an `S` set in an earlier call still asks.

## Task 5: plain 檢查一次過

**Files:**
- Modify: `hooks/gate.js` — `plainUnprinted`（348-361）讀不到或沒印時每 100ms 重讀，最多 300ms；新 `waitForPlain`
- Modify: `lib/plain.js:215-217` — `PLAIN_RULE`（217）寫出四個字首；215 的 `PLAIN_PARTS` 只讀
- Modify: `lib/stages.js:776-779` — 778 行 controller 規則寫出四個字首
- Test: `tests/gate-plain.test.js`

**Interfaces:**
- Consumes: none
- Produces: `hooks/gate.js` 內部 `waitForPlain(read: () => string|null, plain, ms = 300, step = 100) → string|null`（不 export；測試經 hook 行為驗）。`PLAIN_RULE` 含 `做了什麼：`、`結果：`、`要你決定：`、`還沒驗過或有風險：`。

**Dispatch:** implementer, opus, high

1. Write the failing tests. Append to `tests/gate-plain.test.js`:

In `tests/gate-plain.test.js`, after the last test:

```js
const { spawn } = require('node:child_process');

test('the rule names the four labels plainLines prints', () => {
    for (const label of plainLines(GOOD).split('\n').map((l) => l.slice(0, l.indexOf('：') + 1))) {
        assert.ok(PLAIN_RULE.includes(label), label);
    }
    const block = controlRulesFor({ stage: 'plan', task: 't', started: '2026-09-19T09:30:12.345Z' }, { values: { 'stage.agents': ['plan'] } }, { root: tmp('fankeel-gate-plain-'), sessionId: SESSION });
    const ctl = block.rules.join('\n');
    assert.ok(ctl.includes('做了什麼：') && ctl.includes('還沒驗過或有風險：'));
});

test('a message holding the plain lines written 200ms after the hook starts passes the first ask', async () => {
    const root = project('plan');
    report(root, GOOD, handoffOf(root, 'plan'));
    const transcript = path.join(root, 't.jsonl');
    fs.writeFileSync(transcript, JSON.stringify({ type: 'user', message: { content: 'go on' } }) + '\n');
    const child = spawn(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], { cwd: root });
    let stdout = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stdin.end(JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: QUESTIONS.map((q) => ({ ...q, multiSelect: false })) }, transcript_path: transcript }));
    setTimeout(() => {
        fs.appendFileSync(transcript, JSON.stringify({ type: 'assistant', message: { id: 'm1', content: [{ type: 'text', text: plainLines(GOOD) }] } }) + '\n');
    }, 200);
    await new Promise((resolve) => child.on('close', resolve));
    assert.equal(denied(stdout ? JSON.parse(stdout) : {}), false);
});
```

The `controlRulesFor(data, {values}, {root, sessionId})` call and its `.rules` are the ones the existing test at `tests/gate-plain.test.js:113` makes. Before writing the timing test, find the existing test in this file that asserts a refusal for an unprinted plain and copy its `project(...)`/`report(...)` setup if it differs from the one above.

2. Run: `node --test tests/gate-plain.test.js` — both fail.

3. Write the implementation.

In `lib/plain.js`, replace line 217:

```js
const PLAIN_RULE = 'Every gate: before asking, print `plain` from its `json gate` block, one line each, each opening with its label — `做了什麼：`, `結果：`, `要你決定：`, `還沒驗過或有風險：` (English: `Done:`, `Result:`, `You decide:`, `Not checked or risky:`). Subject beside verb; no living verbs on things; keep 因為/所以; no abstract verb for a whole sentence.';
```

In `lib/stages.js`, line 778, replace `its \`plain\` lines printed above it.` with `its \`plain\` lines printed above it, each opening 做了什麼：/結果：/要你決定：/還沒驗過或有風險：.`:

```js
    'Print a returned path' + (linked(stage, values) ? LINK_RULE : REPORT_RULE) + ', then read {{HANDOFF}}\'s last `json gate` block and call AskUserQuestion with `questions` copied verbatim, its `plain` lines printed above it, each opening 做了什麼：/結果：/要你決定：/還沒驗過或有風險：. A `relay-<id>.md` path: dispatch a fresh one, prompt plus that path; no path: wait.',
```

In `hooks/gate.js`, above `plainUnprinted`, add:

```js
// The host may write the message holding the plain lines a moment after it
// calls the tool: read again every `step` ms, up to `ms`, before refusing.
const PLAIN_WAIT_MS = 300;
const PLAIN_STEP_MS = 100;
function waitForPlain(read, plain, ms = PLAIN_WAIT_MS, step = PLAIN_STEP_MS) {
    let said = read();
    const pause = new Int32Array(new SharedArrayBuffer(4));
    for (let waited = 0; waited < ms && (said === null || !plainPrinted(said, plain)); waited += step) {
        Atomics.wait(pause, 0, 0, step);
        said = read();
    }
    return said;
}
```

and change the first line of `plainUnprinted` (line 349):

In `hooks/gate.js`:

```js
    const said = waitForPlain(() => saidThisTurn(payload.transcript_path), plain);
```

4. Run: `node --test tests/gate-plain.test.js tests/render.test.js` (the 2400 cap).

5. Commit: `git commit -am "fix: plain check re-reads the transcript and names the four labels"`.

## Task 6: 判決回覆檢查只看歸檔那一回合

**Files:**
- Modify: `lib/askreply.js` — `turnResults` 在 stop hook 摘要行重設；問人的判決延到 `decision:` 那一回合
- Test: `tests/stop-ask-reply.test.js`

**Interfaces:**
- Consumes: none
- Produces: `askReplyReason(transcriptPath, lastMessage)` 簽名不變。

**Dispatch:** implementer, opus, high

1. Write the failing tests. Append to `tests/stop-ask-reply.test.js`:

In `tests/stop-ask-reply.test.js`, after the last test:

```js
const stopped = () => JSON.stringify({ type: 'system', subtype: 'stop_hook_summary', content: '' });

test('the turn after the one that filed is not asked for the block again', () => {
    const file = transcript([user('/fankeel-ask x'), result(RECORD), stopped(), result('ok')]);
    assert.equal(askReplyReason(file, 'carried on'), null);
});

test('the filing turn itself is still checked', () => {
    const file = transcript([user('/fankeel-ask x'), result(RECORD)]);
    assert.match(askReplyReason(file, 'done'), /judgement/);
});

test('a record that asks a person is checked in the turn its decision lands', () => {
    const asks = RECORD + '\nquestions: 1';
    const file = transcript([user('/fankeel-ask x'), result(asks), stopped(), result('ok'), stopped(), result('decision: b')]);
    assert.match(askReplyReason(file, 'done'), /judgement/);
    const after = transcript([user('/fankeel-ask x'), result(asks), stopped(), result('decision: b'), stopped(), result('ok')]);
    assert.equal(askReplyReason(after, 'done'), null);
});
```

2. Run: `node --test tests/stop-ask-reply.test.js` — the first new test fails (the record still counts).

3. Write the implementation. In `lib/askreply.js`, replace `turnResults` (lines 17-36):

```js
const FILED = (r) => /^reply:\r?$/m.test(r) && r.includes('judgement filed: ');

// A record that asks a person (`questions:`) and has no `decision:` after it
// yet: carried into the next turn, so the block is asked for in the turn the
// decision lands — and in no other.
function openRecord(results) {
    for (let i = results.length - 1; i >= 0; i--) {
        if (!FILED(results[i])) continue;
        if (!/^questions: /m.test(results[i])) return null;
        return results.slice(i + 1).some((r) => /^decision: /m.test(r)) ? null : results[i];
    }
    return null;
}

// The tool results since the turn opened, oldest first. A turn opens at a
// typed prompt or after the Stop hook ran (its `stop_hook_summary` system
// line); an isMeta line (a loaded skill, a reminder) is inside the turn.
function turnResults(lines) {
    let out = [];
    const reset = () => { const open = openRecord(out); out = open ? [open] : []; };
    for (const line of lines) {
        let e;
        try { e = JSON.parse(line); } catch (err) { continue; }
        if (!e) continue;
        if (e.type === 'system' && e.subtype === 'stop_hook_summary') { reset(); continue; }
        if (e.type !== 'user' || !e.message || e.isMeta === true) continue;
        const content = e.message.content;
        if (typeof content === 'string') { reset(); continue; }
        if (!Array.isArray(content)) continue;
        const results = content.filter((c) => c && c.type === 'tool_result');
        if (!results.length) {
            if (content.some((c) => c && c.type === 'text')) reset();
            continue;
        }
        for (const c of results) out.push(resultText(c));
    }
    return out;
}
```

and in `askReplyReason` replace the condition on line 44 with `if (FILED(results[i])) { at = i; break; }`. Before writing, open one real transcript under `~/.claude/projects/F--ymlab-fankeel/` and confirm the Stop hook line is `{"type":"system","subtype":"stop_hook_summary",…}`; if the subtype differs, use the real one in both code and test.

4. Run: `node --test tests/stop-ask-reply.test.js`.

5. Commit: `git commit -am "fix: judgement reply is checked only in the turn that filed or answered it"`.

## Task 7: plan 關卡的四個交棒選項

**Files:**
- Modify: `lib/stages.js:398-827` — 新 `handoverLabels(route)`；`HANDOVER_ASK` 取代 `PREANSWER_ASK`（642）於 `preanswerRule`（651-661）；`PREANSWER_HOLD`（643）與 `AWAY_RULE`（647）改寫成交棒後的實情；land 規則（401-411）加一條「還剩什麼」逐條列收工清單
- Modify: `lib/render.js:700-730` — 715 行 brief 的關卡規則：交棒站的選項一、二
- Modify: `lib/handoff.js:305-360` — `formatProblems`（311-355）：選項一是交棒標籤時，選項二可以是 `Go to <Next> — …`
- Test: `tests/stages-preanswer.test.js`
- Test: `tests/gate-preanswer.test.js`
- Read: `tests/stages.test.js:1234-1247` — land 最後一條須仍是 `Output:`，規則合計不超過 budget 2840 位元組
- Read: `hooks/gate.js` — 新規則文字所說的代答（Task 12 才寫），只核對用詞

**Interfaces:**
- Consumes: none
- Produces: land 規則多一條，以 `還剩什麼:` 開頭、含 `收工清單`（Task 11 印出的清單由 land 的報告逐條列出）；`PREANSWER_HOLD` 與 `AWAY_RULE` 寫明交棒或 away 後硬停是 deny 並排進收工清單、交棒後恰一個 `(Recommended)` 的單題站內題由 hook 代答。`require('lib/stages.js').handoverLabels(route) → {stage, next, handover, each, stay, pause}`；`stage` 是 `plan`（路線沒有 plan 時 `design`），`handover` = `'Go to ' + Next + ' — 交棒，之後全部走 Recommended (Recommended)'`，`each` = `'Go to ' + Next + ' — 每站照問'`，`stay` = `'Stay in ' + Stage`，`pause` = `'暫停 ' + Stage`。Task 8、Task 12 用它。

**Dispatch:** implementer, opus, high

1. Write the failing tests.

In `tests/stages-preanswer.test.js`, append:

```js
const { handoverLabels, preanswerRule: rule2 } = require('../lib/stages.js');

test('the handover gate has four fixed labels, plan or design on a route with no plan', () => {
    assert.deepEqual(handoverLabels(['survey', 'design', 'plan', 'build', 'verify', 'land']), {
        stage: 'plan', next: 'build',
        handover: 'Go to Build — 交棒，之後全部走 Recommended (Recommended)', each: 'Go to Build — 每站照問',
        stay: 'Stay in Plan', pause: '暫停 Plan',
    });
    assert.equal(handoverLabels(['design', 'build', 'verify']).stage, 'design');
    assert.equal(handoverLabels(['design', 'build', 'verify']).stay, 'Stay in Design');
});

test('entering plan no longer asks a 預答 question', () => {
    const text = rule2({ stage: 'plan', route: ['plan', 'build', 'verify', 'land'] }, 'task.js', 's1');
    assert.ok(!text.includes('header `預答`'));
    assert.ok(text.includes('Go to Build — 交棒，之後全部走 Recommended (Recommended)'));
    assert.ok(text.includes('Go to Build — 每站照問'));
});
```

In `tests/stages-preanswer.test.js`, also append:

```js
test('the pre-answer and away rules say hard stops are queued after the handover; land lists the 收工清單', () => {
    const { awayRule, byName } = require('../lib/stages.js');
    const away = awayRule('task.js', 's1');
    assert.ok(!away.includes('still stop for a person'));
    assert.match(away, /denied and queued/);
    const hold = rule2({ stage: 'build', route: ['plan', 'build', 'verify', 'land'], preanswer: { answers: { build: 'Recommended' } } }, 'task.js', 's1');
    assert.ok(!hold.includes('never pre-answered'));
    assert.match(hold, /after the plan-gate handover or `task\.js away` they are denied and queued for the 收工清單/);
    assert.match(hold, /exactly one `\(Recommended\)` option is answered with it/);
    const land = byName('land').rules;
    assert.ok(land.some((r) => r.startsWith('還剩什麼:') && r.includes('收工清單')));
    assert.match(land[land.length - 1], /^Output:/);
});
```

If this file already destructures `preanswerRule`, use that name instead of `rule2` and drop the alias. Also update any existing test in this file that asserts the old `PREANSWER_ASK` text (`不預答，每站照問`, header `預答`): it now asserts the handover labels instead.

In `tests/gate-preanswer.test.js`, append:

```js
const { formatProblem } = require('../lib/handoff.js');

test('a plan gate with the handover options passes the format check', () => {
    const q = [{ question: 'Plan -> Build | fankeel : t，交棒嗎？', header: 'Plan→Build', multiSelect: false, options: [
        { label: 'Go to Build — 交棒，之後全部走 Recommended (Recommended)', description: 'a' },
        { label: 'Go to Build — 每站照問', description: 'b' },
        { label: 'Stay in Plan', description: 'c' }, { label: '暫停 Plan', description: 'd' }] }];
    assert.equal(formatProblem({ questions: q }, 'build', ['plan', 'build', 'verify', 'land']), null);
    const bad = JSON.parse(JSON.stringify(q));
    bad[0].options[0].label = 'Go to Build (Recommended)';
    assert.notEqual(formatProblem({ questions: bad }, 'build', ['plan', 'build', 'verify', 'land']), null);
});
```

If `formatProblem` is not exported from `lib/handoff.js`, test through the export that wraps it (`gateProblem`); check `module.exports` first.

2. Run: `node --test tests/stages-preanswer.test.js tests/gate-preanswer.test.js` — fail.

3. Write the implementation.

In `lib/stages.js`, replace `PREANSWER_ASK` (line 642):

```js
// docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: the plan gate
// (design's, on a route with no plan) is the one handover point. Its four
// options are fixed; hooks/resume.js writes the pre-answers and handoverAt
// when option one is taken. No second question.
const WORD = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
function handoverLabels(route) {
    const steps = normaliseRoute(route) || FULL_ROUTE;
    const stage = steps.includes('plan') ? 'plan' : 'design';
    const next = steps[steps.indexOf(stage) + 1] || null;
    const Next = next ? WORD(next) : '';
    return {
        stage, next,
        handover: 'Go to ' + Next + ' — 交棒，之後全部走 Recommended (Recommended)',
        each: 'Go to ' + Next + ' — 每站照問',
        stay: 'Stay in ' + WORD(stage),
        pause: '暫停 ' + WORD(stage),
    };
}
const HANDOVER_ASK = 'This gate is the handover. Its options, in this order: `{{HANDOVER}}`, `{{EACH}}`, `{{STAY}}`, `{{PAUSE}}`. Option one hands the wheel over: every later gate and in-stage question takes its (Recommended) option, and push, deletions, merge, launches and rule edits are queued for the 收工清單. No other question about it.';
```

and in `preanswerRule` replace the last line (660):

In `lib/stages.js`:

```js
    const l = handoverLabels(route);
    return HANDOVER_ASK.split('{{HANDOVER}}').join(l.handover).split('{{EACH}}').join(l.each).split('{{STAY}}').join(l.stay).split('{{PAUSE}}').join(l.pause);
```

Add `handoverLabels` to `lib/stages.js`'s `module.exports`. `taskScript` and `sessionId` stay parameters of `preanswerRule` (callers pass them); they are no longer substituted.

In `lib/render.js`, line 715, replace the option-one clause `(next ? 'names \`' + next + '\`: \`Go to ' + stageWord(next) + '\`' : 'is \`Wrap up — 收工\`') + ', option two \`Stay in ' + stageWord(stage) + '\` (or \`Back to <Stage>\`)` with a handover branch:

```js
    const hand = require('./stages.js').handoverLabels(data.route);
    const options = hand.stage === stage
        ? 'options are exactly `' + hand.handover + '`, `' + hand.each + '`, `' + hand.stay + '`, `' + hand.pause + '` (the handover gate)'
        : 'option one\'s label ' + (next ? 'names `' + next + '`: `Go to ' + stageWord(next) + '`' : 'is `Wrap up — 收工`') + ', option two `Stay in ' + stageWord(stage) + '` (or `Back to <Stage>`); one option\'s label says `暫停`';
    lines.push('  - Each question in that block carries `header` (12 columns at most, CJK counting two: `context7 處置` is 13; first: `' + gateHeader(stage, next || '收工') + '`), `question`, and 2 to 4 `options`, each with `label` and `description`; ' + options + ', and `next` is never empty. Write the file with Write, never a shell. Then run `node ' + PLUGIN_ROOT + '/scripts/gate-check.js --session ' + mine.sessionId + ' ' + handoff + '` and return the path once it prints `gate ok`.');
```

(if `lib/render.js` already imports from `lib/stages.js` at the top, add `handoverLabels` there instead of the inline require).

In `lib/handoff.js` `formatProblems`, replace the `twoBad` lines (317-319):

```js
    const one = String((options[0] && options[0].label) || '');
    const handing = /^Go to [A-Z][a-z]+ — 交棒/.test(one);
    const twoOk = /^(Stay in|Back to) [A-Z][a-z]+\b/.test(two) || (handing && two.startsWith(one.slice(0, one.indexOf(' — ')) + ' — '));
    const twoBad = twoOk ? null
        : { at: at + 'options[1].label', detail: 'option two "' + two + '" must open "Stay in <Stage>" or "Back to <Stage>"' };
```

`forward` on line 336 already accepts `Go to Build — …` (`startsWith('Go to Build')`); `hooks/gate.js` `isGate` already matches it (`\bbuild\b`).

In `lib/stages.js`, replace `PREANSWER_HOLD` (line 643) and `AWAY_RULE` (line 647) — both said hard stops wait at a permission prompt and in-stage questions are never answered, which the handover (Tasks 10 and 12) makes false.

In `lib/stages.js`:

```js
const PREANSWER_HOLD = 'Pre-answered: this gate takes {{TAKES}} (task.js preanswer). Write the report and the gate as always, `(Recommended)` on exactly one option; hooks/gate.js answers it only when the gate asked is the report\'s `json gate` block, else the user is asked — as with no option, or more than one, marked `(Recommended)`. Git push, deletions, land\'s merge and launching programs (Start-Process, start, COM, Office): after the plan-gate handover or `task.js away` they are denied and queued for the 收工清單 — skip them and carry on; otherwise they stop at a permission prompt. A means the spec and plan do not name — a new tool, a new file type — is not used: ask with AskUserQuestion mid-stage; after the handover a single question with exactly one `(Recommended)` option is answered with it, anything else waits. Under a stage agent, put this paragraph in its prompt.';
const AWAY_RULE = 'When the user says they are leaving, run `node {{TASK}} away --session {{SESSION}}` — every gate on the route takes its (Recommended) option; push, deletions, merge and launches are denied and queued for the list shown when they are back. Never write that a gate passed, and never answer a gate yourself — hooks/gate.js does.';
```

In `lib/stages.js`'s land stage `rules` (lines 401-411), insert after `'做了什麼: one line per thing someone can now do.',` (line 405) — `Output:` stays the last rule:

```js
            '還剩什麼: the 收工清單 `task.js stage land` printed, every numbered line as printed — queued commands and hands left for later.',
```

4. Run: `node --test tests/stages-preanswer.test.js tests/gate-preanswer.test.js tests/render.test.js tests/handoff.test.js tests/stages.test.js tests/task-away.test.js tests/guard-preanswer.test.js` (`tests/handoff.test.js` if it exists; `tests/stages.test.js` holds the land budget).

5. Commit: `git commit -am "feat: the plan gate carries the four handover options"`.

## Task 8: 答交棒就寫 `handoverAt` 與預答

**Files:**
- Modify: `lib/registry.js:850-1331` — 新 `handover(root, sid, answers, rules)`、`handedOver(data)`
- Modify: `hooks/resume.js` — 看到交棒標籤被答就呼叫 `registry.handover`
- Read: `lib/stages.js` — `handoverLabels`
- Test: `tests/gate-preanswer.test.js`

**Interfaces:**
- Consumes: Task 7 的 `handoverLabels(route) → {stage, handover, each, …}`
- Produces: `registry.handover(projectRoot, sessionId, answers: {[stage]: 'Recommended'}, rules: array|null) → boolean`（寫 `handoverAt` ISO 字串與 `preanswer`）；`registry.handedOver(data) → boolean`。Task 10、Task 12 用 `handedOver`；Task 9 清 `handoverAt`。

**Dispatch:** implementer, opus, high

1. Write the failing test. Append to `tests/gate-preanswer.test.js`:

In `tests/gate-preanswer.test.js`, after the last test:

```js
const RESUME = path.join(ROOT, 'hooks', 'resume.js');
const HAND = [{ question: 'Plan -> Build | fankeel : t，交棒嗎？', header: 'Plan→Build', multiSelect: false, options: [
    { label: 'Go to Build — 交棒，之後全部走 Recommended (Recommended)', description: 'a' }, { label: 'Go to Build — 每站照問', description: 'b' },
    { label: 'Stay in Plan', description: 'c' }, { label: '暫停 Plan', description: 'd' }] }];
function answer(root, label) {
    execFileSync(process.execPath, [RESUME], {
        input: JSON.stringify({ session_id: MINE, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion',
            tool_input: { questions: HAND }, tool_response: { answers: { [HAND[0].question]: label } } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    });
}

test('answering the handover writes preanswer for every stage and handoverAt', () => {
    const root = seed({ stage: 'plan' });
    answer(root, HAND[0].options[0].label);
    const e = entry(root);
    assert.equal(typeof e.handoverAt, 'string');
    assert.ok(Number.isFinite(Date.parse(e.handoverAt)));
    assert.deepEqual(Object.keys(e.preanswer.answers).sort(), ['build', 'land', 'plan', 'verify']);
});

test('answering 每站照問 writes neither', () => {
    const root = seed({ stage: 'plan' });
    answer(root, HAND[0].options[1].label);
    const e = entry(root);
    assert.equal(e.handoverAt, undefined);
    assert.equal(e.preanswer, undefined);
});
```

2. Run: `node --test tests/gate-preanswer.test.js` — the first fails.

3. Write the implementation.

In `lib/registry.js`, below `leave` (after line 880):

```js
// docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: the plan gate's
// option one. The pre-answers and handoverAt land in one write. Unlike
// leavingAt, the user's next prompt does not clear it: `task` and `down` do.
function handover(projectRoot, sessionId, answers, rules) {
    return update(projectRoot, sessionId, (data) => {
        if (data.active !== true) return false;
        const at = Date.now();
        data.handoverAt = new Date(at).toISOString();
        data.preanswer = { answers, stops: PREANSWER_STOPS.slice(), at, rules: Array.isArray(rules) ? rules.slice() : null };
        return true;
    });
}

function handedOver(data) {
    return Boolean(data && typeof data.handoverAt === 'string' && data.handoverAt);
}
```

and add `handover, handedOver,` to `module.exports` (line 1246).

In `hooks/resume.js`, change line 26 to `const { controlling, nextStage, normaliseRoute, FULL_ROUTE, handoverLabels } = require('../lib/stages.js');`, and after the profile is read (after line 78) add:

```js
    // The plan gate's option one hands the wheel over (lib/stages.js
    // handoverLabels): every stage pre-answered, and handoverAt set.
    try {
        const labels = handoverLabels(mine.route);
        const answers = response && response.answers && typeof response.answers === 'object' ? response.answers : {};
        if (mine.stage === labels.stage && Object.values(answers).map(String).includes(labels.handover)) {
            const rules = profile && profile.values ? profile.values['preanswer.rules'] : null;
            registry.handover(root, sessionId, registry.awayAnswers(normaliseRoute(mine.route), mine.stage), Array.isArray(rules) ? rules : null);
        }
    } catch (e) { /* housekeeping: the gate's answer still stands */ }
```

4. Run: `node --test tests/gate-preanswer.test.js tests/away-leaving.test.js`.

5. Commit: `git commit -am "feat: the handover answer pre-answers the route and sets handoverAt"`.

## Task 9: `task.js stage` 擋錯序換站

**Files:**
- Modify: `scripts/task.js:927-1408` — `cmdStage` 往前要 `gateAnswered.stage === 目前這站`、換站刪 `gateAnswered`；`cmdTask`（1116-1122）與 `cmdDown`（1389-1390）清 `handoverAt`、`gateAnswered`
- Modify: `lib/registry.js:750-780` — `gateClose(root, sid, answered)` 寫 `gateAnswered: {stage, at}`
- Modify: `hooks/resume.js` — `stageGateAsked`；`gateClose` 搬到 `if (!context) return;` 之前並傳 `{gate}`
- Test: `tests/task-stage-order.test.js`
- Test: `tests/gate-answered.js` — fixture helper `answerGate(dir, args, session)`
- Test: `tests/context-facts-required.test.js`
- Test: `tests/gate-report.test.js`
- Test: `tests/hands.test.js`
- Test: `tests/route.test.js`
- Test: `tests/stage-entry-context.test.js`
- Test: `tests/stage-prints-rules.test.js`
- Test: `tests/stage-record.test.js`
- Test: `tests/stages-preanswer.test.js`
- Test: `tests/task-away.test.js`
- Test: `tests/task-control.test.js`
- Test: `tests/task-todo.test.js`
- Test: `tests/task.test.js`
- Test: `tests/task-render-gate-shared.js`
- Read: `tests/task-render-gate.test.js` — 經 `task-render-gate-shared.js` 的 `run` 換站，行為隨它改、不需編輯；step 5 照跑
- Read: `tests/task-render-gate-review.test.js` — 同上
- Read: `bench/fix-bug/setup.sh` — step 5 的 bench 檢查（2026-11-11 只寫 profile，沒有呼叫 `task.js stage`）
- Read: `bench/add-feature/setup.sh` — 同上
- Read: `lib/stages.js` — `nextStage`、`normaliseRoute`、`FULL_ROUTE`

**Interfaces:**
- Consumes: Task 8 的 `handoverAt` 欄位（只刪）
- Produces: registry 欄位 `gateAnswered: {stage: string, at: ISO string}`；`gateClose(projectRoot, sessionId, answered?: {gate: boolean}) → boolean`；`task.js stage <later>` 無作答紀錄時 exit 非 0 並印 `` `<stage>` gate has no answer on record ``；`tests/gate-answered.js` 的 `answerGate(dir, args, session?)`，Task 11 用。

**Dispatch:** implementer, opus, high

1. Write the failing test and the fixture helper.

In `tests/gate-answered.js` (new file):

```js
'use strict';

// Fixtures that drive `task.js stage` straight through the route stand in for
// the gate each stage would have asked: a stage move needs gateAnswered on the
// record (scripts/task.js cmdStage, docs/90-agent/plans/2026-11-11-plan-handover-design.md §3).
// Raw write, no lock: a test's own record, written between two commands.

const fs = require('node:fs');
const path = require('node:path');
const { findStateRoot } = require('../lib/registry.js');

function answerGate(dir, args, session) {
    const list = Array.isArray(args) ? args : [];
    if (list.length && list[0] !== 'stage') return false;
    const at = list.indexOf('--session');
    const id = session || (at >= 0 ? list[at + 1] : null);
    if (!id) return false;
    for (const root of [dir, findStateRoot(dir)]) {
        if (!root) continue;
        const file = path.join(root, '.fankeel', 'sessions', id + '.json');
        let data;
        try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { continue; }
        if (!data.stage) return false;
        data.gateAnswered = { stage: data.stage, at: new Date().toISOString() };
        fs.writeFileSync(file, JSON.stringify(data) + '\n');
        return true;
    }
    return false;
}

module.exports = { answerGate };
```

In `tests/task-stage-order.test.js` (new file):

```js
'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: a forward stage
// move needs the current stage's gate answered; Back to and down are free.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
function project() {
    const root = tmp('fankeel-stage-order-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 't', stage: 'plan', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }) + '\n');
    return root;
}
const task = (root, ...args) => spawnSync(process.execPath, [TASK, ...args, '--session', SID], {
    cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
});
const stageOf = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), 'utf8')).stage;

test('stage build with plan\'s gate unanswered is refused and the stage stays', () => {
    const root = project();
    const r = task(root, 'stage', 'build');
    assert.notEqual(r.status, 0);
    assert.match(r.stderr + r.stdout, /`plan` gate has no answer on record/);
    assert.equal(stageOf(root), 'plan');
});

test('once the gate is answered the move goes, and the next stage needs its own', () => {
    const root = project();
    answerGate(root, ['stage'], SID);
    assert.equal(task(root, 'stage', 'build').status, 0);
    assert.equal(stageOf(root), 'build');
    assert.notEqual(task(root, 'stage', 'verify').status, 0);
});

test('going back and standing down are not held', () => {
    const root = project();
    answerGate(root, ['stage'], SID);
    task(root, 'stage', 'build');
    assert.equal(task(root, 'stage', 'plan').status, 0);
    assert.equal(stageOf(root), 'plan');
    assert.equal(task(root, 'down').status, 0);
});

test('resume.js records gateAnswered when the stage gate is answered', () => {
    const root = project();
    const q = [{ question: 'Plan -> Build | p : t，進 build？', header: 'Plan→Build', multiSelect: false, options: [
        { label: 'Go to Build — 每站照問', description: 'a' }, { label: 'Stay in Plan', description: 'b' }, { label: '暫停 Plan', description: 'c' }] }];
    spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'resume.js')], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        input: JSON.stringify({ session_id: SID, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: q }, tool_response: { answers: { [q[0].question]: q[0].options[0].label } } }),
    });
    const e = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), 'utf8'));
    assert.equal(e.gateAnswered.stage, 'plan');
    assert.equal(task(root, 'stage', 'build').status, 0);
});
```

2. Run: `node --test tests/task-stage-order.test.js` — fails (the move is not refused).

3. Write the implementation.

In `scripts/task.js` `cmdStage`, replace line 961 (`from = d.stage;`):

```js
        from = d.stage;
        // docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: a move
        // forward waits for this stage's gate (registry.gateClose writes
        // gateAnswered from hooks/resume.js). Back to and down are free.
        const forward = from && route.includes(from) && route.indexOf(name) > route.indexOf(from);
        if (forward && !(d.gateAnswered && d.gateAnswered.stage === from)) {
            refuse = '`' + from + '` gate has no answer on record — ask its gate with AskUserQuestion, then run `stage ' + name + '` after the user answers.'
                + NL + 'Going back (`stage <earlier>`) and `down` are not held.';
            return false;
        }
```

and directly after `registry.stampEntry(d, name);` (line 974):

In `scripts/task.js`:

```js
        if (from !== name) delete d.gateAnswered;
```

In `scripts/task.js` `cmdTask`, line 1122 becomes:

```js
        delete d.stopped; delete d.leavingAt; delete d.awayAt; delete d.handoverAt; delete d.gateAnswered;
```

and in `cmdDown`, line 1390 becomes the same line.

In `lib/registry.js`, replace `gateClose` (lines 756-774):

```js
// `answered.gate`: the questions answered were this stage's gate
// (hooks/resume.js stageGateAsked), so `task.js stage` may move on.
function gateClose(projectRoot, sessionId, answered) {
    return update(projectRoot, sessionId, (data) => {
        const gate = Boolean(answered && answered.gate) && Boolean(data.stage);
        if (gate) data.gateAnswered = { stage: data.stage, at: new Date().toISOString() };
        const opened = data.gateAt;
        if (!Number.isFinite(opened)) return gate;
        delete data.gateAt;
        if (!data.stage) return true;
        // `< 0` and not `<= 0`. A gate opened and answered inside one
        // millisecond is a real gate with nothing to add, and skipping it would
        // leave `waited` absent rather than zero — which reads, downstream,
        // exactly like a stage that never opened one.
        const held = Date.now() - opened;
        if (held < 0) return true;
        const waited = isRecord(data.waited) ? data.waited : {};
        const had = Number.isFinite(waited[data.stage]) ? waited[data.stage] : 0;
        waited[data.stage] = had + held;
        data.waited = waited;
        return true;
    });
}
```

In `hooks/resume.js`, above `main`, add:

```js
// The questions answered were this stage's gate: option one names the next
// stage (or down/收工 at the last), or reads `Back to <Stage>`.
function stageGateAsked(mine, asked) {
    const first = Array.isArray(asked) ? asked[0] : null;
    const label = String((first && Array.isArray(first.options) && first.options[0] && first.options[0].label) || '');
    const steps = normaliseRoute(mine.route) || FULL_ROUTE;
    const stage = String(mine.stage || '').toLowerCase();
    const next = nextStage(stage, mine.route);
    if (/^\s*Back to\s+\w+/i.test(label)) return true;
    if (next) return new RegExp('\\b' + next + '\\b', 'i').test(label);
    return steps[steps.length - 1] === stage && (/\bdown\b/i.test(label) || label.includes('收工'));
}
```

and move the try block at lines 126-132 up to just before `if (!context) return;` (line 114), with the call changed:

In `hooks/resume.js`:

```js
    try {
        // The other end of hooks/gate.js, and it runs first: the clock `touch`
        // is about to move has to be counted against the stage before the wait
        // is taken out of it. Before the context check: a resume with nothing
        // to inject still closes the gate and records that it was answered.
        registry.gateClose(root, sessionId, { gate: stageGateAsked(mine, asked) });
        registry.touch(root, sessionId, undefined, undefined, live.sightOf(payload.transcript_path));
    } catch (e) { /* housekeeping */ }
    if (!context) return;
```

4. Fixtures. Run `node --test tests/task.test.js` and watch the stage chains fail, then in each helper listed under Files add the call before it runs `task.js`. The shape, in `tests/task.test.js`'s `run` helper:

In `tests/task.test.js`, at the top and inside `run(…)` before the spawn:

```js
const { answerGate } = require('./gate-answered.js');
// inside run(dir, args, …), first line:
    answerGate(dir, args);
```

The helpers to change (relay count, 2026-11-11): `tests/context-facts-required.test.js` `run`, `tests/gate-report.test.js` `task`, `tests/hands.test.js` `taskCli`, `tests/route.test.js` `run`, `tests/stage-entry-context.test.js` `run`, `tests/stage-prints-rules.test.js` `run`, `tests/stage-record.test.js` `task`, `tests/stages-preanswer.test.js` `task`, `tests/task-away.test.js` `task`, `tests/task-control.test.js` `run`, `tests/task-todo.test.js` `task`, `tests/task.test.js` `run`, `tests/task-render-gate-shared.js` `run` (covers `task-render-gate.test.js` and `task-render-gate-review.test.js`). Where a helper does not get `--session` in `args`, pass the test's session id as the third argument. A test that asserts a refusal for some *other* reason on a forward move keeps its call — `answerGate` only removes this task's refusal.

5. Run: `node --test tests/task-stage-order.test.js` and each fixture file above, plus `tests/task-render-gate.test.js tests/task-render-gate-review.test.js` (they change through the shared helper). Then `grep -rn "task.js" bench/` (Risks) — `bench/fix-bug/setup.sh` and `bench/add-feature/setup.sh` only write a profile; name in the report anything that calls `task.js stage`.

6. Commit: `git add tests/task-stage-order.test.js tests/gate-answered.js && git commit -am "feat: task.js stage refuses a forward move before the gate is answered"`.

## Task 10: guard — 交棒後排隊、唯讀 agent 與受控站寫自己的 scratch

**Files:**
- Modify: `hooks/guard.js:113-290` — `ownScratch` 在 `main` 裡 120 行之後、第一個 `if (shell) {`（125）之前算一次，兩個 shell block 外；唯讀 agent（133）與受控站（200）用 `writesOnlyUnder` 放行 scratch；`away` 在 220、287 兩處加 `registry.handedOver(mine)`
- Modify: `lib/guard.js` — `stopReason`（714-722）交棒分支、新 export `HANDOVER_PREFIX`
- Test: `tests/guard-scratch-writes.test.js`
- Test: `tests/guard-split.test.js`

**Interfaces:**
- Consumes: Task 4 的 `writesOnlyUnder(command, dir, cwd)`；Task 8 的 `registry.handedOver(data)`；Task 2 的 `intercept`（hooks/guard.js 已 import）
- Produces: `HANDOVER_PREFIX = 'fankeel: queued after the plan-gate handover'`（以 `fankeel: queued` 開頭）。

**Dispatch:** implementer, opus, high

1. Write the failing tests.

In `tests/guard-split.test.js`, append:

```js
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { HANDOVER_PREFIX } = require('../lib/guard.js');

test('handoverAt alone queues git push: deny, fankeel: queued, stopped carries queued:true', () => {
    const sid = 'aaaaaaaa-0000-4000-8000-000000000001';
    const root = tmp('fankeel-guard-handover-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    const file = path.join(root, '.fankeel', 'sessions', sid + '.json');
    fs.writeFileSync(file, JSON.stringify(Object.assign({ task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), handoverAt: '2026-11-11T03:00:00.000Z' }, PRE)) + '\n');
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'guard.js')], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        input: JSON.stringify({ session_id: sid, cwd: root, tool_name: 'Bash', tool_input: { command: 'git push origin main', description: 'push' } }),
    });
    const out = JSON.parse(r.stdout).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith('fankeel: queued'));
    assert.ok(out.permissionDecisionReason.startsWith(HANDOVER_PREFIX));
    const stopped = JSON.parse(fs.readFileSync(file, 'utf8')).stopped;
    assert.equal(stopped[stopped.length - 1].queued, true);
});
```

In `tests/guard-scratch-writes.test.js` (new file):

```js
'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §2: a read-only
// agent and a controlled stage's controller may write their own task's
// scratch; anywhere else is still refused.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
function project(over, profile) {
    const root = tmp('fankeel-guard-scratch-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }, over)) + '\n');
    if (profile) fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(profile));
    return root;
}
const scratch = (root) => path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'scratch').replace(/\\/g, '/');
function guard(root, command, extra) {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'guard.js')], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        input: JSON.stringify(Object.assign({ session_id: SID, cwd: root, tool_name: 'Bash', tool_input: { command } }, extra)),
    });
    return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null;
}
const READER = { agent_id: 'a1', agent_type: 'fankeel-reader' };

test('a read-only agent writes its own task scratch; elsewhere is refused', () => {
    const root = project({});
    assert.equal(guard(root, 'echo x > ' + scratch(root) + '/probe.txt', READER), null);
    assert.equal(guard(root, 'echo x > a.txt', READER).permissionDecision, 'deny');
});

// A regression test, not a red-first one: CONTEXT_RUN (lib/guard.js:399)
// already lets `context.js add` through. It pins that pair down.
test('a judge running context.js add is let through; another context.js verb is still refused', () => {
    const root = project({});
    const judge = { agent_id: 'a1', agent_type: 'fankeel-judge' };
    assert.equal(guard(root, 'node "F:/ymlab/fankeel-dist/scripts/context.js" add "a > b" --at lib/a.js:1 --session ' + SID, judge), null);
    assert.equal(guard(root, 'node "F:/ymlab/fankeel-dist/scripts/context.js" clear --session ' + SID, judge).permissionDecision, 'deny');
});

test('a controlled stage controller logs commit.js into its scratch; a write elsewhere is refused', () => {
    const root = project({}, { 'stage.agents': ['build'] });
    assert.equal(guard(root, 'node F:/ymlab/fankeel/scripts/commit.js -m m > ' + scratch(root) + '/commit.log 2>&1'), null);
    assert.equal(guard(root, 'echo x > lib/a.js').permissionDecision, 'deny');
});
```

If `fankeel-judge` is not in `READ_ONLY_AGENTS` (`lib/guard.js`), use the judge agent type that is. If `scratchDir` resolves the scratch somewhere other than `.fankeel/build/task-<started>/scratch`, read it in `hooks/guard.js` and make `scratch()` match.

2. Run: `node --test tests/guard-split.test.js tests/guard-scratch-writes.test.js` — the handover, read-only scratch and controller scratch tests fail; the context.js test passes already (lib/guard.js:399), as a regression test should.

3. Write the implementation.

In `lib/guard.js`, replace `stopReason` (lines 714-722) and add the prefix beside `QUEUE_PREFIX` (line 668):

```js
// docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: after the plan
// gate's handover the stop is queued whether or not the user is here.
const HANDOVER_PREFIX = 'fankeel: queued after the plan-gate handover';

function stopReason(data, hit) {
    if (Number.isFinite(data && data.leavingAt)) {
        return QUEUE_PREFIX + ' — `' + hit + '` (' + HARD_STOPS[hit].says + ') did not run; it is on the list the user '
            + 'is shown when they are back. Skip this step, carry on with the work that does not need it, and name it '
            + 'under 還剩什麼 in your handoff.';
    }
    if (data && typeof data.handoverAt === 'string' && data.handoverAt) {
        return HANDOVER_PREFIX + ' — `' + hit + '` (' + HARD_STOPS[hit].says + ') did not run; it is on the 收工清單 '
            + 'written before land\'s gate. Skip this step, carry on with the work that does not need it, and name it '
            + 'under 還剩什麼 in your handoff.';
    }
    return STOP_PREFIX + ' (task.js preanswer), so `' + hit + '` waits for a person — '
        + HARD_STOPS[hit].says + '. Approve it if you are here; if not, it waits until you are.';
}
```

and add `HANDOVER_PREFIX, writesOnlyUnder` to the exports if `writesOnlyUnder` is not there yet (Task 4 added it).

In `hooks/guard.js`, import `writesOnlyUnder` beside `writesFiles` from `lib/guard.js`. In `main`, after line 120 (`const command = …`) and before the first `if (shell) {` on line 125 — outside both `if (shell)` blocks, at `main`'s own indent — compute the task's scratch once:

```js
    let ownScratch = null;
    try {
        ownScratch = shell && mine ? scratchDir(root, withCheckout(root, mine, registry.launchRoot(payload)), payload.session_id) : null;
    } catch (e) { /* no scratch: nothing is exempt */ }
    const scratchOnly = (cmd) => Boolean(ownScratch) && writesOnlyUnder(cmd, ownScratch, payload.cwd || root);
```

change line 133 to:

In `hooks/guard.js`:

```js
        if (payload.agent_id && readOnlyAgentType(payload.agent_type) && writesFiles(command) && !scratchOnly(command)) {
```

change line 200 to:

In `hooks/guard.js`:

```js
        if (!payload.agent_id && writesFiles(command) && !(ownScratch && writesOnlyUnder(command, ownScratch, payload.cwd || root))) {
```

(`ownScratch` is in scope at both line 133 and line 200 because it is declared before both `if (shell)` blocks.)

Change line 220:

In `hooks/guard.js`:

```js
        const away = Boolean(stop) && (Number.isFinite(mine.leavingAt) || registry.handedOver(mine));
```

and line 287:

In `hooks/guard.js`:

```js
            const away = Number.isFinite(mine.leavingAt) || registry.handedOver(mine);
```

4. Run: `node --test tests/guard-split.test.js tests/guard-scratch-writes.test.js tests/guard-preanswer.test.js tests/intercepts.test.js`.

5. Commit: `git add tests/guard-scratch-writes.test.js && git commit -am "feat: after the handover hard stops are queued; read-only agents write their own scratch"`.

## Task 11: 收工清單在 land 關卡前寫成 `queued.sh`

**Files:**
- Modify: `lib/queued.js` — 新 `landList(data)`、`writeLandList(file, data, headOf)`、`landLines(file, list)`
- Modify: `scripts/task.js:844-1060` — `handsLines`（854）加「晚點做，記到收工清單 (Recommended)」；`cmdStage` 進 land 時寫清單並列出
- Modify: `skills/fankeel-build/SKILL.md` — hands 段（183-195）同樣的選項
- Read: `hooks/inject.js` — 280-300，`queued.sh` 的位置
- Read: `lib/handoff.js` — `dirFor(root, data)`
- Read: `tests/gate-answered.js` — `answerGate`
- Test: `tests/land-queue.test.js`

**Interfaces:**
- Consumes: Task 9 的 `answerGate(dir, args, session)`；Task 10 寫進 `stopped` 的 `queued:true` 項目
- Produces: `landList(data) → {queued: entry[], later: string[]}`（`later` 是 `later: ` 開頭的 note，去掉字首）；`writeLandList(file, data, headOf) → {queued, later} | null`（兩者皆空時 null 且不寫檔）；`landLines(file, list) → string`。

**Dispatch:** implementer, opus, high

1. Write the failing test.

In `tests/land-queue.test.js` (new file):

```js
'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: the 收工清單 is
// written as queued.sh when the task enters land, and land's report lists it.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');
const { landList, writeLandList, landLines } = require('../lib/queued.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
const DATA = {
    stopped: [{ kind: 'push', command: 'git push origin main', at: Date.parse('2026-11-11T03:00:00Z'), queued: true, why: 'push' }, { kind: 'delete', command: 'rm x', at: 1 }],
    notes: ['later: Task 12 — 在手機上按一次', 'hands: later'],
};

test('landList takes the queued entries and the later notes', () => {
    const l = landList(DATA);
    assert.equal(l.queued.length, 1);
    assert.deepEqual(l.later, ['Task 12 — 在手機上按一次']);
});

test('writeLandList writes both into one script, or nothing when both are empty', () => {
    const file = path.join(tmp('fankeel-land-queue-'), 'queued.sh');
    const list = writeLandList(file, DATA, () => null);
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /# git push origin main/);
    assert.match(text, /在手機上按一次/);
    assert.match(landLines(file, list), /收工清單/);
    const none = path.join(tmp('fankeel-land-queue-none-'), 'queued.sh');
    assert.equal(writeLandList(none, { stopped: [], notes: [] }, () => null), null);
    assert.equal(fs.existsSync(none), false);
});

test('stage land writes queued.sh in the task directory and prints each entry', () => {
    const root = tmp('fankeel-land-queue-stage-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'verify', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }, DATA)) + '\n');
    answerGate(root, ['stage'], SID);
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'task.js'), 'stage', 'land', '--session', SID], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /收工清單/);
    assert.match(r.stdout, /git push origin main/);
    assert.ok(fs.existsSync(path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'queued.sh')));
});
```

If the record keeps notes under a field other than `notes`, read `registry.notesOf` and seed that field instead.

2. Run: `node --test tests/land-queue.test.js` — fails.

3. Write the implementation.

In `lib/queued.js`, change the require on line 8 to `const { stoppedOf, notesOf } = require('./registry.js');`, add `const fs = require('node:fs');` and `const path = require('node:path');` above it, and add before `module.exports`:

```js
// docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: the 收工清單.
// What was queued (hooks/guard.js) and what the user chose to do by hand
// later (a `later: ` note, from the hands question), written when the task
// enters land — not only when the user comes back and types.
const LATER = /^later: /;
function landList(data) {
    return { queued: queuedOf(data), later: notesOf(data).filter((n) => LATER.test(n)).map((n) => n.replace(LATER, '')) };
}

function writeLandList(file, data, headOf) {
    const list = landList(data);
    if (!list.queued.length && !list.later.length) return null;
    const later = list.later.length
        ? ['', '# 晚點親手做（hands，已記 TODO）:'].concat(list.later.map((l, i) => '# h' + (i + 1) + '. ' + l)).join('\n') + '\n'
        : '';
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, queuedScript(list.queued, headOf) + later);
    return list;
}

function landLines(file, list) {
    if (!list) return '收工清單：沒有排隊的動作';
    const out = ['收工清單：' + file.replace(/\\/g, '/') + '（' + list.queued.length + ' 條排隊、' + list.later.length + ' 條親手做）— land 的報告逐條列出：'];
    list.queued.forEach((e, i) => out.push('  ' + (i + 1) + '. ' + e.kind + ' · ' + String(e.command).split('\n')[0]));
    list.later.forEach((l, i) => out.push('  h' + (i + 1) + '. ' + l));
    return out.join('\n');
}

module.exports = { queuedOf, queuedScript, queuedLine, landList, writeLandList, landLines };
```

(replacing the old `module.exports` line).

In `scripts/task.js` `handsLines`, line 854 becomes:

```js
        .concat(['Ask the user now, before the first dispatch: after the other tasks and before build\'s gate, in this session with them; they do it first and say when; or 晚點做，記到收工清單 (Recommended) — each a TODO entry (`todo.js new`) and a `task.js note "later: Task <n> — <what>"`, listed on the 收工清單 when land opens. Then `task.js note "hands: <the answer>"`.']);
```

In `scripts/task.js` `cmdStage`, after the `if (leaving) { … }` block (line 1046):

```js
    // docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: the 收工清單
    // goes down before land's gate, beside hooks/inject.js's queued.sh.
    if (name === 'land') {
        try {
            const dir = require('../lib/handoff.js').dirFor(root, data);
            if (dir) {
                const queuedLib = require('../lib/queued.js');
                const file = path.join(dir, 'queued.sh');
                line += NL + queuedLib.landLines(file, queuedLib.writeLandList(file, data, require('../lib/guard.js').headAt));
            }
        } catch (e) { /* housekeeping: the stage has changed */ }
    }
```

In `skills/fankeel-build/SKILL.md`, the hands paragraph (lines 188-191) — replace `which asks the user then — after the other tasks and before this stage's gate, in this session with them; they do it first and say when; or skip, each becoming a TODO entry — and notes the answer with` with:

```md
`AskUserQuestion`, which asks the user then — after the other tasks
and before this stage's gate, in this session with them; they do it first and
say when; or `晚點做，記到收工清單 (Recommended)`, each becoming a TODO entry
and a `task.js note "later: Task <n> — <what>"` that `task.js stage land`
writes into the 收工清單 (`queued.sh`) — and notes the answer with
```

4. Run: `node --test tests/land-queue.test.js tests/hands.test.js` (hands.test must still find `Ask the user now, before the first dispatch`).

5. Commit: `git add tests/land-queue.test.js && git commit -am "feat: 收工清單 written as queued.sh when land opens"`.

## Task 12: 交棒後的站內題由 gate 代答

**Files:**
- Modify: `hooks/gate.js` — 新 `handoverFor(mine, questions)`；`emit` 收 `opts.judged`，交棒後代答單題恰一個 (Recommended) 的站內題並記 `answered`；預答關卡也記一行
- Read: `lib/registry.js` — `handedOver`
- Test: `tests/gate-handover.test.js`

**Interfaces:**
- Consumes: Task 8 的 `registry.handedOver(data)`；Task 2 的 `intercept(rule, decision, extra)`
- Produces: none（hook 行為：`permissionDecisionReason` 以 `fankeel: answered after the plan-gate handover: ` 開頭；日誌列 `hook gate, rule handover, decision answered, mode handover`）

**Dispatch:** implementer, opus, high

1. Write the failing test.

In `tests/gate-handover.test.js` (new file):

```js
'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: after the
// handover a single in-stage question with exactly one (Recommended) option
// is answered by hooks/gate.js and logged; anything else is asked.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const lib = require('../lib/intercepts.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
function seed(over) {
    const root = tmp('fankeel-gate-handover-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
        handoverAt: '2026-11-11T03:00:00.000Z', preanswer: { answers: { build: 'Recommended' }, stops: ['push'], at: 1 },
    }, over)) + '\n');
    return root;
}
const q = (labels, multi) => [{ question: '用哪個 port？', header: 'port', multiSelect: Boolean(multi), options: labels.map((label) => ({ label, description: 'd' })) }];
function ask(root, questions) {
    const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
        input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}

test('one question, one (Recommended): answered and logged', () => {
    const root = seed({});
    const out = ask(root, q(['3000 (Recommended)', '8080'])).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.deepEqual(out.updatedInput.answers, { '用哪個 port？': '3000 (Recommended)' });
    assert.ok(out.permissionDecisionReason.startsWith('fankeel: answered after the plan-gate handover: '));
    const rows = lib.read(root, new Date().toISOString().slice(0, 10));
    assert.deepEqual([rows[0].hook, rows[0].rule, rows[0].decision, rows[0].mode], ['gate', 'handover', 'answered', 'handover']);
});

test('no mark, two marks, two questions, multiSelect, or no handover: asked', () => {
    for (const [root, questions] of [
        [seed({}), q(['3000', '8080'])],
        [seed({}), q(['3000 (Recommended)', '8080 (Recommended)'])],
        [seed({}), q(['3000 (Recommended)', '8080']).concat(q(['a (Recommended)', 'b']))],
        [seed({}), q(['3000 (Recommended)', '8080'], true)],
        [seed({ handoverAt: undefined }), q(['3000 (Recommended)', '8080'])],
    ]) {
        const out = ask(root, questions).hookSpecificOutput;
        assert.ok(!out || !out.updatedInput || !out.updatedInput.answers, JSON.stringify(questions));
    }
});
```

2. Run: `node --test tests/gate-handover.test.js` — fails.

3. Write the implementation, in `hooks/gate.js`.

Change line 61 to `const { run, parse, refuse, intercept } = require('../lib/hook.js');`. Below `preanswerFor` add:

```js
// docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: after the plan
// gate's handover, an in-stage question — one question, one choice, exactly
// one option marked (Recommended), not a stage gate — takes that option.
// Zero or several marks, several questions, or a judgement's question: asked.
function handoverFor(mine, questions) {
    if (!registry.handedOver(mine) || !Array.isArray(questions) || questions.length !== 1) return null;
    const q = questions[0];
    if (!q || q.multiSelect === true || !Array.isArray(q.options)) return null;
    if (isGate(mine, questions) || backGate(mine, questions)) return null;
    const marked = q.options.map((o) => String((o && o.label) || '')).filter((l) => RECOMMENDED.test(l));
    if (marked.length !== 1) return null;
    return { label: marked[0], answers: { [q.question]: marked[0] } };
}
```

Replace `emit`'s head and answer block (lines 221-251):

In `hooks/gate.js`:

```js
function emit(out, payload, root, mine, values, opts) {
    const asked = payload.tool_input && payload.tool_input.questions;
    // A pre-answer is read first, so a gate this task already answered is
    // neither held for an away user nor left waiting on the station.
    let pre = null;
    try { pre = preanswerFor(mine, asked, handoffPath(root, mine, mine.stage)); } catch (e) { /* housekeeping: asked as usual */ }
    let handed = null;
    if (!pre && !(opts && opts.judged)) {
        try { handed = handoverFor(mine, asked); } catch (e) { /* housekeeping: asked as usual */ }
    }
    try {
        if (!pre && !handed && holdsForAway(mine, values) && registry.setAway(root, payload.session_id)) {
            refuse(HOLD, 'away-hold');
            return;
        }
    } catch (e) { /* housekeeping: the question goes out as it was */ }
    try {
        registry.gateOpen(root, payload.session_id, { stage: mine.stage, hash: hashOf(asked) });
    } catch (e) { /* housekeeping */ }
    let answers = pre ? pre.answers : handed ? handed.answers : null;
    if (pre) {
        try { registry.markPreanswered(root, payload.session_id, mine.stage, pre.label); } catch (e) { /* housekeeping */ }
    } else if (!handed) {
        try {
            answers = stationAnswers(root, mine, values, asked);
        } catch (e) { /* housekeeping: the question goes to the terminal */ }
    }
    if (answers) {
        out.hookSpecificOutput = {
            hookEventName: 'PreToolUse',
            permissionDecision: 'allow',
            permissionDecisionReason: pre ? 'fankeel: pre-answered for this task (task.js preanswer): ' + pre.label
                : handed ? 'fankeel: answered after the plan-gate handover: ' + handed.label
                    : 'fankeel: answered on the station',
            updatedInput: Object.assign({}, payload.tool_input, { answers }),
        };
    }
```

(the rest of `emit`, from the `gate.away` comment on, is unchanged), and after its final `process.stdout.write(JSON.stringify(out));` line:

In `hooks/gate.js`:

```js
    if (pre || handed) intercept(pre ? 'preanswer' : 'handover', 'answered', { digest: (pre || handed).label + ' ← ' + (Array.isArray(asked) && asked[0] ? asked[0].question : '') });
```

At the judged call (line 444) pass the flag: `if (same) return emit({}, payload, root, mine, values, { judged: true });`. Every other `emit(` call keeps its five arguments.

4. Run: `node --test tests/gate-handover.test.js tests/gate-preanswer.test.js tests/intercepts.test.js`.

5. Commit: `git add tests/gate-handover.test.js && git commit -am "feat: after the handover hooks/gate.js answers single (Recommended) in-stage questions"`.

## Coverage

| promise | task |
|---|---|
| `lib/intercepts.js` 仿 `lib/timing.js`，每次攔截 append 一行到 `.fankeel/build/intercepts/<UTC 日期>.jsonl`：`at, session, task, agent, stage, hook, rule, decision, digest, mode`。 | Task 1 |
| 掛在共同出口：`lib/hook.js` 的 `refuse()`，以及 `hooks/guard.js` 直接寫 stdout 的硬停與 deny、`hooks/gate.js` 的 deny 與代答、`hooks/stop.js` 的 block。 | Task 2（refuse、guard、stop；gate 的 deny 走 refuse），Task 12（gate 代答） |
| 寫入失敗或沒有 `.fankeel` 時，hook 的 stdout 與 exit code 與今天逐位元相同。日誌永不改變決定。 | Task 2 |
| 彙總是 `lib/intercepts.js` 的一支 `summary(root, {since, session, task})`；`scripts/sessions.js --intercepts [--since <date>] [--session <id>] [--task <id>]` 印依 hook＋rule 彙總的表 | Task 1（summary），Task 3（CLI） |
| station 攔截摘要（使用者在 design 關卡追加）： | 其他組 — [2026-11-11-plan-handover-b-station.md](2026-11-11-plan-handover-b-station.md) |
| 不做：完結任務卡與逐站歷程重開，另開 TODO「完結任務卡：每個任務留一份可重開的歷程」（判決 docs/90-agent/judgements/2026-11-11-task-closing-card.md），排在本 task 之後，拿本 task 當第一張卡的樣本。 | struck — spec 自己標為不做，另開 TODO |
| 判決 Summary §3 的 11 種誤判各一條測試，加在 `tests/guard-false-positives.test.js`（guard 類）與 `tests/gate-plain.test.js`（plain 類） | Task 4（launch、delete、merge、rules、唯讀寫入判定，在 `tests/guard-false-positives.test.js`），Task 10（scratch 寫入、context.js add、controller commit.js，在 `tests/guard-scratch-writes.test.js`；context.js add 是回歸測試，`lib/guard.js:399` 已放行），Task 5（plain，在 `tests/gate-plain.test.js`） |
| gate 的 plain 檢查：同一則訊息先印 plain 再問，第一次就通過。 | Task 5 |
| stop hook 的判決回覆檢查（`lib/askreply.js`）：同一個 task 已歸檔的判決，之後每一回合都被要求重貼完整區塊 | Task 6 |
| 驗收：把判決盤點表裡人工標為無害的不重複指令重放過今天的 `lib/guard.js`，全部回 null；標為真該停的全部回原類別。 | Task 4 step 5 |
| 預答不再是 plan 關卡後的另一題。plan 關卡（路線沒有 plan 時是 design 關卡）的選項固定為 | Task 7 |
| `hooks/resume.js` 看到交棒選項被答：一次寫入路線上每一站的預答（沿用 `registry.awayAnswers`）與新欄位 `handoverAt`。 | Task 8（寫入），Task 9（task 換新與 down 時清） |
| `hooks/guard.js`：`handoverAt` 或 `leavingAt` 有值時，push／delete／merge／launch／rules 一律 deny 並排進 stopped（`queued:true`） | Task 10 |
| 收工清單在 land 關卡前寫成 `queued.sh`（沿用 `lib/queued.js`），land 的報告列出每一條 | Task 11（進 land 時寫 `queued.sh` 並逐條印出），Task 7（land 規則「還剩什麼」：報告逐條列出那份清單） |
| 交棒後的站內題：單題、恰好一個 `(Recommended)` 的 AskUserQuestion 由 `hooks/gate.js` 代答並記一行 `answered` | Task 12（代答），Task 11（hands 題的晚點做） |
| `task.js stage <後面的站>`：目前這站的關卡沒有作答紀錄就拒絕，exit 非 0、stage 不變。 | Task 9 |
| 規則頁：`docs/90-agent/reference/enforcement.md` 加一節「換站順序」 | 其他組 — [2026-11-11-plan-handover-c-docs.md](2026-11-11-plan-handover-c-docs.md) |
| 決定頁：新開 `docs/03-decisions/2026-11-11-plan-handover.md` | 其他組 — [2026-11-11-plan-handover-c-docs.md](2026-11-11-plan-handover-c-docs.md) |
| `tests/intercepts.test.js`：guard 收到 `rm -rf src`（預答中）後日誌恰好多一行，hook guard、rule delete、decision ask | Task 2 |
| `tests/guard-false-positives.test.js`：上面 11 種各一條放行、一條仍攔。 | Task 4（launch、delete、merge、rules、唯讀寫入判定，在本檔），Task 10（scratch 寫入、context.js add、controller commit.js，放行與仍攔成對，在 `tests/guard-scratch-writes.test.js`），Task 5（plain，在 `tests/gate-plain.test.js`） |
| `tests/gate-plain.test.js`：帶四行 plain 的 assistant 訊息在 hook 啟動後 200ms 才寫入 transcript，第一次問就通過。 | Task 5 |
| `tests/gate-preanswer.test.js`：答交棒選項後 `preanswer` 與 `handoverAt` 都在；答「每站照問」都不在；進 plan 的文字不再要求問 header `預答` 的題。 | Task 8（resume），Task 7（plan 文字，在 `tests/stages-preanswer.test.js`） |
| `tests/guard-split.test.js`：只有 `handoverAt`、沒有 `leavingAt` 時，`git push origin main` 回 deny、reason 以 `fankeel: queued` 開頭 | Task 10 |
| `tests/task-stage-order.test.js`：`stage plan` 後未答關卡就 `stage build`，exit 非 0、stage 不變；關卡答完後 exit 0。 | Task 9 |
| `tests/intercepts.test.js` 另一條：每行的 `task` 等於該 session 的 `task-<started>`；沒有 task 時是空字串。 | Task 2 |
| `tests/station-intercepts.test.js`：日誌三行分屬兩個 session，被問的 session `intercepts.total` 是 2 | 其他組 — [2026-11-11-plan-handover-b-station.md](2026-11-11-plan-handover-b-station.md) |
| 產物檢查：同一天的 intercepts 日誌，`sessions.js --intercepts` 的總數等於檔案行數；station 上某 session 的總數等於 `sessions.js --intercepts --session <id>` 的總數。 | Task 3（總數等於行數），station 那半在 B 組 |
