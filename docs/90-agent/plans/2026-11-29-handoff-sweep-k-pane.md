---
status: design-intent
last_verified: 2026-11-30
---

# 盤點後交棒 K pane — build 任務耗時、pane-todo 終端畫面豁免、work-card 拍圖列 Implementation Plan

**Goal:** ledger 記下每個 build 任務的開始與結束，Pane 的 tasks 分頁計畫步驟列逐列畫出分鐘數（沒有 subagent 也畫），總覽畫面不改；`pane-todo`、`pane-todo-412` 兩頁記下 328 寬終端畫面的豁免，而且 render reviewer 照 `exempt` 跳過列出的 finding；為 I 組在 render.json 加 `work-card` 頁與 28901 origin；R18 的 render.json 兩頁（f-gate-wide-v3、f-gate-wide-v3-412）照現狀重跑確認。
**Architecture:** `scripts/ledger.js` 在任務第一次 `brief`（含 `workflow` 送出的每個任務）時寫一行 `Time: Task <n> start <ISO>`，`complete` 在完成行後寫 `Time: Task <n> end <ISO>`；`hooks/pane-status.ts` 新增 `ledgerTimes`／`taskMs`，`tasksBlock` 沒有 subagent 時用 ledger 的時間算分鐘；`hooks/pane.ts` `planOf` 把時間掛進 `PlanInfo.times`。總覽的 done/total（`hooks/pane-svg.ts:1055-1077` `build-progress`）與「沒有 ledger 也畫 0/N」（`hooks/pane.ts:342-374`）已在 main，本組只用測試釘住，不改（R19：總覽改版要先給使用者看，列進給使用者的清單）。豁免是 render.json 頁上的 `exempt` 鍵（`lib/shots.js:91-113` 的 `parseTargets` 不認的鍵照收不拒），`agents/fankeel-render-reviewer.md` 新增 **Exempt** 一段讓它有約束力，頁面本身多一段說明。
**Tech Stack:** Node >=22.13（package.json `engines`），CommonJS 的 scripts 與 tests，hooks 是 TypeScript，測試以 `import(pathToFileURL(...))` 直接載入 `.ts`（tests/pane-multi-group.test.js:12），`node:test`。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- `scripts/`、`tests/` 是 `'use strict'` CommonJS、四格縮排；`hooks/*.ts` 是兩格縮排、不加分號（hooks/pane-status.ts、hooks/pane.ts 現狀）。不加任何 npm 依賴（CONTRIBUTING.md:41），不在 `hooks/` 下開新檔。
- 每個匯出的名字都要有 importer；新測試檔要先 `git add` 才會被 `tests/source.test.js` 看見（CONTRIBUTING.md:24）。
- ledger 第一行格式不變：`# fankeel build ledger — plan: <plan>`（lib/ledger.js:19），完成行照 `ledger.completionLine`（lib/ledger.js:115-117）寫，`Time:` 行另起一行，不塞進完成行——`COMPLETE_RANGE`（lib/ledger.js:35）與 `ledgerDoneIds`（hooks/pane-status.ts:437-446）都不動。
- `scan` 區塊以 `LEDGER_LINE`（scripts/ledger.js:435）判斷結尾，新行首 `Time: ` 要加進去，否則 `scan` 之後寫的時間行會被吞進 `## groups` 區塊。
- `hooks/pane.ts` 有 1619 行、超過 READ_CAP 1500，只改 `:1-374`；`scripts/ledger.js` 只改 `:430-1170`，`hooks/pane-status.ts` 只改 `:290-835`。
- `.fankeel/render.json` 的 `untraced` 是 `scripts/**`、`lib/**`、`hooks/**`（render.json:94）；`tests/pane-todo-press.test.js` 是 `pane-todo`、`pane-todo-412`、`pane-tasks-steps` 三頁的 `src`，改它會被 `hooks/guard.js` 的前端檢查看見——design.md 已有 confirmed `## Situation` 與區塊表（`.fankeel/build/task-20261129T142248/design.md:21`、`:47`），而且本組不加新 `data-block`，guard 放行。
- render.json 每一頁的非萬用字元 `src` 必須在樹裡（tests/render-json-repo.test.js:45-52），帶 `assets/station-v2/**` 的頁的 `ready`／`act` 選擇器名字必須在 bundle 裡（tests/station-v2-render-json.test.js:100-131）。
- `agents/*.md` 是英文、約 80 字換行；測試以 `.replace(/\s+/g, ' ')` 攤平後比對（tests/render-reviewer-layout.test.js:10）。
- 測試暫存目錄一律從 `tests/tmp.js` 拿；`ledger.js` 子行程照 tests/ledger-brief-task.test.js:15-16 先把 `CLAUDE_CONFIG_DIR` 指到暫存目錄、刪掉 `CLAUDE_PROJECT_DIR`。
- implementer 只跑自己的測試檔與計畫列出的鄰居；全套由 parent 以 `suite.js --fast` 跑。
- 版本號只由 `scripts/version.js` 動，本組不動。

## Risks

