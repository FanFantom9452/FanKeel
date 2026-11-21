---
status: design-intent
task: task-20261121T050038
---

# TODO 全表盤點（第二輪）M scripts-fix Implementation Plan

**Goal:** 修掉兩條 Ready 的程式缺口：Pane 任務膠囊在多組 build 沒數字、plan 報告的計畫路徑不在第一行就讀不到。（render 判定｜算到別人 commit 已由隔壁 session 在 3c46cb566 修好並關檔，不再排。）
**Architecture:** 三處各自獨立：`hooks/pane-svg.ts` 的 `tabCounts` 在兩組以上時改讀 `input.total`；`lib/stages.js` 的 `planNamedIn` 第一行找不到時，再找形如 `<path>.md — <n> tasks` 的行。每個修正各有一個新測試檔。
**Tech Stack:** Node `>=22.13`（`package.json:8`），`node:test`；`hooks/*.ts` 由 Node 的 type stripping 直接載入（`tests/pane-svg.test.js:7`）；git 的 `%(trailers:key=…,valueonly,separator=%x2C)` 格式（`scripts/wait.js:145` 已在用）。
**Spec:** [survey.md](../records/task-20261121T050038/survey.md)
**Planned at:** b744ce450

## Global Constraints

- Node `>=22.13`（`package.json:8`）；不加新依賴，`hooks/` 下不加新檔（`CONTRIBUTING.md:41`）。
- `lib/`、`scripts/` 是 `'use strict'` 的 CommonJS，四格縮排、單引號；`hooks/*.ts` 兩格縮排、無分號、單引號（照 `hooks/pane-svg.ts` 現況）。
- `lib/` 不 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）；每個 export 都要有 importer（`CONTRIBUTING.md:24`），所以這組不新增 export：`planNamedIn` 經由已 export 的 `handoverDeletes` 測。
- 新測試放 `tests/<name>.test.js`，暫存目錄一律用 `tests/tmp.js`；新檔要先 `git add` 才進得了 `tests/source.test.js` 的視野（`CONTRIBUTING.md:24`）。
- implementer 只跑自己的測試檔：`node --test tests/<file>.test.js`，不跑整套。
- 不改、不 commit `scripts/tune.js`、`tests/tune-queue-page.test.js`、`.fankeel/build/task-20261121T003957/`（index：隔壁 session fa35a5b7 鎖住）。
- commit 訊息用 `fix:` 前綴；版本號不在 task 裡加，land 時統一跑 version.js。
- 每個 task 收尾在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha> --record "<…>"`；CJK 直接寫進參數。

## Risks

- pane-32 的完成條件寫「`tests/pane-svg.test.js` 新增」，但這組 owns 的是 `tests/pane-svg-groups.test.js` — Task 1 — 測試寫進新檔；`tests/pane-svg.test.js:844` 既有的 tabCounts 測試照跑、確認仍綠，關檔的 `--record` 寫明測試在哪個檔。
- `tabCounts` 的 `input.total` 是 `GroupTotal`（`hooks/pane.ts:353`），`total` 可能為 0 — Task 1 — `total.total` 為 0 時不給數字，與「0 不顯示」的現行規則一致。
- `planNamedIn` 從後面的行找路徑，可能誤抓報告裡別的 `.md`（`**Spec:** …`、`reads:` 底下的路徑）— Task 2 — 後行只認 `<path>.md — <n> tasks` 這個報告首行形狀（`skills/fankeel-plan/SKILL.md` `## Output`），測試放一個在前面的 spec 路徑確認不被選中。
- adopt 之後 session id 換了，舊 commit 帶的是舊 `Fankeel-Session` — Task 3 — 同時認 `Fankeel-Task: task-<stamp>`（`scripts/commit.js:344-348` 的 `taskTrailers` 同一算法），測試用只帶 `Fankeel-Task` 的 commit 鎖住。

## Task 1: tabCounts 在兩組以上時讀總計

