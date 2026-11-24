---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）B2 plan-lint Implementation Plan

**Goal:** plan lint 報出「有 `## Situation` 卻沒有 flow 表」與「`budget:` 沒有 task 認領」，`renderFileRefusal` 對 plan 認領的每個 flow 要求 `walk F<n>: ok`，`ledger.js complete --render`／`fix --render` 把 plan 認領的 flow 交給它。
**Architecture:** `lib/plantasks.js` 多讀 design 的 `## Situation` 一節（`situationOf`）與 task 的 `**Budget:**` 行，在 `lint()` 既有的 flow 檢查旁邊加兩條；另出 `flowsClaimed(plan, n)` 給呼叫端算「這次該走哪些 flow」。`lib/shots.js` 的 `renderFileRefusal(file, claimed)` 多收一個 flow 清單，讀回報裡的 `walk F<n>: ok`（`walkedFlows`），缺一條就退件；不給清單時行為不變。`scripts/ledger.js` 的 `renderNote` 從 plan 檔算出 `flowsClaimed` 傳進去；沒有 plan 檔（bounded／spike 路線）時不認領任何 flow，所以 `scripts/task.js` 與既有測試的單參數呼叫照舊通過。
**Tech Stack:** Node `>=22.13`（package.json `engines`），CommonJS、`'use strict'`，`node:test` + `node:assert/strict`，沒有任何 dependency。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

本組做 spec §2 的兩條：`lib/plantasks.js` 的 lint、`lib/shots.js` 的 `renderFileRefusal`，以及把後者接上 `scripts/ledger.js`。§2 的 users.md、direction.md、`entryProblem` 是 B1 組（[2026-11-24-todo-patrol-5-b1-users-scale.md](2026-11-24-todo-patrol-5-b1-users-scale.md)）。依據：docs/90-agent/judgements/2026-11-24-workflow-users-first.md「任務一」表的第三、四列，docs/90-agent/todo/design-19.md。

## Global Constraints

- 測試指令是 package.json 的 `"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js \"tests/*.test.js\""`；implementer 只跑自己的測試檔，`node --test tests/<file>`，不跑整套。
- 不加 dependency：package.json 沒有 `dependencies` 欄，只用 `node:` 內建模組。
- `lib/*.js` 縮排 4 空白、`'use strict';` 開頭、`module.exports = { ... }` 一行在檔尾；新名字加進那一行，不另開 export。
- 新測試檔要 spawn `scripts/ledger.js` 時，照 tests/plan-flows.test.js:14-15 先設 `process.env.CLAUDE_CONFIG_DIR = tmp(...)` 並 `delete process.env.CLAUDE_PROJECT_DIR`；暫存目錄一律用 `require('./tmp.js')`。
- 不動任何 `skills/*/SKILL.md` 與 `lib/stages.js`（design-19「不動 SKILL.md 與 lib/stages.js」；三份 SKILL.md 離 `tests/skill-size.test.js` 上限只剩 55、91、98 bytes）。新規則寫在 lint 與退件訊息裡，訊息本身寫出規則（design-19「拒絕訊息要寫出規則本身」）。
- design 的 `budget:` 行形狀照 index `## 共用介面`：`## Situation` 底下一行裸文字 `budget: <首屏預算的一句話>`，不加粗、不加列表符號、不縮排、不放別的標題下；plan 的 task 用 `**Budget:** `<test file>`` 認領，那個檔必須是該 task 的 `Test:` 檔。別的寫法一律不算 budget。
- `renderFileRefusal(file)` 的單參數呼叫（scripts/task.js:1147、tests/shots.test.js:91-93、tests/render-quality.test.js:25-28、tests/render-walk.test.js:75-78）結果不能變；`ledger.js complete --render` 在沒有 plan 檔、或 plan 沒有 `**Flows:**` 時結果也不能變（tests/render-walk.test.js:81-94 用的 `p.md` 不存在）。
- `lint()` 新的兩條不能讓本輪的 plan 多出 finding：本輪 spec（2026-11-24-todo-patrol-5-design.md）沒有 `## Situation` 一節，也沒有 `budget:` 行，兩條都只在 design 有 `## Situation` 時才看。
- `docs/90-agent/todo/*.md` 只透過 `scripts/todo.js` 改（index 第 15 行），在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel/scripts/todo.js ...`。
- commit 訊息照 repo 慣例：`<type>: <what>`，例如 `feat: plan lint asks for the flow table and a claimed budget`。

## Risks

- 新的 lint 讓本輪其他組的 plan 多出 finding——Task 1——Task 1 最後一步對本組 plan 跑 `ledger.js lint`，輸出裡除了 `promise with no task:` 開頭的行，不能有 `## Situation` 或 `budget` 的行。
- `fix --render` 不帶 `--task` 時認領 plan 裡每個 task 的 flow，一個只修一頁的 fix 可能被要求走完別頁的 flow——Task 3——這是 design-19「沒走的 flow 是沒人走的 flow」的取向；要只對一個 task，帶 `--task <n>`，退件訊息不變，Task 3 的測試各有一案。
- Task 3 改的是 Task 2 建立的 `tests/render-walk-claimed.test.js`——Task 3——兩個 task 照順序做（Task 3 Consumes Task 2），Task 3 的編輯只在檔頭 require 區加行、檔尾加案例，不改 Task 2 的案例。