- `brief` 也在 plan 審查時被人或 reviewer 叫，若寫進 ledger 會把審查時間算成開始 — Task 1 — `markStart` 只寫進已經 `init` 且第一行屬於本計畫的 ledger（沒有 progress.md 就不寫），測試有一案「init 之前 brief 不建 ledger」。
- 其他讀 ledger 的程式（lib/detail.js `tasksOf`、lib/thread.js、`ranges`）若逐行比對未知行會出錯 — Task 1 — 先 `grep -n "progress.md" lib/detail.js lib/thread.js`，確認它們只用 `lib/ledger.js` 的 regex 取行；跑 `node --test tests/ledger*.test.js tests/detail-tasks.test.js tests/thread.test.js` 確認不紅（只跑不改）。
- `tasksBlock` 的 `live` 改成「ledger 有開始、沒完成也算在跑」後，`running`（以 inflight 標記畫 ◉ 的那條）在 ledger 有時間時不再出現 — Task 2 — 跑 `node --test tests/pane-status.test.js tests/pane-v3-overview.test.js tests/pane-spend.test.js`；這些 fixture 的 plan 都沒有 `times`，行為應不變。
- 已知限制：index（2+ 組）的建置走 `groupsBlock`，一組一列，分鐘數照舊來自 agent，不讀 ledger 的 `Time:` 行；Task 1 寫的時間只畫在單一計畫的 tasks 分頁任務列上 — Task 2 — 不改 `groupsBlock`，R19 只承諾 tasks 分頁逐列分鐘數；跨組的 ledger 耗時要另開任務。
- render reviewer 的 **Exempt** 規則只認開頭原文相符的 finding；探針字樣改了（例 `reflow page: scrolls sideways at width 305` 換寬度）就不再相符，又回到擋 ship — Task 3 — 測試釘住三項原文（docs/90-agent/reports/2026-11-26-patrol-shots.md:22-25）；派 render reviewer 時 brief 仍寫明基準 `8c5cc0390` 並實拍，豁免以外的 finding 照 **Old and new** 判。
- `work-card` 頁的 `ready` 是 `[data-block="card-status"]`，I 組 Task 3 重建 `assets/station-v2/app.js` 之前 bundle 沒有這個名字（2026-11-30 查過 `card-status` 不在 assets/station-v2），先加會讓 tests/station-v2-render-json.test.js:100 紅；而 I 組 Task 3 第 5 步又要先看到這兩列 — Task 3 — 第 8 步先查 bundle，沒有就不加、task 留開，順序寫在 notes 交 plan 站。
- R18 的 render.json 兩頁與 tests/pm-gate-render-rows.test.js 的既有斷言已由 6f74352b4 落地、2026-11-29 實跑 fail 0 — Task 3 — 只在檔尾加新測試，不改既有三個；若 J1 改了 `details.pm-rep` 的 selector，既有斷言會紅，那是 J1 的事，記進 ledger 不在本組修。

## Task 1: ledger 記每個任務的開始與結束

**Covers:** R19
**Components:** none
**Flows:** none

**Files:**
- Modify: `scripts/ledger.js:430-1170` — `LEDGER_LINE` 加 `Time: `；新增 `TIME_LINE`、`timeLine`、`markStart`；`brief` 與 `workflowFile` 送出任務時叫 `markStart`；`complete` 在完成行後寫結束行
- Read: `lib/ledger.js` — `ledgerPath`、`owns`、`completed`、`append`、`completionLine`，不改
- Read: `tests/tmp.js` — 暫存目錄
- Read: `tests/ledger-brief-task.test.js` — 計畫 fixture 與子行程寫法（:15-50）
- Test: `tests/pane-build-progress.test.js`

**Interfaces:**
- Consumes: none
- Produces: ledger 行 `Time: Task <n> start <ISO>` 與 `Time: Task <n> end <ISO>`（`<ISO>` 是 `new Date().toISOString()`，例 `2026-11-29T10:00:00.000Z`）；每個任務至多一行 start（第一次 brief），每次 `complete` 一行 end，緊接在它的完成行後

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/pane-build-progress.test.js` with:

```js
'use strict';
// pane-38 (handoff-sweep design R19): the ledger keeps when each task went out and came back, and the Pane draws it —
// the tasks tab gives every task its minutes, with no subagent behind any task; the overview's build row is unchanged
// and only guarded here. The overview row itself is hooks/pane-svg.ts stepsOf; planOf's 0/N before a ledger is design §5's.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

// `workflow` and `brief` read the profile; pinned to an empty config directory.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-pane-build-progress-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const PLAN = 'docs/plans/2026-11-29-demo.md';
const TIME = /^Time: Task (\d+) (start|end) (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)$/;