**Files:**
- Modify: `hooks/pane-svg.ts` — `:861-873` 的 `tabCounts` 與其上方註解
- Read: `hooks/pane-status.ts` — `:140-149` 的 `StatusInput`（`plan`、`groups`、`total`）
- Read: `hooks/pane.ts` — `:351-353` 的 `PlanGroup`、`GroupTotal` 形狀
- Read: `tests/pane-svg.test.js` — `:7` 的 `load`、`:177-181` 的 `planOf`、`:844-852` 既有 tabCounts 測試（只跑，不改）
- Test: `tests/pane-svg-groups.test.js`

**Interfaces:**
- Consumes: `StatusInput.groups?: PlanGroup[] | null`、`StatusInput.total?: GroupTotal | null`（`hooks/pane-status.ts:147-148`，既有）
- Produces: `tabCounts(input: StatusInput): Partial<Record<Tab, string>>` — 形狀不變；`input.groups` 有兩組以上時 `tasks` 為 `` `${total.done}/${total.total}` ``

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. Write the failing test. Create `tests/pane-svg-groups.test.js`:

In `tests/pane-svg-groups.test.js`, the whole file:

```js
'use strict';
// pane-32: a build of two or more groups claims no plan, so the 任務 pill read
// input.plan and showed nothing while the tab drew a row a group and a total.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-svg.ts')).href);
const base = { id: 'x', entry: {}, others: [], cols: 41, room: 32, now: 0 };
const group = (name, done, total) => ({ name, label: name, done, total, at: null, end: null, tokens: null, usd: null });
const totalOf = (done, total) => ({ done, total, ms: null, tokens: null, usd: null });
const planOf = (total, done) => ({
    name: 'demo',
    done: Array.from({ length: done }, (_, i) => i + 1),
    tasks: Array.from({ length: total }, (_, i) => ({ n: i + 1, name: 'task ' + (i + 1), user: false })),
});
const GROUPS = [group('a', 2, 3), group('b', 0, 2)];

test('tabCounts: two groups and no plan count the total, done of all', async () => {
    const { tabCounts } = await load();
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: null, groups: GROUPS, total: totalOf(2, 5) })), { tasks: '2/5' });
});

test('tabCounts: two groups take the total over a plan the task still claims', async () => {
    const { tabCounts } = await load();
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: planOf(3, 1), groups: GROUPS, total: totalOf(2, 5) })), { tasks: '2/5' });
});

test('tabCounts: one group, or groups with no total or a total of 0, keep to the plan', async () => {
    const { tabCounts } = await load();
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: planOf(4, 2), groups: [group('a', 1, 3)], total: totalOf(1, 3) })), { tasks: '2/4' });
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: null, groups: GROUPS, total: null })), {});
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: null, groups: GROUPS, total: totalOf(0, 0) })), {});
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: planOf(4, 2), groups: null, total: null })), { tasks: '2/4' });
});
```

2. Run it and watch the first two tests fail:

```
node --test tests/pane-svg-groups.test.js
```

3. Write the minimal implementation. In `hooks/pane-svg.ts`, replace `:861-873` (from `// What a pill says after its name:` to the closing `}` of `tabCounts`) with:

```ts
// What a pill says after its name: the agents running (a stalled one is not, AgentNode.stalled), the shells running,
// the plan's steps done of all; nothing where the count is 0 or there is no plan. pane-32: a build of two or more
// groups (input.groups) claims no plan, so the tasks pill reads input.total there, as the tab's total row does.
export function tabCounts(input: StatusInput): Partial<Record<Tab, string>> {
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
  const run = all(input.agents ?? []).filter((a) => !a.group && a.end === null && !a.stalled).length
  const shells = (input.shells ?? []).filter((s) => s.end === null).length
  const plan = input.plan
  const many = (input.groups ?? []).length >= 2
  const total = input.total ?? null
  const out: Partial<Record<Tab, string>> = {}
  if (run) out.agents = String(run)
  if (shells) out.shell = String(shells)
  if (many) {
    if (total && total.total) out.tasks = `${total.done}/${total.total}`
  } else if (plan && plan.tasks.length) out.tasks = `${plan.done.filter((n) => plan.tasks.some((t) => t.n === n)).length}/${plan.tasks.length}`
  return out
}
```