## Task 1: plan lint 的 flow 表與 budget 兩條

**Files:**
- Modify: `lib/plantasks.js` — `BUDGET`、`SITUATION`、`BUDGET_LINE` 三個 regex；`parsePlan` 讀 `**Budget:**`；新常數 `ANY_HEADING` 與函式 `situationOf`、`flowsClaimed`；`lint()` 的 flow 檢查一段改寫並加兩條；export 兩個新名字
- Read: `tests/plan-flows.test.js` — fixture 的 plan／design 寫法照抄
- Read: `scripts/ledger.js` — `lint` verb（:1011-1046）怎麼呼叫 `plantasks.lint`，CLI 測試照它的輸出斷言
- Test: `tests/plantasks-flow-budget.test.js`

**Interfaces:**
- Consumes: nothing from an earlier task.
- Produces: `situationOf(designText) → { has: boolean, budget: string | null }`（`budget` 只認 `## Situation` 底下不在 fence 內、行首就是 `budget:` 的裸行）；`flowsClaimed(planTextOrTasks, n?) → string[]`（task n 的 `**Flows:**`，n 是 `undefined` 或 `null` 時是全部 task 的，先出現的在前、去重）；`parsePlan` 每個 task 多一個 `budget: string[]`（`**Budget:**` 行裡反引號包住的路徑，去掉 `:12` 行號）。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 建 `tests/plantasks-flow-budget.test.js`：

In `tests/plantasks-flow-budget.test.js`, the whole file:

````js
'use strict';

// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §2 (design-19,
// 任務一): a design with `## Situation` and no flow table, and a `budget:`
// line no task claims with `**Budget:**`, each lint as one line. The budget
// line's shape is the round index's 共用介面 row: one bare `budget: …` line
// under `## Situation`, not bold, not listed, under no other heading.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const plantasks = require('../lib/plantasks.js');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-budget-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');

const FLOW_TABLE = [
  '| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |',
  '|---|---|---|---|---|---|---|---|',
  '| F1 | owner | open the list | 1 | list | list (new) | rows | the first row shows |',
];

const design = ({ situation = true, flows = true, budget = null } = {}) => [
  '# A design', '',
  ...(situation ? [
    '## Situation', '',
    'who: owner, from the chat link',
    'volume: 600 rows now, 3000 in a year, first screen 2.1 MB',
    ...(budget ? ['budget: ' + budget] : []),
    'confirmed: yes', '',
  ] : []),
  '## Use', '',
  'When a gate waits, the owner wants to open it, so that the run goes on.', '',
  ...(flows ? [...FLOW_TABLE, ''] : []),
].join('\n');

const task = (n, { flows = 'F1', budget = null, tests = [] } = {}) => [
  '## Task ' + n + ': screen ' + n, '',
  '**Files:**', '- Modify: `lib/s' + n + '.js`', ...tests.map((p) => '- Test: `' + p + '`'), '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  ...(flows ? ['**Flows:** ' + flows, ''] : []),
  ...(budget ? ['**Budget:** `' + budget + '`', ''] : []),
  '**Dispatch:** implementer, sonnet — transcription.', '',
].join('\n');

const plan = (...tasks) => ['# A plan', '', '**Spec:** design.md', '', '**Planned at:** 0123abc', '', '## Risks', '', '- none found', '', ...tasks].join('\n');