const task = (n, file) => ['## Task ' + n + ': task ' + n, '', '**Files:**', '- Modify: `' + file + '`', '',
    '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '', '**Dispatch:** implementer, sonnet', ''].join('\n');
const PLAN_TEXT = ['# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '',
    task(1, 'lib/a.js'), task(2, 'lib/b.js'), task(3, 'lib/c.js')].join('\n');

function project() {
    const dir = tmp('fankeel-pane-build-progress-');
    execFileSync('git', ['init', '-q'], { cwd: dir, stdio: 'ignore' });
    fs.mkdirSync(path.join(dir, 'docs', 'plans'), { recursive: true });
    fs.writeFileSync(path.join(dir, PLAN), PLAN_TEXT);
    return dir;
}
const ledger = (dir, ...args) => execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', PLAN, ...args], { cwd: dir, encoding: 'utf8' });
const progressFile = (dir) => path.join(dir, '.fankeel', 'build', '2026-11-29-demo', 'progress.md');
const times = (text) => text.split(/\r?\n/).map((l) => TIME.exec(l)).filter(Boolean).map((m) => [Number(m[1]), m[2]]);

test('brief writes a task\'s start once, complete its end after the completion line; a brief before init writes no ledger', () => {
    const dir = project();
    ledger(dir, 'brief', '1');
    assert.equal(fs.existsSync(progressFile(dir)), false, 'no ledger before init');
    ledger(dir, 'init');
    ledger(dir, 'brief', '1');
    ledger(dir, 'brief', '1');
    ledger(dir, 'brief', '2');
    ledger(dir, 'complete', '1', 'one landed');
    ledger(dir, 'brief', '1');
    const text = fs.readFileSync(progressFile(dir), 'utf8');
    assert.deepEqual(times(text), [[1, 'start'], [2, 'start'], [1, 'end']]);
    const all = text.split(/\r?\n/);
    const done = all.findIndex((l) => /^Task 1: complete — one landed/.test(l));
    const end = all.findIndex((l) => /^Time: Task 1 end /.test(l));
    assert.ok(done >= 0 && end === done + 1, 'the end line follows its completion line');
    const at = (n, edge) => Date.parse(TIME.exec(all.find((l) => l.startsWith('Time: Task ' + n + ' ' + edge)))[3]);
    assert.ok(at(1, 'start') <= at(1, 'end'));
    assert.match(ledger(dir, 'show'), /done 1 of 3/);
});
```

2. Run it and watch it fail:

```
node --test tests/pane-build-progress.test.js
```

Expected: fails on `times(text)` — the ledger holds no `Time:` line yet.

3. Write the implementation. In `scripts/ledger.js`, line 435, replace the `LEDGER_LINE` line with:

```js
const LEDGER_LINE = /^(Task \d+: complete\b|Ruling: |Fix: |Plan: |Time: |## )/;
```

In `scripts/ledger.js`, directly above `function writeBrief(root, planOpt, n) {` (line 851), add:

```js
// pane-38: when each task went out and came back, for the Pane's per-task
// minutes (hooks/pane-status.ts ledgerTimes reads the same shape). A task's
// first brief is its start — a second brief is a re-dispatch of the same task,
// and the time counts the whole of it — and `complete` writes its end. Lines
// of their own, so `completionLine`'s shape and every reader of it stay as
// they were.
const TIME_LINE = /^Time: Task (\d+) (start|end) /;
const timeLine = (n, edge) => 'Time: Task ' + n + ' ' + edge + ' ' + new Date().toISOString();

// Only into a ledger that is already this plan's: a brief printed before
// `init` (a plan reviewer reading one) starts nothing, and neither does one
// for a task already complete.
function markStart(root, planOpt, n) {
    let text;
    try {
        text = fs.readFileSync(ledger.ledgerPath(root, planOpt), 'utf8');
    } catch (e) {
        return;
    }
    if (!ledger.owns(text, planOpt) || ledger.completed(text).includes(n)) return;
    const started = text.split(/\r?\n/).some((line) => {
        const m = TIME_LINE.exec(line.trim());
        return !!m && Number(m[1]) === n && m[2] === 'start';
    });
    if (!started) ledger.append(root, planOpt, timeLine(n, 'start'));
}
```

In `scripts/ledger.js`, line 941 (inside `workflowFile`), replace `    for (const t of sent) briefs[t.n] = writeBrief(root, planOpt, t.n);` with:

```js
    for (const t of sent) {
        briefs[t.n] = writeBrief(root, planOpt, t.n);
        markStart(root, planOpt, t.n);
    }
```

In `scripts/ledger.js`, in the `brief` verb (line 1163), replace `        return 'fankeel ledger — ' + writeBrief(root, opts.plan, n);` with:

```js
        const out = writeBrief(root, opts.plan, n);
        markStart(root, opts.plan, n);
        return 'fankeel ledger — ' + out;
```

In `scripts/ledger.js`, in the `complete` verb (line 1050), replace `        ledger.append(root, opts.plan, ledger.completionLine(n, note + suffix, opts.range));` with:

```js
        ledger.append(root, opts.plan, ledger.completionLine(n, note + suffix, opts.range));
        ledger.append(root, opts.plan, timeLine(n, 'end'));
```

4. Run it and watch it pass, then the ledger neighbours (run only, not changed):

```
node --test tests/pane-build-progress.test.js
node --test tests/ledger.test.js tests/ledger-brief-task.test.js tests/ledger-workflow.test.js tests/ledger-show-done.test.js tests/ledger-lint.test.js tests/detail-tasks.test.js tests/thread.test.js
```

A neighbour that goes red because it asserts a ledger's whole text after `brief`, `workflow` or `complete`: stop and report it with the failing assertion — its file is not this task's.

5. Commit: `git add tests/pane-build-progress.test.js`, then commit `scripts/ledger.js` and `tests/pane-build-progress.test.js` with `feat: ledger records when each build task starts and ends`.

## Task 2: Pane tasks 分頁的計畫步驟逐列畫 ledger 的耗時

**Covers:** R19
**Components:** none
**Flows:** none

**Files:**
- Modify: `hooks/pane-status.ts:290-835` — 新增 `TaskTime`、`ledgerTimes`、`taskMs`；`PlanInfo` 加 `times?`；`tasksBlock` 沒有 subagent 時用 ledger 的分鐘，ledger 有開始未完成的任務畫 ◉
- Modify: `hooks/pane.ts:1-374` — import `ledgerTimes`；`planOf` 讀 ledger 全文一次，回傳時掛上 `times`（有時間才掛）
- Read: `hooks/pane-svg.ts` — `stepsOf`／`build-progress`（:1055-1077）是總覽的 done/total，測試直接用 `paneParts` 驗它不變，不改
- Read: `hooks/pane-lang.ts` — `status.min` 是 `{n} 分`（:56）、`fold.tasks` 是 `計畫步驟`（:141），不加新詞
- Read: `tests/pane-multi-group.test.js` — 假 engine 的形狀（:35-47）
- Test: `tests/pane-build-progress.test.js`

**Interfaces:**
- Consumes: Task 1 的 ledger 行 `Time: Task <n> start <ISO>` 與 `Time: Task <n> end <ISO>`
- Produces: `ledgerTimes(text: string, claim: string): Record<number, TaskTime> | null`；`taskMs(plan: PlanInfo, n: number, now: number): number | null`；`TaskTime = { start: number | null; end: number | null }`；`PlanInfo.times?: Record<number, TaskTime>`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. At the end of `tests/pane-build-progress.test.js` (Task 1 created it; its `project`, `ledger`, `PLAN` helpers are above), append:

```js
// The Pane half: hooks/pane.ts planOf over the ledger ledger.js wrote, hooks/pane-status.ts statusRows on the tasks
// tab, hooks/pane-svg.ts paneParts for the overview's build row (unchanged by R19, guarded).
const { pathToFileURL } = require('node:url');
// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const HEAD = '# fankeel build ledger — plan: ' + PLAN;
const MIN = 60000;
const NOW = Date.parse('2026-11-29T10:30:00.000Z');
const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
// The engine's fs over the real disk, as planOf reads it.
const disk = () => ({
    fs: {
        exists: async (p) => fs.existsSync(p),
        read: async (p) => fs.readFileSync(p, 'utf8'),
        stat: async (p) => { const s = fs.statSync(p); return { kind: 'file', size: s.size, mtimeMs: s.mtimeMs, isLink: false }; },
        list: async () => [],
    },
    ui: { log: () => {} },
});
const entry = { task: 'build 進度', class: 'bounded', route: ['plan', 'build', 'verify'], stage: 'build', active: true };
const input = (plan, now, over) => Object.assign({ id: ID, entry, others: [], plan, agents: [], cols: 41, room: 200, now, tab: 'tasks', lang: 'zh', desktop: true }, over);
const lines = (rows) => rows.filter((r) => r.block === 'tasks' && r.segs.length).map((r) => r.segs.map((s) => s.text).join(''));

test('planOf reads the ledger ledger.js wrote: the tasks tab gives each task its minutes, the overview still counts 1 / 3, no subagent anywhere', async () => {
    const dir = project();
    ledger(dir, 'init');
    ledger(dir, 'brief', '1');
    ledger(dir, 'complete', '1', 'one landed');
    ledger(dir, 'brief', '2');
    const { planOf } = await hook('pane.ts');
    const { statusRows } = await hook('pane-status.ts');
    const { paneParts } = await hook('pane-svg.ts');
    const plan = await planOf(disk(), dir.replace(/\\/g, '/'), { claims: [PLAN] }, new Map(), { plan: '' });
    assert.deepEqual([plan.done, plan.tasks.map((t) => t.n)], [[1], [1, 2, 3]]);
    assert.deepEqual(Object.keys(plan.times).map(Number), [1, 2]);
    assert.ok(typeof plan.times[1].start === 'number' && typeof plan.times[1].end === 'number' && plan.times[2].end === null);
    const later = Date.now() + 5 * MIN;
    const got = lines(statusRows(input(plan, later)));
    assert.match(got[0], /計畫步驟 1\/3/);
    assert.match(got[1], /^● 1 task 1 · sonnet · \d+ 分$/);
    assert.match(got[2], /^◉ 2 task 2 · sonnet · \d+ 分$/);
    assert.equal(got[3], '○ 3 task 3 · sonnet');
    const ov = input(plan, later, { tab: 'overview', pending: null });
    const row = paneParts(ov, statusRows(ov), { client: true }).find((p) => p.id === 'build-progress');
    assert.ok(row, 'the overview draws the build row');
    assert.match(row.alt, /1 \/ 3 步$/);
});

test('with no ledger yet the plan is 0 / 3 on the overview and its rows carry no minutes', async () => {
    const dir = project();
    const { planOf } = await hook('pane.ts');
    const { statusRows } = await hook('pane-status.ts');
    const { paneParts } = await hook('pane-svg.ts');
    const plan = await planOf(disk(), dir.replace(/\\/g, '/'), { claims: [PLAN] }, new Map(), { plan: '' });
    assert.deepEqual([plan.done, plan.times], [[], undefined]);
    assert.deepEqual(lines(statusRows(input(plan, NOW))).slice(1), ['○ 1 task 1 · sonnet', '○ 2 task 2 · sonnet', '○ 3 task 3 · sonnet']);
    const ov = input(plan, NOW, { tab: 'overview', pending: null });
    const row = paneParts(ov, statusRows(ov), { client: true }).find((p) => p.id === 'build-progress');
    assert.match(row.alt, /0 \/ 3 步$/);
});

test('ledgerTimes keeps a task\'s first start and newest end and refuses another plan\'s ledger; taskMs runs to now while open', async () => {
    const { ledgerTimes, taskMs, statusRows } = await hook('pane-status.ts');
    const at = (hm) => '2026-11-29T' + hm + ':00.000Z';
    const text = [HEAD, 'Time: Task 1 start ' + at('10:00'), 'Time: Task 1 start ' + at('10:05'), 'Task 1: complete — one',
        'Time: Task 1 end ' + at('10:10'), 'Time: Task 1 end ' + at('10:12'), 'Time: Task 2 start ' + at('10:12'),
        'Time: Task 3 start not-a-time', ''].join('\n');
    const t = ledgerTimes(text, PLAN);
    assert.deepEqual(t, { 1: { start: Date.parse(at('10:00')), end: Date.parse(at('10:12')) }, 2: { start: Date.parse(at('10:12')), end: null } });
    assert.equal(ledgerTimes(text, 'docs/plans/other.md'), null);
    const tasks = [1, 2, 3].map((n) => ({ n, name: 'task ' + n, user: false, dispatch: 'implementer, sonnet' }));
    const plan = { name: '2026-11-29-demo', done: [1], tasks, times: t };
    assert.equal(taskMs(plan, 1, NOW), 12 * MIN);
    assert.equal(taskMs(plan, 2, NOW), 18 * MIN);
    assert.equal(taskMs(plan, 3, NOW), null);
    assert.deepEqual(lines(statusRows(input(plan, NOW))).slice(1), ['● 1 task 1 · sonnet · 12 分', '◉ 2 task 2 · sonnet · 18 分', '○ 3 task 3 · sonnet']);
});
```

2. Run it and watch it fail:

```
node --test tests/pane-build-progress.test.js
```

Expected: the first new test fails on `plan.times` (undefined), the third on `ledgerTimes is not a function`. The second may already pass — that is the 0/N behaviour already on main, kept as a guard.

3. Write the implementation. In `hooks/pane-status.ts`, replace the `PlanInfo` lines (293-294) with:

```ts
// A plan's build ledger: its basename, the task numbers recorded complete, the tasks it has, and — pane-38, where the
// ledger has any — each task's start and end (ledgerTimes).
export type PlanInfo = { name: string; done: number[]; tasks: PlanTask[]; times?: Record<number, TaskTime> }
// pane-38: a task's `Time: Task <n> start|end <ISO>` lines (scripts/ledger.js timeLine) as ms; null where none was written.
export type TaskTime = { start: number | null; end: number | null }
```

In `hooks/pane-status.ts`, directly after `ledgerDoneIds` (it ends on line 446), add:

```ts

// pane-38: scripts/ledger.js timeLine — each task's first start and newest end, or null when the ledger's first line
// names another plan. A time that does not parse is skipped.
export function ledgerTimes(text: string, claim: string): Record<number, TaskTime> | null {
  const lines = text.split(/\r?\n/)
  if (lines[0] !== LEDGER + claim) return null
  const out: Record<number, TaskTime> = {}
  for (const line of lines) {
    const m = /^Time: Task (\d+) (start|end) (\S+)$/.exec(line.trim())
    if (!m) continue
    const at = Date.parse(m[3] as string)
    if (!Number.isFinite(at)) continue
    const n = Number(m[1])
    const t = out[n] ?? (out[n] = { start: null, end: null })
    if (m[2] === 'start') {
      if (t.start === null) t.start = at
    } else t.end = at
  }
  return out
}

// pane-38: the ms task `n` took by its ledger times — start to end once complete, start to now while open; null with
// no start, or complete with no end.
export function taskMs(plan: PlanInfo, n: number, now: number): number | null {
  const t = plan.times?.[n]
  if (!t || t.start === null) return null
  const end = plan.done.includes(n) ? t.end : now
  return end === null ? null : Math.max(0, end - t.start)
}
```

In `hooks/pane-status.ts`, in `tasksBlock`, replace lines 796-802 (from `const done = new Set(plan.done)` through the closing `}` of `live`) with:

```ts
  const info: PlanInfo = plan
  const done = new Set(info.done)
  const open = info.tasks.filter((t) => !done.has(t.n))
  const count = info.tasks.length - open.length
  // pane-38: a task its ledger says went out (a start, no completion) runs while no subagent names it.
  const started = (t: PlanTask): boolean => !done.has(t.n) && typeof info.times?.[t.n]?.start === 'number'
  const live = (t: PlanTask): boolean => {
    const a = agentOf(agents, t.n)
    return a ? runs(a) : started(t)
  }
```

In `hooks/pane-status.ts`, in `tasksBlock`'s `one`, replace lines 812-815 (from `const model = dispatchModel(str(t.dispatch))` through the `if (agent && runs(agent)) return …` line) with:

```ts
    const model = dispatchModel(str(t.dispatch))
    // pane-38: with no subagent behind it, the row's minutes are the ledger's (taskMs) — start to end, or to now while open.
    const ms = taskMs(info, t.n, now)
    const by = agent
      ? ` · ${agent.model} · ${say(lang, 'status.min', { n: mins((agent.end ?? now) - agent.at) })}${spent}`
      : [model, ms === null ? '' : say(lang, 'status.min', { n: mins(ms) })].filter(Boolean).map((s) => ` · ${s}`).join('')
    if (done.has(t.n)) return row('tasks', { text: '●', color: DONE }, dim(name(by) + by))
    if (agent ? runs(agent) : started(t)) return row('tasks', { text: '◉', color: OUT }, { text: name(by), bold: true }, { text: by, color: OUT })
```

In `hooks/pane.ts`, line 5, replace the import with:

```ts
import { statusRows, ledgerDoneIds, ledgerTimes, planTasks, awaySince, picksFrom, since as stageSince } from './pane-status.ts'
```

In `hooks/pane.ts`, in `planOf`, replace line 353 (`const own = …`) with:

```ts
    const text = (await $.fs.exists(file)) ? String(await $.fs.read(file)) : null
    const own = text === null ? null : ledgerDoneIds(text, claim)
```

In `hooks/pane.ts`, in `planOf`, replace line 369 (`if (tasks.length > 0) return { name, done: own ?? [], tasks }`) with:

```ts
    if (tasks.length > 0) {
      // pane-38: each task's start and end from the same ledger, attached only where it holds any.
      const times = text === null ? null : ledgerTimes(text, claim)
      return times && Object.keys(times).length ? { name, done: own ?? [], tasks, times } : { name, done: own ?? [], tasks }
    }
```

4. Run it and watch it pass, then the Pane neighbours (run only, not changed):

```
node --test tests/pane-build-progress.test.js
node --test tests/pane-multi-group.test.js tests/pane-status.test.js tests/pane-v3-overview.test.js tests/pane-spend.test.js tests/pane.test.js tests/pane-picks.test.js tests/pane-picks-tab.test.js
```

A neighbour that goes red: stop and report it with the failing assertion — its file is not this task's.

5. Commit `hooks/pane-status.ts`, `hooks/pane.ts` and `tests/pane-build-progress.test.js` with `feat: Pane plan rows show each task's minutes from the ledger`.

## Task 3: pane-todo 豁免、render reviewer 照豁免判、work-card 頁；R18 兩頁重跑

**Covers:** R20, R18
**Components:** none
**Flows:** none

**Files:**
- Modify: `.fankeel/render.json` — `pane-todo`（:35）與 `pane-todo-412`（:36）各加一個 `exempt` 鍵；第 8 步（有條件）加 `work-card` 頁與 `http://127.0.0.1:28901` origin
- Modify: `tests/pane-todo-press.test.js` — `doc()` 多一個 `note` 參數，`pane-todo` 的主頁與空狀態頁印豁免說明；CSS 加 `.exempt`；新測試斷言兩頁的 `exempt` 與頁上說明
- Modify: `agents/fankeel-render-reviewer.md` — 新增 **Exempt** 一段（:197 之後）；:57 與 :180-181 兩句指向它；`last_verified` 改 2026-11-30
- Test: `tests/pm-gate-render-rows.test.js` — 檔尾加：reviewer 的 **Exempt** 規則、每個 `exempt` 形狀正確；第 8 步再加 `work-card` 以 `parseTargets` 解析、28901 沒有別列用。既有三個測試不改
- Read: `docs/90-agent/reports/2026-11-26-patrol-shots.md` — :22-25 三項 finding 的原文
- Read: `lib/shots.js` — `parseTargets`（:76-125）不拒未知的頁鍵，origins 不收 `origin`／`start` 以外的鍵（:65-66）
- Read: `tests/station-v2-render-json.test.js` — :100-131 要求 `ready` 的名字在 bundle 裡，第 8 步的前提
- Read: `docs/90-agent/plans/2026-11-29-handoff-sweep-i-card-ui.md` — Task 3（:874-1000）讀 `work-card` 頁與 28901 origin

**Interfaces:**
- Consumes: none
- Produces: render.json 頁鍵 `exempt: { why: string, findings: string[] }`——`findings` 每項是 render 探針 finding 的開頭原文，render reviewer 對該頁跳過、另列 `exempt (render.json, not blocking)`、matrix 格子後加 ` (exempt)`；render.json 頁 `work-card`（session `ca4d0000-0000-4000-8000-000000000001` 的工作頁，在 28901，ready `[data-block="card-status"][data-state="stopped"]`）與 origin `{ "origin": "http://127.0.0.1:28901", "start": "node tests/fixtures/station-card/station.js" }`，給 I 組 Task 3

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. In `tests/pane-todo-press.test.js`, after the `pane-33: render.json shoots pane-todo at 412…` test (it opens on line 285), add:

```js
// pane-33, the user's pick 記成豁免 (handoff-sweep design R20): the 328-wide terminal-pane SVG is a terminal screen of a
// fixed width, so reflow at 305, the 328x16 terminal-row button and the stress overflow are recorded as exempt on both
// pages, and the page itself says so above its frames.
const EXEMPT_FINDINGS = ['reflow page: scrolls sideways at width 305', 'tap-target button 328x16', 'overflow pane-todo x'];
test('pane-33: pane-todo and pane-todo-412 carry the terminal-pane exemption, and the page says so', async () => {
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    for (const name of ['pane-todo', 'pane-todo-412']) {
        const p = conf.pages.find((x) => x.name === name);
        assert.ok(p.exempt && typeof p.exempt.why === 'string', name + ' has an exempt with a why');
        assert.match(p.exempt.why, /328/);
        assert.match(p.exempt.why, /終端畫面/);
        for (const f of EXEMPT_FINDINGS) assert.ok(p.exempt.findings.includes(f), name + ' exempts ' + f);
    }
    assert.ok(conf.pages.find((x) => x.name === 'pane-todo-412').exempt.findings.includes('overflow page'), 'the 412 twin also exempts its stress page overflow');
    assert.equal(conf.pages.find((x) => x.name === 'pane-tasks-steps').exempt, undefined, 'the steps page is not exempt');
    const { html, empty, tasks } = await pageParts();
    for (const doc of [html, empty]) assert.match(doc, /<p class="exempt">[^<]*328 寬的終端畫面/);
    assert.ok(!tasks.includes('class="exempt"'), 'the steps page carries no note');
});
```

At the end of `tests/pm-gate-render-rows.test.js`, append:

```js
// handoff-sweep K (R20): a render.json page's `exempt` binds the render reviewer — the findings it lists are skipped
// for that page, listed apart, and the matrix marks the cells that carry one.
const AGENT = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-render-reviewer.md'), 'utf8').replace(/\s+/g, ' ');

test('the render reviewer skips a page\'s exempt findings, lists them apart and marks them in the matrix', () => {
    assert.match(AGENT, /\*\*Exempt\.\*\* A page in `render\.json` may carry `exempt: \{ "why": "<reason>", "findings": \["<finding>", …\] \}`/);
    assert.match(AGENT, /whose text begins with one of `findings` is exempt/);
    assert.match(AGENT, /a `layout` entry as `overflow <entry>`, `overlap <entry>` or `clipped <entry>`/);
    assert.match(AGENT, /An exempt finding is not a fix, does not decide the disposition and does not count against `quality`, whether the base shows it or not/);
    assert.match(AGENT, /under the heading `exempt \(render\.json, not blocking\)`, one line with its cell, the finding text and the page's `why`/);
    assert.match(AGENT, /in the matrix, the cell of the block it names keeps its verdict and gains ` \(exempt\)`/);
    assert.match(AGENT, /An `exempt` with no `why` or an empty `findings` exempts nothing/);
    assert.match(AGENT, /it never lets the disposition be `ship`, except a finding the page's `exempt` lists \(\*\*Exempt\*\* below\)/);
    assert.match(AGENT, /findings decide it only as \*\*Old and new\*\* and \*\*Exempt\*\* below say/);
});

test('every render.json exempt has a why and a non-empty list of finding texts, and nothing else', () => {
    const exempt = pages.filter((p) => p.exempt !== undefined);
    for (const name of ['pane-todo', 'pane-todo-412']) assert.ok(exempt.some((p) => p.name === name), name + ' carries an exempt');
    for (const p of exempt) {
        assert.deepEqual(Object.keys(p.exempt).sort(), ['findings', 'why'], p.name);
        assert.ok(typeof p.exempt.why === 'string' && p.exempt.why.trim(), p.name + ' says why');
        assert.ok(Array.isArray(p.exempt.findings) && p.exempt.findings.length, p.name + ' lists findings');
        assert.ok(p.exempt.findings.every((f) => typeof f === 'string' && f.trim()), p.name + ' lists finding texts');
    }
});
```

2. Run them and watch them fail:

```
node --test tests/pane-todo-press.test.js tests/pm-gate-render-rows.test.js
```

Expected: the pane-todo test fails on `pane-todo has an exempt with a why`; the reviewer test fails on its first `**Exempt.**` match; the shape test fails on `pane-todo carries an exempt`. Every other test in both files passes.

3. Write the render.json half. In `.fankeel/render.json`, on line 35 (`"name": "pane-todo"`) and on line 36 (`"name": "pane-todo-412"`), insert right after `"ready": "[data-block=\"pane-todo\"] svg",` the key below. Line 35 gets it exactly as written; line 36 gets it with `"overflow page"` appended as a fourth item of `findings`. Line 36 has no comma after its `ready` value (it ends `svg" },`), so there add `, ` after `svg"` and drop the trailing comma of the key below:

```json
"exempt": { "why": "328 寬的 terminal-pane SVG 是終端畫面、固定寬：Pane 在 Claude Code 裡畫成 328 寬的 SVG，open-todo 是 16px 高的終端列，不是網頁版面；reflow 305、tap-target 328x16、stress overflow 三項不算（docs/90-agent/reports/2026-11-26-patrol-shots.md:22-25，pane-33 使用者選豁免）", "findings": ["reflow page: scrolls sideways at width 305", "tap-target button 328x16", "overflow pane-todo x"] },
```

Each page stays on its one line; `node -e "JSON.parse(require('fs').readFileSync('.fankeel/render.json','utf8'))"` must exit 0.

4. Write the page half. In `tests/pane-todo-press.test.js`, replace the `CSS` constant's last line (line 185, `'[data-state="list"] .open,[data-state="open"] .list{display:none}';`) with:

```js
    '[data-state="list"] .open,[data-state="open"] .list{display:none}' +
    '.exempt{flex-basis:100%;max-width:328px;margin:0;color:#8a8a8a;line-height:1.5}';
// pane-33 (R20): the note both pane-todo pages print above their frames, saying what render.json's `exempt` records.
const EXEMPT_NOTE = '<p class="exempt">這幾格是 328 寬的終端畫面（terminal-pane SVG，固定寬）：305 寬側捲、終端列按鈕 328x16、stress 的 overflow 三項記在 .fankeel/render.json 的 exempt，不算 finding。</p>';
```

In `tests/pane-todo-press.test.js`, in `pageParts`, replace the `doc` definition (lines 215-216) with:

```js
    const doc = (title, frames, note = '') => '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>' + title + '</title><style>' + CSS + '</style></head>' +
        '<body>' + note + '<main data-block="pane-todo">' + frames + '</main>' + (frames.includes('pane-todo-press') ? SCRIPT : '') + '</body></html>';
```

In `tests/pane-todo-press.test.js`, in `pageParts`, the `html` call (lines 217-225) gets `EXEMPT_NOTE` as its third argument, so its last line (225) becomes:

```js
        frame('pane-todo-extreme', { survey: EXTREME }), EXEMPT_NOTE);
```

In `tests/pane-todo-press.test.js`, in `pageParts`, the `empty` line (226) becomes:

```js
    const empty = doc('Pane TODO 分頁 — 空', frame('pane-todo-empty', { survey: EMPTY }), EXEMPT_NOTE);
```

The `tasks` and `unread` calls keep two arguments.

5. Write the reviewer half. In `agents/fankeel-render-reviewer.md`:

Line 8, replace `last_verified: 2026-11-18` with `last_verified: 2026-11-30`.

Line 57, replace the sentence `Any non-empty `findings` in the `a11y`, `stress` or `states` object of a row is a fix naming the block or selector in it and the row's role; it never lets the disposition be `ship`.` with:

```
Any non-empty `findings` in the `a11y`, `stress` or `states` object of a row is a fix naming the block or selector in it and the row's role; it never lets the disposition be `ship`, except a finding the page's `exempt` lists (**Exempt** below).
```

Lines 180-181, replace `Layout and probe` / `findings decide it only as **Old and new** below says.` with:

```
Layout and probe
findings decide it only as **Old and new** and **Exempt** below say.
```

Directly after line 197 (`Missing, contradicted and added cells and the mockup rules are unchanged.`), add a blank line and:

```
**Exempt.** A page in `render.json` may carry `exempt: { "why": "<reason>", "findings": ["<finding>", …] }`.
Read it from the config before judging any cell of that page, its `<page>__<state>`
cells included. A finding of those cells whose text begins with one of `findings` is exempt —
an `a11y`, `stress` or `states` finding as printed, a `layout` entry as `overflow <entry>`,
`overlap <entry>` or `clipped <entry>`. An exempt finding is not a fix, does not decide the
disposition and does not count against `quality`, whether the base shows it or not. List each
apart under the heading `exempt (render.json, not blocking)`, one line with its cell, the
finding text and the page's `why`; in the matrix, the cell of the block it names keeps its
verdict and gains ` (exempt)`. A finding no entry begins, on that page or any other, is judged
as above. An `exempt` with no `why` or an empty `findings` exempts nothing: say so under `notes:`.
```

6. Run them and watch them pass, then the neighbours (run only, not changed):

```
node --test tests/pane-todo-press.test.js tests/pm-gate-render-rows.test.js
node --test tests/render-reviewer-layout.test.js tests/agents.test.js tests/render-quality.test.js tests/render-walk.test.js tests/shots.test.js tests/render-json-repo.test.js
```

All exit 0. The first rewrites `.fankeel/build/pane-todo/index.html` and `empty.html`, the pages the render reviewer shoots. A neighbour that goes red on the reviewer's wording: stop and report it with the failing assertion — its file is not this task's.

7. Commit `.fankeel/render.json`, `tests/pane-todo-press.test.js`, `agents/fankeel-render-reviewer.md` and `tests/pm-gate-render-rows.test.js` with `fix: record pane-todo's terminal-pane exemption and make render.json exempt binding`.

8. The `work-card` rows for group I — only once the station-v2 bundle ships `card-status` (group I Task 3 rebuilds it). Check first:

```
node -e "if (!require('fs').readFileSync('assets/station-v2/app.js', 'utf8').includes('card-status')) { console.error('bundle has no card-status yet: work-card waits for group I Task 3'); process.exit(1); }"
```

Exit 1: do not add the rows; record `work-card rows wait for group I's bundle` in the ledger and leave Task 3 open after step 9 (the order is in the notes file for the plan station). Exit 0: at the end of `tests/pm-gate-render-rows.test.js`, append:

```js
// handoff-sweep K for group I (R15): the task card on the work page, shot from its own fixture station on 28901 —
// a port no other row of render.json uses.
const CARD_ORIGIN = 'http://127.0.0.1:28901';
const CARD_SRC = ['station-ui/src/components/Work.tsx', 'station-ui/src/components/Work.css', 'lib/gatepage.js', 'lib/station.js',
    'scripts/station.js', 'tests/fixtures/station-card/**', 'assets/station-v2/**'];

test('work-card parses, shoots the task card from the station-card fixture on 28901, and no other row uses that port', () => {
    const { parseTargets, cells } = require('../lib/shots.js');
    const text = fs.readFileSync(path.join(__dirname, '..', '.fankeel', 'render.json'), 'utf8');
    const t = parseTargets(text);
    assert.equal(t.pages.get('work-card'), CARD_ORIGIN + '/#/work/ca4d0000-0000-4000-8000-000000000001');
    assert.deepEqual(t.src.get('work-card'), CARD_SRC);
    assert.equal(t.extra.get('work-card').ready, '[data-block="card-status"][data-state="stopped"]');
    assert.deepEqual(t.origins.filter((o) => o.origin === CARD_ORIGIN), [{ origin: CARD_ORIGIN, start: 'node tests/fixtures/station-card/station.js' }]);
    assert.ok(cells(t, path.join(__dirname, '..', '.fankeel')).some((c) => c.page === 'work-card' && c.url.startsWith(CARD_ORIGIN)), 'work-card is a cell');
    const conf = JSON.parse(text);
    const on = (s) => /127\.0\.0\.1:28901\b|--port 28901\b/.test(String(s));
    assert.deepEqual(conf.pages.filter((p) => on(p.url) || Object.values(p.states || {}).some(on)).map((p) => p.name), ['work-card']);
    assert.deepEqual(conf.origins.filter((o) => on(o.origin) || on(o.start)).map((o) => o.origin), [CARD_ORIGIN]);
});
```

Then in `.fankeel/render.json`, directly after the `work-trail` line (50), add:

```json
    { "name": "work-card", "url": "http://127.0.0.1:28901/#/work/ca4d0000-0000-4000-8000-000000000001", "src": ["station-ui/src/components/Work.tsx", "station-ui/src/components/Work.css", "lib/gatepage.js", "lib/station.js", "scripts/station.js", "tests/fixtures/station-card/**", "assets/station-v2/**"], "ready": "[data-block=\"card-status\"][data-state=\"stopped\"]" },
```

and in `.fankeel/render.json`, replace the last origin line (107) with:

```json
    { "origin": "http://127.0.0.1:28900", "start": "node tests/fixtures/mobile-station.js --port 28900 --push press" },
    { "origin": "http://127.0.0.1:28901", "start": "node tests/fixtures/station-card/station.js" }
```

— line 107 itself unchanged but for its trailing comma. Run:

```
node --test tests/pm-gate-render-rows.test.js tests/station-v2-render-json.test.js tests/render-json-repo.test.js tests/render-json-portable.test.js tests/shots-origins.test.js
```

All exit 0. Commit `.fankeel/render.json` and `tests/pm-gate-render-rows.test.js` with `test: render.json work-card page and its 28901 fixture origin`.

9. Render review, run by the build loop (an implementer cannot dispatch): one `fankeel:fankeel-render-reviewer` on pages `pane-todo` and `pane-todo-412`, `--layout --a11y` then `--stress`, its brief naming `8c5cc0390` as the base to shoot and the two pages' `exempt` as binding under its **Exempt** rule. Its return goes to `ledger.js complete 3 --range <base>..<head> --render <file>`; anything but `disposition: ship` keeps the task open and goes to the 收工清單 with the reviewer's lines. `work-card` is shot by group I Task 3, not here.

## Coverage

| R | promise | task |
|---|---|---|
| R18 | PM 頁：先「全文沒渲染表格」（抽出 renderer），再「舊首頁閘門頁到不了」；其餘「詳情頭行多分隔點」… | Task 3 — 只有 render.json 的 f-gate-wide-v3、f-gate-wide-v3-412 兩頁（已由 6f74352b4 落地，重跑 tests/pm-gate-render-rows.test.js 確認）；renderer 與其餘條目屬 J1、J2 |
| R19 | done/total 與 0/N 已在 main；scripts/ledger.js 記每個任務開始與結束時間，hooks/pane-status.ts 在 tasks 分頁每列畫出分鐘數；總覽畫面不改 | Task 1, Task 2（總覽只以測試釘住不變） |
| R20 | `.fankeel/render.json` 的 `pane-todo` 與 `pane-todo-412` 加豁免欄，寫明 328 寬的 terminal-pane SVG 是終端畫面；頁上註明；render reviewer 對兩頁回 ship | Task 3 |