4. Run the new file and the existing one, and watch both pass:

```
node --test tests/pane-svg-groups.test.js tests/pane-svg.test.js
```

5. Commit and close pane-32:

```
cd F:/ymlab/fankeel
git add hooks/pane-svg.ts tests/pane-svg-groups.test.js
git commit -m "fix: Pane tasks pill counts the groups' total on a multi-group build (pane-32)"
node F:/ymlab/fankeel-dist/scripts/todo.js done pane-32 --sha $(git rev-parse --short HEAD) --record "tabCounts 在 input.groups 兩組以上時讀 input.total；測試在 tests/pane-svg-groups.test.js（修前紅、修後綠），tests/pane-svg.test.js 既有 tabCounts 測試仍綠"
```

## Task 2: planNamedIn 也讀後面的 `<path>.md — <n> tasks` 行

**Files:**
- Modify: `lib/stages.js` — `:726-740` 的註解、`PLAN_NAMED` 旁加 `PLAN_LINE`、`planNamedIn`
- Read: `lib/handoff.js` — `handoffPath`、`baseFor`（報告在 `.fankeel/build/task-<stamp>/plan.md`）
- Read: `tests/gate-handover.test.js` — `:16-25` 的 `seed`、`:113-145` 的 `entry`、`taskOf`、`INDEX_FILES` 寫法（照抄，不改）
- Test: `tests/plan-named-in.test.js`

**Interfaces:**
- Consumes: `handoverDeletes(root: string, data: object) → string[]`（`lib/stages.js` 既有 export）
- Produces: none — `planNamedIn(report: string) → string | null` 仍是模組內函式，不 export

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. Write the failing test. Create `tests/plan-named-in.test.js`:

In `tests/plan-named-in.test.js`, the whole file:

```js
'use strict';
// plan-5: the plan report's first line was a heading (`# Plan — TODO 全表盤點`),
// so planNamedIn found no plan and handoverDeletes returned [] — the deletions
// the user approved at the handover were then stopped in build.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { handoverDeletes } = require('../lib/stages.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000005';
const TASK_DIR = ['.fankeel', 'build', 'task-20260919T093012'];
const ROUTE = ['plan', 'build', 'verify', 'land'];

function seed() {
    const root = tmp('fankeel-plan-named-in-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 't', stage: 'plan', route: ROUTE, active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    return root;
}
const entry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), 'utf8'));
const taskOf = (n, lines) => ['## Task ' + n + ': t' + n, '', '**Files:**', ...lines, '', '**Dispatch:** implementer, sonnet — x.', ''].join('\n');
const FILES = {
    'docs/plans/spec.md': '# Spec\n',
    'docs/plans/x.md': '# P\n\n' + taskOf(1, ['- Modify: `src/a.js` — a', '- Delete: `src/old.js` — gone']),
    'docs/plans/x-index.md': ['# I', '',
        '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
        '|---|---|---|---|---|---|---|',
        '| A a | [x-a.md](x-a.md) | §1 | `src/a.js` | 10 | none | none |',
        '| B b | [x-b.md](x-b.md) | §2 | `src/b.js` | 10 | none | A |', ''].join('\n'),
    'docs/plans/x-a.md': '# A\n\n' + taskOf(1, ['- Modify: `src/a.js` — a', '- Delete: `src/old.js` — gone']),
    'docs/plans/x-b.md': '# B\n\n' + taskOf(1, ['- Modify: `src/b.js` — b', '- Delete: `lib/gone.js` — gone']),
};
function tree(report) {
    const root = seed();
    for (const [rel, text] of Object.entries(FILES)) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), text);
    }
    const file = path.join(root, ...TASK_DIR, 'plan.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, report);
    return root;
}

test('a heading on the first line and the plan line after it: the plan\'s Delete: paths are read', () => {
    const root = tree('# Plan — TODO 全表盤點\n\n`docs/plans/x.md` — 1 tasks\n\n1. t1 — src/a.js\n');
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js']);
});