// The lines this file is about; the rest of lint is other tests' business —
// a promise line quoting a design bullet that says "budget" is not one of ours.
const ours = (out) => out.filter((l) => !l.startsWith('promise with no task:') && /## Situation|budget|Budget/.test(l));

test('a design with ## Situation and no flow table lints one line naming the table', () => {
  const out = ours(plantasks.lint(plan(task(1, { flows: null })), design({ flows: false })));
  assert.equal(out.length, 1, out.join('\n'));
  assert.match(out[0], /^design has `## Situation` but no flow table/);
  assert.match(out[0], /\*\*Flows:\*\*/);
});

test('with the flow table, or with no ## Situation at all, nothing is asked', () => {
  assert.deepEqual(ours(plantasks.lint(plan(task(1)), design())), []);
  // This round's own spec: numbered sections, no ## Situation, no flow table.
  const numbered = '# A design\n\n## 2. 工作流從使用者出發\n\n- `lib/plantasks.js` 的 lint 會標出缺少流程表的 plan，以及 budget 沒有對應任務的 plan。\n';
  assert.deepEqual(ours(plantasks.lint(plan(task(1, { flows: null })), numbered)), []);
  assert.deepEqual(ours(plantasks.lint(plan(task(1, { flows: null })), design({ situation: false, flows: false }))), []);
});

test('a ## Situation inside a fence, or a ### Situation, is not the section', () => {
  const text = '# A design\n\n```markdown\n## Situation\nbudget: 1 s\n```\n\n### Situation\n\nbudget: 2 s\n';
  assert.deepEqual(plantasks.situationOf(text), { has: false, budget: null });
  assert.deepEqual(ours(plantasks.lint(plan(task(1, { flows: null })), text)), []);
});

test('a budget: line no task claims lints one line quoting it', () => {
  const out = ours(plantasks.lint(plan(task(1)), design({ budget: '首屏 800 ms，payload 500 KB 以內' })));
  assert.equal(out.length, 1, out.join('\n'));
  assert.match(out[0], /^design budget `首屏 800 ms，payload 500 KB 以內`: no task claims it/);
  assert.match(out[0], /\*\*Budget:\*\*/);
});

test('a task whose **Budget:** names one of its own Test: files claims it', () => {
  const t = task(1, { budget: 'tests/home-budget.test.js', tests: ['tests/home-budget.test.js'] });
  assert.deepEqual(ours(plantasks.lint(plan(t), design({ budget: '800 ms' }))), []);
});

test('a **Budget:** naming a file the task does not test claims nothing, and says so', () => {
  const out = ours(plantasks.lint(plan(task(1, { budget: 'tests/home-budget.test.js' })), design({ budget: '800 ms' })));
  assert.equal(out.length, 2, out.join('\n'));
  assert.match(out[0], /^design budget `800 ms`: no task claims it/);
  assert.equal(out[1], 'Task 1: `**Budget:**` names `tests/home-budget.test.js`, which is not one of its `Test:` files');
});

test('a budget: line outside ## Situation, under a heading inside it, or fenced inside it, is not the design budget', () => {
  const text = ['# A design', '', '## Situation', '', '```text', 'budget: 1 s', '```', 'confirmed: yes', '',
    '### Notes', '', 'budget: 3 s', '',
    '## 2. Loading', '', 'budget: 2 s', '', '## Use', '', ...FLOW_TABLE, ''].join('\n');
  assert.deepEqual(plantasks.situationOf(text), { has: true, budget: null });
  assert.deepEqual(ours(plantasks.lint(plan(task(1)), text)), []);
});

test('only the bare budget: line is the budget — listed, bold, indented or capitalised is not', () => {
  for (const line of ['- budget: 1 s', '* budget: 1 s', '**budget:** 1 s', '**budget: 1 s**', '  budget: 1 s', 'Budget: 1 s']) {
    const text = ['# A design', '', '## Situation', '', line, 'confirmed: yes', '', '## Use', '', ...FLOW_TABLE, ''].join('\n');
    assert.deepEqual(plantasks.situationOf(text), { has: true, budget: null }, line);
  }
  const bare = ['# A design', '', '## Situation', '', 'budget: 首屏 800 ms  ', 'confirmed: yes', ''].join('\n');
  assert.deepEqual(plantasks.situationOf(bare), { has: true, budget: '首屏 800 ms' });
});

test('parsePlan reads the Budget line; flowsClaimed gives one task its flows, or every task', () => {
  const text = plan(task(1, { flows: 'F1, F3' }), task(2, { flows: 'f2 F1', budget: 'tests/b.test.js', tests: ['tests/b.test.js'] }));
  const [one, two] = plantasks.parsePlan(text).tasks;
  assert.deepEqual(one.budget, []);
  assert.deepEqual(two.budget, ['tests/b.test.js']);
  assert.deepEqual(plantasks.flowsClaimed(text, 2), ['F2', 'F1']);
  assert.deepEqual(plantasks.flowsClaimed(text, '1'), ['F1', 'F3']);
  assert.deepEqual(plantasks.flowsClaimed(text), ['F1', 'F3', 'F2']);
  assert.deepEqual(plantasks.flowsClaimed(text, null), ['F1', 'F3', 'F2']);
  assert.deepEqual(plantasks.flowsClaimed(text, 9), []);
});

test('ledger.js lint prints the unclaimed budget and exits non-zero', () => {
  const dir = tmp('fankeel-budget-');
  fs.writeFileSync(path.join(dir, 'design.md'), design({ budget: '800 ms first screen' }));
  const file = path.join(dir, 'plan.md');
  fs.writeFileSync(file, plan(task(1)));
  let out = '';
  let code = 0;
  try {
    out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', file, 'lint'], { encoding: 'utf8' });
  } catch (e) {
    out = String(e.stdout || '');
    code = e.status;
  }
  assert.equal(code, 1);
  assert.match(out, /design budget `800 ms first screen`: no task claims it/);
  assert.doesNotMatch(out, /no flow table/);
});
````

2. Run it and watch it fail:

```sh
node --test tests/plantasks-flow-budget.test.js
```

預期：第 1、4、6、10 案沒有那一行而失敗；第 3、7、8、9 案因 `situationOf`、`flowsClaimed` 不是函式而 TypeError。第 2、5 案可能已經過（它們斷言「沒有」）。

3. Write the minimal implementation, in `lib/plantasks.js`, five edits.

(a) In `lib/plantasks.js`, right below `const FLOW_HEAD = ...;` (:35), add:

```js
// A task holding the design's load budget test claims it with
// `**Budget:** `tests/x.test.js``, a file among its own `Test:` entries.
const BUDGET = /^\*\*Budget:\*\*\s*(.*)$/;
// design.md's `## Situation` section, and the one bare `budget:` line in it
// (the round index's 共用介面: not bold, not listed, not indented, under no
// other heading): the first-screen budget a screen task is held to.
const SITUATION = /^##\s+Situation\s*$/i;
const BUDGET_LINE = /^budget:\s*(\S.*)$/;
```

(b) In `lib/plantasks.js`, in `parsePlan` the `task = { ... }` literal (:113) gains `budget: []` after `flows: []`, so the line reads:

```js
            task = { n: Number(t[1]), name: t[2].trim(), line: n, modify: [], test: [], read: [], delete: [], consumes: [], produces: [], consumesText: [], producesText: [], interfaces: false, dispatch: null, dispatchNote: '', model: '', effort: '', flows: [], budget: [], lines: [] };
```

(c) In `lib/plantasks.js`, in `parsePlan`, right after the `**Flows:**` block (the `if (fl) { ... continue; }` ending at :170) and before `const b = BLOCK.exec(line);`, add:

```js
        const bl = BUDGET.exec(line);
        if (bl) {
            for (const p of ticked(bl[1], true)) {
                const bare = barePath(p);
                if (!task.budget.includes(bare)) task.budget.push(bare);
            }
            block = null;
            continue;
        }
```

(d) In `lib/plantasks.js`, right after the `flowRows` function (ends :705), add:

```js
// design.md's `## Situation`: whether the section is there, and its first
// bare `budget:` line. A `### Situation` or a fenced `## Situation` is not
// the section; a `budget:` under any other heading — a `### Notes` inside
// `## Situation` included, since the line sits directly under it — fenced,
// indented, listed or bold is not the budget. Any heading level ends the
// zone, which is why this does not use `HEADING` (`##` only).
const ANY_HEADING = /^#{1,6}\s/;

function situationOf(designText) {
    let has = false;
    let inside = false;
    let budget = null;
    let fenceLen = 0;
    for (const raw of String(designText || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) fenceLen = f[0].length;
            else if (f[0].length >= fenceLen) fenceLen = 0;
            continue;
        }
        if (fenceLen) continue;
        if (ANY_HEADING.test(line)) {
            inside = SITUATION.test(line);
            if (inside) has = true;
            continue;
        }
        if (!inside || budget !== null) continue;
        const b = BUDGET_LINE.exec(raw.replace(/\s+$/, ''));
        if (b) budget = b[1].trim();
    }
    return { has, budget };
}

// The flows a render return is held to (`renderFileRefusal(file, claimed)`,
// lib/shots.js): task n's `**Flows:**`, or every task's when no n is given —
// a `fix` with no `--task` names no task. First mention first, each once.
function flowsClaimed(input, n) {
    const tasks = typeof input === 'string' ? parseTasks(input) : input;
    const picked = n === undefined || n === null ? tasks : tasks.filter((t) => t.n === Number(n));
    return [...new Set(picked.flatMap((t) => t.flows))];
}
```

(e) In `lib/plantasks.js`, in `lint()`, replace the flow block (:814-819, from `// A flow no screen task walks` through the `for (const f of flowRows(designText))` loop) with:

```js
    // A flow no screen task walks is a flow nobody builds; the design names
    // it, so the plan has to say which task carries it.
    const flows = flowRows(designText);
    const claimed = new Set(tasks.flatMap((t) => t.flows));
    for (const f of flows) {
        if (!claimed.has(f.id)) out.push('flow ' + f.id + ' (' + f.task + '): no task claims it');
    }
    // A screen design (it has `## Situation`) with no numbered flows gives no
    // task a flow to claim and verify none to walk, so the check above is
    // silent exactly where it is needed (design-19, 任務一).
    const situation = situationOf(designText);
    if (situation.has && !flows.length) {
        out.push('design has `## Situation` but no flow table — a screen design numbers its flows under `## Use` (`| # | role | most frequent task | … | done when |`, rows F1, F2…) so each task claims its own with `**Flows:**` and verify walks every one; add the table to the design');
    }
    // A budget nobody's test asserts is a number nobody checks.
    if (situation.budget) {
        const tested = (t) => t.test.map(barePath);
        if (!tasks.some((t) => t.budget.some((p) => tested(t).includes(p)))) {
            out.push('design budget `' + situation.budget + '`: no task claims it — the task holding the budget test (the largest data set loaded, first-screen payload and time asserted) carries `**Budget:** `<its test file>``, a file among its own `Test:` entries');
        }
        for (const t of tasks) {
            for (const p of t.budget) {
                if (!tested(t).includes(p)) out.push('Task ' + t.n + ': `**Budget:**` names `' + p + '`, which is not one of its `Test:` files');
            }
        }
    }