test('an index named on a later line brings in every group plan it links', () => {
    const root = tree('# Plan — TODO 全表盤點\n\ndocs/plans/x-index.md — 2 tasks\n');
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js', 'lib/gone.js']);
});

test('a .md on an earlier line that is not `<path> — <n> tasks` is passed over', () => {
    const root = tree('# Plan — TODO 全表盤點\n\n**Spec:** docs/plans/spec.md\n\ndocs/plans/x.md — 1 task\n');
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js']);
});

test('a report naming no plan line anywhere is []', () => {
    const root = tree('# Plan — TODO 全表盤點\n\n**Spec:** docs/plans/spec.md\n');
    assert.deepEqual(handoverDeletes(root, entry(root)), []);
});
```

2. Run it and watch the first three tests fail:

```
node --test tests/plan-named-in.test.js
```

3. Write the minimal implementation. In `lib/stages.js`, replace `:726-740` (from `// docs/99-archive/2026-11-16-away-stuck-design.md §2: the plan's` to the closing `}` of `planNamedIn`) with:

```js
// docs/99-archive/2026-11-16-away-stuck-design.md §2: the plan's
// `Delete:` paths the handover gate's option one has to list — the same
// list hooks/resume.js stores as preanswer.deletes. The report at the
// handover stage's handoff path (plan.md; design.md when there is none)
// names the plan on its first line, `<plan path> — <n> tasks`; a plan that
// is an index (lib/planindex.js isIndex) brings in every group plan its
// table links, relative to the index's own directory. Paths resolve against
// the session's checkout (lib/handoff.js baseFor). A file that cannot be
// read adds nothing, so the answer is [] rather than a throw.
// plan-5: a report whose first line is a heading (`# Plan — <task>`) names
// the plan further down; past the first line only a line of that report
// shape, `<path>.md — <n> tasks`, counts, so a `**Spec:**` path is not taken.
const PLAN_NAMED = /([^\s`'"()<>[\]]+\.md)\b/;
const PLAN_LINE = /([^\s`'"()<>[\]]+\.md)`?\s+—\s+\d+\s+tasks?\b/;
function planNamedIn(report) {
    const lines = String(report || '').split(/\r?\n/);
    const first = lines.find((l) => l.trim()) || '';
    const m = PLAN_NAMED.exec(first.replace(/^#+\s*/, ''));
    if (m) return m[1];
    for (const line of lines) {
        const n = PLAN_LINE.exec(line);
        if (n) return n[1];
    }
    return null;
}
```

4. Run the new file and the existing handover tests, and watch both pass:

```
node --test tests/plan-named-in.test.js tests/gate-handover.test.js
```

5. Commit and close plan-5:

```
cd F:/ymlab/fankeel
git add lib/stages.js tests/plan-named-in.test.js
git commit -m "fix: handoverDeletes finds the plan on a later '<path> — <n> tasks' line (plan-5)"
node F:/ymlab/fankeel-dist/scripts/todo.js done plan-5 --sha $(git rev-parse --short HEAD) --record "planNamedIn 首行找不到時，改找 <path>.md — <n> tasks 那一行；tests/plan-named-in.test.js 鎖住首行為標題時 handoverDeletes 仍回出核准的 Delete 清單"
```

## Coverage

| promise | task |
|---|---|
| pane-32 Pane 任務膠囊｜多組沒數字 — hooks/pane-svg.ts:863 的 tabCounts 仍只讀 input.plan — do now | Task 1 |
| plan-5 plan 報告｜路徑在後行讀不到 — lib/stages.js:736 的 planNamedIn 仍只看第一行 — do now | Task 2 |
| task-5 render 判定｜算到別人 commit — scripts/task.js:953 仍用 git log --since 掃整個 HEAD；這檔不在隔壁的鎖定清單裡 — do now | struck — 隔壁 session 在 3c46cb566 修好，166874995 關檔 |