```

And in `lib/plantasks.js` the `module.exports` line (:824) becomes:

```js
module.exports = { parsePlan, parseTasks, deletesOf, conflict, groups, ready, proseConflicts, surfaces, missingInterfaces, fences, lint, filedPaths, requireConflicts, readSize, workflowScript, isName, situationOf, flowsClaimed, EXEMPT, barePath, REVIEWER_MODEL, READ_CAP, FILE_CAP };
```

4. Run it and watch it pass, then lint this plan to see no new line of this kind:

```sh
node --test tests/plantasks-flow-budget.test.js
node --test tests/plan-flows.test.js
node scripts/ledger.js --plan docs/90-agent/plans/2026-11-24-todo-patrol-5-b2-plan-lint.md lint
```

第三條的輸出裡，除了 `promise with no task:` 開頭的行（其他組的 promise 行照舊在），不能有含 `## Situation` 或 `budget` 的行。

5. Commit:

```sh
git add lib/plantasks.js tests/plantasks-flow-budget.test.js
git commit -m "feat: plan lint asks for the flow table and a claimed budget"
```

## Task 2: renderFileRefusal 要求認領的 flow 都走完

**Files:**
- Modify: `lib/shots.js` — 新函式 `walkedFlows`；`renderFileRefusal(file, claimed)` 多一個參數與一條退件；export `walkedFlows`
- Read: `tests/render-walk.test.js` — 既有的 `stuck:` 案例與寫法，新檔照它
- Read: `tests/fixtures/broken-flow/review-ok.md` — `walk F1: ok`、`walk F2: ok` 的 ship 回報
- Read: `tests/fixtures/broken-flow/review-stuck.md` — F2 卡住的回報
- Test: `tests/render-walk-claimed.test.js`

**Interfaces:**
- Consumes: nothing from an earlier task.
- Produces: `renderFileRefusal(file, claimed?) → string | null`（`claimed` 是 `F<n>` 字串陣列，大小寫不拘；不給或空陣列時與現在相同）；`walkedFlows(text) → string[]`（回報裡每一行 `walk F<n>: ok` 的 id，大寫、去重、依出現順序）。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 建 `tests/render-walk-claimed.test.js`：

In `tests/render-walk-claimed.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §2 (design-19,
// 任務一): a render return is held to every flow the plan claims — one that
// walks F1 and leaves out a claimed F2 is refused, as a stuck one is.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { renderFileRefusal, walkedFlows } = require('../lib/shots.js');
const tmp = require('./tmp.js');

const FIX = path.join(__dirname, 'fixtures', 'broken-flow');

function review(text) {
    const file = path.join(tmp('fankeel-walk-claimed-'), 'render-review.md');
    fs.writeFileSync(file, text);
    return file;
}

const SHIP_F1 = 'disposition: ship\nquality: ship\n\nwalk F1: ok\nkeep: 清單一進來就看得到\n';

test('only walk F1: ok, with F2 claimed, is refused though its head says ship', () => {
    const said = renderFileRefusal(review(SHIP_F1), ['F1', 'F2']);
    assert.match(said, /the plan claims F2 /);
    assert.doesNotMatch(said, /claims F1/);
    assert.match(said, /`walk F<n>: ok`/);
    assert.match(said, /render-review\.md/);
});

test('the same return passes with only F1 claimed, and with no claims as before', () => {
    const file = review(SHIP_F1);
    assert.equal(renderFileRefusal(file, ['F1']), null);
    assert.equal(renderFileRefusal(file, []), null);
    assert.equal(renderFileRefusal(file), null);
});

test('claims are case-folded, and the walked-through fixture passes F1 and F2', () => {
    assert.equal(renderFileRefusal(path.join(FIX, 'review-ok.md'), ['f1', 'F2']), null);
    assert.match(renderFileRefusal(path.join(FIX, 'review-ok.md'), ['F1', 'F2', 'f3']), /the plan claims F3 /);
});

test('a stuck walk is still refused as stuck, claims or not', () => {
    assert.match(renderFileRefusal(path.join(FIX, 'review-stuck.md'), ['F1', 'F2']), /the walk is stuck — stuck: F2 儲存/);
});

test('every claimed flow walked but the head not ship still fails on the head', () => {
    const said = renderFileRefusal(review('disposition: fix\nquality: polish\nwalk F1: ok\nwalk F2: ok\n'), ['F1', 'F2']);
    assert.match(said, /its first line is not `disposition: ship`/);
});

test('walkedFlows reads bare, listed and backticked walk lines, and nothing that is not ok', () => {
    const text = 'walk F1: ok\n- walk `F2`: ok\n* walk f3: OK\nwalk F4: stuck\npolish: walk F5: ok is quoted\n  walk F1: ok\n';
    assert.deepEqual(walkedFlows(text), ['F1', 'F2', 'F3']);
    assert.deepEqual(walkedFlows(''), []);
});
```

2. Run it and watch it fail:

```sh
node --test tests/render-walk-claimed.test.js
```

預期：第 1、3 案 `renderFileRefusal` 回 `null` 而失敗；第 6 案 `walkedFlows is not a function`。

3. Write the minimal implementation, in `lib/shots.js`, three edits.

(a) In `lib/shots.js`, right after `stuckLines` (ends :215), add:

```js
// The flows a render reviewer's return walked to their end: every
// `walk F<n>: ok` line, bare, listed or with the id backticked, upper-cased,
// each once. A `walk F<n>:` line saying anything but ok walked nothing.
function walkedFlows(text) {
    const out = [];
    for (const raw of String(text || '').split(/\r?\n/)) {
        const m = /^(?:[-*]\s+)?walk\s+`?(F\d+)`?:\s*ok\b/i.exec(raw.trim());
        const id = m ? m[1].toUpperCase() : null;
        if (id && !out.includes(id)) out.push(id);
    }
    return out;
}
```

(b) In `lib/shots.js`, replace the comment and body of `renderFileRefusal` (:217-233) with:

```js
// `--render <file>`, the render reviewer's return: null when it ships, else
// the refusal. Relative to the cwd, as the flag was typed. `claimed` is the
// plan's `**Flows:**` for this record (`flowsClaimed`, lib/plantasks.js):
// each needs its `walk F<n>: ok`, because a flow the return leaves out is a
// flow nobody walked (design-19). None given asks for none, as before.
function renderFileRefusal(file, claimed) {
    let text;
    try {
        text = fs.readFileSync(path.resolve(file), 'utf8');
    } catch (e) {
        return '--render: no file at ' + path.resolve(file) + '.';
    }
    const stuck = stuckLines(text);
    if (stuck.length) {
        return '--render ' + file + ': the walk is stuck — ' + stuck.join('; ')
            + '. A flow that does not finish goes back to the implementer like a `fix`; no ruling stands in for it.';
    }
    const walked = walkedFlows(text);
    const want = [...new Set((claimed || []).map((f) => String(f).toUpperCase()))];
    const unwalked = want.filter((f) => !walked.includes(f));
    if (unwalked.length) {
        return '--render ' + file + ': the plan claims ' + unwalked.join(', ') + ' and the return has no `walk F<n>: ok` line for '
            + (unwalked.length > 1 ? 'them' : 'it') + '. Every flow a task\'s `**Flows:**` names is walked to its end before this is recorded; send the render reviewer back over the flows it left out.';
    }
    return renderShips(text) ? null
        : '--render ' + file + ': its first line is not `disposition: ship`, or its `quality:` line is not `quality: ship`. What it found goes back to the implementer before this is recorded.';
}
```

(c) In `lib/shots.js`, the `module.exports` line (:388) becomes:

```js
module.exports = { parseTargets, cells, mobileDeclared, pagesTouched, loadTargets, renderFileRefusal, nearestTargets, pagesReached, renderScope, realPath, verdictRefusal, stuckLines, walkedFlows, originsOf, allowRule, allowedIn, preflightLines, NAME };
```

4. Run it and watch it pass, with the files that call `renderFileRefusal` with one argument:

```sh
node --test tests/render-walk-claimed.test.js
node --test tests/render-walk.test.js tests/shots.test.js tests/render-quality.test.js
```

5. Commit:

```sh
git add lib/shots.js tests/render-walk-claimed.test.js
git commit -m "feat: a render return walks every flow the plan claims"
```

## Task 3: ledger.js 把 plan 認領的 flow 交給 renderFileRefusal

**Files:**
- Modify: `scripts/ledger.js` — 新函式 `claimedFlows(root, planOpt, n)`；`renderNote(root, render)` 改成 `renderNote(root, render, claimed)`；`complete`（:948）與 `fix`（:1080）兩個呼叫端傳入 `claimedFlows`
- Modify: `docs/90-agent/todo/design-19.md` — 只用 `scripts/todo.js amend --append`，不手改
- Read: `tests/render-walk.test.js` — `pageRepo()` 與 `complete()`（:36-65）的寫法，新案例照它
- Read: `scripts/todo.js` — `amend <id> --append <text>` 的用法（:11）
- Test: `tests/render-walk-claimed.test.js`

**Interfaces:**
- Consumes: `flowsClaimed(planTextOrTasks, n?)` from Task 1；`renderFileRefusal(file, claimed?)` from Task 2.
- Produces: `ledger.js complete <n> --render <file>` 退件當回報缺了 plan 的 Task n 在 `**Flows:**` 認領的任一個 flow；`ledger.js fix --render <file>` 帶 `--task <n>` 時照 Task n、不帶時照 plan 的全部 task；plan 檔不存在時不認領任何 flow（與現在相同）。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test, in `tests/render-walk-claimed.test.js`, two edits.

(a) In `tests/render-walk-claimed.test.js`, replace the line `const tmp = require('./tmp.js');` (the last require, from Task 2) with:

```js
const { execFileSync } = require('node:child_process');
const { ledgerPath } = require('../lib/ledger.js');
const tmp = require('./tmp.js');

// `ledger.js` reads the machine profile under the config directory: an empty one.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-walk-claimed-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const LEDGER = path.join(__dirname, '..', 'scripts', 'ledger.js');
```

(b) At the end of `tests/render-walk-claimed.test.js`, append:

```js
function git(dir, args) {
    execFileSync('git', args, { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] });
}
const head = (dir) => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();

// tests/render-walk.test.js's page repository, with a plan p.md whose Task 1
// claims F1 and Task 2 claims F2.
function planRepo() {
    const dir = tmp('fankeel-walk-claimed-repo-');
    git(dir, ['init', '-q']);
    git(dir, ['config', 'user.email', 'test@example.invalid']);
    git(dir, ['config', 'user.name', 'test']);
    git(dir, ['config', 'commit.gpgsign', 'false']);
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), JSON.stringify({
        pages: [{ name: 'home', url: 'site/index.html', src: ['site/**'] }],
        roles: [{ name: 'guest' }],
    }));
    fs.writeFileSync(path.join(dir, 'base.txt'), 'base\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'base']);
    const base = head(dir);
    fs.mkdirSync(path.join(dir, 'site'));
    fs.copyFileSync(path.join(FIX, 'index.html'), path.join(dir, 'site', 'index.html'));
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'the list page']);
    fs.writeFileSync(path.join(dir, 'p.md'), [
        '# A plan', '',
        '## Task 1: the list', '', '**Files:**', '- Modify: `site/index.html`', '', '**Flows:** F1', '',
        '## Task 2: the save', '', '**Files:**', '- Modify: `site/index.html`', '', '**Flows:** F2', '',
    ].join('\n'));
    return { dir, range: base + '..' + head(dir) };
}

function ledgerRun(dir, args) {
    try {
        return { out: execFileSync(process.execPath, [LEDGER, '--plan', 'p.md', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
    }
}

test('ledger.js complete --render refuses a return that leaves out the task\'s claimed flow, and records nothing', () => {
    const { dir, range } = planRepo();
    const { out, code } = ledgerRun(dir, ['--range', range, '--render', review(SHIP_F1), 'complete', '2', 'the save']);
    assert.equal(code, 1, out);
    assert.match(out, /the plan claims F2 /);
    assert.equal(fs.existsSync(ledgerPath(dir, 'p.md')), false, 'nothing was recorded');
});

test('ledger.js complete --render holds each task to its own flows only', () => {
    const { dir, range } = planRepo();
    const { out, code } = ledgerRun(dir, ['--range', range, '--render', review(SHIP_F1), 'complete', '1', 'the list']);
    assert.equal(code, 0, out);
    assert.match(fs.readFileSync(ledgerPath(dir, 'p.md'), 'utf8'), /^Task 1: complete \[[0-9a-f]+\.\.[0-9a-f]+\] — the list — render: /m);
    const other = planRepo();
    const both = ledgerRun(other.dir, ['--range', other.range, '--render', path.join(FIX, 'review-ok.md'), 'complete', '2', 'the save']);
    assert.equal(both.code, 0, both.out);
});

test('ledger.js fix --render with no --task is held to every task\'s flows, and with --task to that one\'s', () => {
    const { dir, range } = planRepo();
    const all = ledgerRun(dir, ['--range', range, '--render', review(SHIP_F1), 'fix', 'the save button']);
    assert.equal(all.code, 1, all.out);
    assert.match(all.out, /the plan claims F2 /);
    assert.equal(fs.existsSync(ledgerPath(dir, 'p.md')), false, 'nothing was recorded');
    const one = ledgerRun(dir, ['--range', range, '--task', '1', '--render', review(SHIP_F1), 'fix', 'the list row']);
    assert.equal(one.code, 0, one.out);
});

test('ledger.js complete --render with no plan file on disk claims no flow, as before', () => {
    const { dir, range } = planRepo();
    fs.rmSync(path.join(dir, 'p.md'));
    const { out, code } = ledgerRun(dir, ['--range', range, '--render', review(SHIP_F1), 'complete', '2', 'the save']);
    assert.equal(code, 0, out);
});
```

2. Run it and watch it fail:

```sh
node --test tests/render-walk-claimed.test.js
```

預期：Task 2 的六案照舊通過；新的「complete … records nothing」與「fix … every task's flows」兩案 code 是 0 而失敗；另兩案（各管自己的 flow、沒有 plan 檔）已經過。

3. Write the minimal implementation, in `scripts/ledger.js`, three edits.

(a) In `scripts/ledger.js`, replace `renderNote` with its comment (:607-615) by:

```js
// The flows a `--render` return is held to: task n's `**Flows:**` in the
// plan, or every task's when n is null (a `fix` with no `--task`). No plan
// file — a `bounded` or `spike` route reaches build with none — claims none.
function claimedFlows(root, planOpt, n) {
    if (!planOpt) return [];
    let text;
    try {
        text = fs.readFileSync(path.resolve(root, planOpt), 'utf8');
    } catch (e) {
        return [];
    }
    return plantasks.flowsClaimed(text, n);
}

// `--render <file>`: the render reviewer's return. Checked whenever it is
// given, page or not — a `fix` verdict recorded beside a completion would
// read as a review that passed — and held to every flow in `claimed`
// (`claimedFlows`). Returns the note's suffix naming the file.
function renderNote(root, render, claimed) {
    if (render === undefined) return '';
    const refusal = renderFileRefusal(render, claimed);
    if (refusal) fail(refusal);
    return ' — render: ' + posix(path.relative(root, path.resolve(render)));
}
```

(b) In `scripts/ledger.js`, in the `complete` verb, the line `const suffix = renderNote(root, opts.render);` (:948) becomes:

```js
        const suffix = renderNote(root, opts.render, opts.render === undefined ? [] : claimedFlows(root, opts.plan, n));
```

(c) In `scripts/ledger.js`, in the `fix` verb, the line `const suffix = renderNote(root, opts.render);` (:1080) becomes:

```js
        const suffix = renderNote(root, opts.render, opts.render === undefined ? [] : claimedFlows(root, opts.plan, task));
```

4. Run it and watch it pass, with the files that drive `ledger.js complete`/`fix --render`:

```sh
node --test tests/render-walk-claimed.test.js
node --test tests/render-walk.test.js tests/render-quality.test.js tests/plan-flows.test.js
```

5. Record on the TODO what this round does and what it leaves, from `F:/ymlab/fankeel`:

```sh
node F:/ymlab/fankeel/scripts/todo.js amend design-19 --append "2026-11-24 第五輪（task-20261124T130719）：任務一裡，users.md 第 0 步、direction.md 與 entryProblem 由 B1 組做；plan lint 的兩條（design 有 ## Situation 卻沒有 flow 表；## Situation 底下那一行裸的 budget: 沒有 task 用 **Budget:** 認領，認領的檔要是那個 task 的 Test:）、renderFileRefusal(file, claimed) 的 walk 檢查（每個認領的 flow 要有 walk F<n>: ok），以及 ledger.js complete／fix --render 用 lib/plantasks.js 的 flowsClaimed(plan, n) 把認領的 flow 傳進去，由 B2 組做。還沒做：task.js stage --render 走沒有 plan 的路線，不認領 flow；fankeel-plan skill 沒寫 **Budget:**，規則只在 lint 訊息裡；任務二；下一個 Station 分段讀取任務的實地驗收。"
```

6. Commit:

```sh
git add scripts/ledger.js tests/render-walk-claimed.test.js docs/90-agent/todo/design-19.md
git commit -m "feat: ledger --render holds a return to the flows the plan claims"
```

## Coverage

| promise | task |
|---|---|
| `docs/02-architecture/users.md` 加入口、三件依序的事、不顯示什麼、成功條件（秒數或點擊數），以及 `## Scale`（現在幾列、一年後幾列、首屏資料量）；並把 users.md:16 和 11-18 的導覽用詞統一成一種說法。 | B1 組（2026-11-24-todo-patrol-5-b1-users-scale.md），不在本組 |
| `skills/fankeel-design/direction.md` 規定 design.md 在 `confirmed:` 上方寫 `volume:` 與 `budget:`，超過 200 列或 500 KB 時再寫 `## Loading`。 | B1 組；本組 Task 1 照 index 共用介面的形狀讀那一行裸的 `budget:` |
| `lib/situation.js` 的 `entryProblem` 遇到沒有 `volume:` 的 design.md，或超過門檻卻沒有 `## Loading` 的，會拒絕派 mockup。 | B1 組，不在本組 |
| `lib/plantasks.js` 的 lint 會標出缺少流程表的 plan，以及 budget 沒有對應任務的 plan。 | Task 1 |
| `lib/shots.js` 的 `renderFileRefusal` 要求每一條被認領的流程都有 `walk F<n>: ok`。 | Task 2（函式）、Task 3（`scripts/ledger.js` 的 `complete`／`fix --render` 傳入 `flowsClaimed`） |
| 驗收：`tests/situation.test.js` 加一案（有 `confirmed:`、有合法的 `mockup:`、沒有 `volume:`，要被拒絕）；`tests/render-walk.test.js` 加一案（只有 `walk F1: ok`、跳過已認領的 F2，要被拒絕）；`tests/plantasks.test.js` 每種 lint 一案；`tests/users-doc.test.js` 斷言有 `## Scale`。 | render-walk 那一案在 Task 2 的 `tests/render-walk-claimed.test.js`（函式），CLI 那一案在 Task 3 同檔；plantasks 每種 lint 一案在 Task 1 的 `tests/plantasks-flow-budget.test.js`（index 的 owns 把測試放進新檔）；situation 與 users-doc 兩案是 B1 組 |
