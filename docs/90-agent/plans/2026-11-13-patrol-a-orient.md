---
status: design-intent
last_verified: 2026-11-13
---

# 開場分組列表與 brief prefix Implementation Plan

**Goal:** `/fankeel` 開場前 orient 的 todo 區塊把每個分類的每筆條目都列出來，並讓 `ledger.js brief --group --prefix` 只拿屬於這份計畫的任務的 context。
**Architecture:** orient 的 `todoBlock()` 維持現有的選項行（Needs a decision 最新三筆、Blocked/Watch 時機），在區塊尾端多印一段 `every entry, by heading:`，逐筆列出四個分類的條目；`lib/stages.js` 的「Run orient, show its output」因此不必改（那是 E 組的檔）。`ledger.js` 的 `prefix()` 不再取「最新的 active task」，改由新的 `taskOfPlan()` 找 claims 含這份計畫檔、或 intends 與計畫的 Modify/Test 相交的那個任務。
**Tech Stack:** Node >=22.13（`package.json` 的 `engines`），CommonJS，`node:test`，沒有任何相依套件。
**Spec:** [../records/task-20261112T194201/survey.md](../records/task-20261112T194201/survey.md)

## Global Constraints

- 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`：`lib/` 不能 require `scripts/` 或 `hooks/`；`scripts/*.js` 是 `lib/` 的薄包裝。
- 不加相依套件（`package.json` 沒有 `dependencies`，`CONTRIBUTING.md:41`）。
- 測試用 `node --test`；新測試檔要先 `git add` 才會被 `tests/source.test.js` 看到（`CONTRIBUTING.md:24`），且每個匯出的名字都要有 importer —— 本組不新增匯出，`taskOfPlan` 與 `entryLine` 留在檔內。
- `scripts/orient.js`、`scripts/ledger.js` 用 4 格縮排、`'use strict'`；`tests/orient-todo*.test.js` 用 2 格，`tests/ledger-brief-prefix.test.js` 用 4 格，新檔各照最近的鄰居。
- `brief --prefix` 的輸出只由檔案內容決定：不得加時間戳、session id 或 agent id（`scripts/ledger.js:485-488` 的註解，`tests/ledger-brief-prefix.test.js:45` 斷言兩次輸出逐位元相同）。
- orient 的條目寬度上限沿用 `TODO_ENTRY_WIDTH = 100`（`scripts/orient.js:460`），超過以 `…` 截斷，與 Needs a decision 選項行同一規則。
- 既有斷言不可破：`tests/orient-todo.test.js:96,100,129,152,305-307` 的 `newest 3 by last edit` 與 `and N more, not listed` 照舊；`:318-341` 只數第一個 `\n  Blocked ` 之前以 4 格開頭的行，所以新段落必須放在 Blocked/Watch 時機之後；`:263-264` 要 Waiting 警告的下一行是 `  patrol: `。
- TODO 條目只用 `node scripts/todo.js done <id>` 關（`CONTRIBUTING.md:27`）；這裡是資料夾模式，沒有 `TODO.md`。
- 實作者只跑自己的測試檔；整套由上層在 commit 前跑 `suite.js --fast`。
- 版本號由主 session 合併後用 `scripts/version.js` 動，本組不碰。

## Risks

- ledger-1 的病因未重現（survey 的 unknown 行）；「最新的 active task」只是疑點 —— Task 1 —— 第一步先寫兩份計畫加兩個 active task 的測試並看它紅；若在修改前就綠，停下來回報 `blocked: not reproduced` 與兩次 prefix 的實際輸出，不要猜別的原因去改。
- 測試夾具寫進 registry 的 session 資料可能被 `readFile` 拒收，導致測試因為「No active task」而紅，而不是因為取錯任務 —— Task 1 —— 紅的斷言必須是 `alpha` 的 prefix 含 `beta fact`；看到的若是 `No active task`，先補齊夾具欄位。
- claims 的存法若不是相對於 registry 根的 posix 路徑，`claimsOf(data).includes(rel)` 永遠不中 —— Task 1 —— 先讀 `lib/registry.js:1067-1080` 的 `addClaim` 確認存法，再定 `planRel()`。
- 別處解析 orient 輸出的尾端（例如以 `start:` 或 `patrol:` 當最後一行） —— Task 2 —— 先 `Grep` `tests/`、`hooks/`、`lib/`、`scripts/` 裡的 `patrol: always offered` 與 `start: \`task.js start`，目前只有 `tests/orient*.test.js` 與 `hooks/pane-status.ts`（只用 `todo` 當顏色鍵）。
- `skills/fankeel/SKILL.md` 可能有字數或措辭斷言 —— Task 2 —— 改完跑 `tests/skills.test.js` 與 `tests/todo-skill-wording-a.test.js`。
- ledger-1 描述裡的「task-2-brief.md 也未生成」不在完成條件內：`writeBrief()` 寫到 registry 根下的 `.fankeel/build/<plan stem>/`，在 worktree 裡找的人看不到 —— Task 1 —— 不修，只在回報裡說明位置。

## Task 1: prefix 只取這份計畫自己的任務 context

**Files:**
- Modify: `scripts/ledger.js` — 新增 `planRel()`、`taskOfPlan()`，`prefix()` 改用它們取 context
- Modify: `docs/90-agent/todo/ledger-1.md` — 由 `node scripts/todo.js done ledger-1` 關掉
- Test: `tests/ledger-prefix-plan.test.js`
- Read: `lib/registry.js` — `readActive`、`writeSession`、`claimsOf`、`intendsOf` 與 claims 的存法（`addClaim`）
- Read: `lib/handoff.js` — `contextPath`/`dirFor`：`started` 怎麼變成 `.fankeel/build/task-<stamp>/`
- Read: `lib/facts.js` — context.md 的行格式（`LINE`）與 `slice()` 對 `[build]` 的保留
- Read: `lib/tracked.js` — `posix()`
- Read: `tests/ledger-brief-prefix.test.js` — 既有夾具與「No active task」斷言，必須維持綠
- Read: `tests/tmp.js` — 暫存目錄

**Interfaces:**
- Consumes: none
- Produces: none（`taskOfPlan(root, planOpt, tasks) → object | null` 與 `planRel(root, planOpt) → string` 都不匯出；`module.exports` 不變）

**Dispatch:** implementer, sonnet — 計畫已附程式碼，先重現再照抄並跑測試。

1. Write the failing test. In `tests/ledger-prefix-plan.test.js`, write:

```js
'use strict';
// ledger-1: `brief --group --prefix` took the newest active task's context for
// any plan, so in a shared checkout one group's prefix carried another group's
// facts. Two plans, two active tasks, each must print only its own.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { prefix } = require('../scripts/ledger.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');

const planText = (name, file) => [
    '# ' + name + ' Implementation Plan', '',
    '**Goal:** a fixture.', '**Architecture:** n/a.', '**Tech Stack:** n/a.', '**Spec:** design.md', '',
    '## Global Constraints', '', '- none', '',
    '## Task 1: ' + name, '',
    '**Files:**', '- Modify: `' + file + '` — adds a function', '- Test: `tests/' + name + '.test.js`', '',
    '**Interfaces:**', '- Consumes: none', '- Produces: none', '',
    '**Dispatch:** implementer, sonnet — mechanical.', '', '1. step', '',
].join('\n');

const SESSION_A = 'aaaaaaaa-0000-4000-8000-000000000001';
const SESSION_B = 'bbbbbbbb-0000-4000-8000-000000000002';
const SESSION_C = 'cccccccc-0000-4000-8000-000000000003';

// One active task with one build fact in its context.md, at the directory
// `contextPath` derives from `started`.
function task(root, id, fields, fact) {
    registry.writeSession(root, id, Object.assign({ active: true }, fields));
    const stamp = fields.started.replace(/[-:]/g, '').slice(0, 15);
    const dir = path.join(root, '.fankeel', 'build', 'task-' + stamp);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'context.md'), '- ' + fact + ' — lib/x.js:1 @ abcdef1 [build]\n');
}

function plans() {
    const root = tmp('fankeel-ledger-prefix-plan-');
    const dir = path.join(root, 'docs', 'plans');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'alpha.md'), planText('alpha', 'lib/alpha.js'));
    fs.writeFileSync(path.join(dir, 'beta.md'), planText('beta', 'lib/beta.js'));
    return root;
}

const cli = (root, plan) => execFileSync(process.execPath,
    [SCRIPT, '--root', root, '--plan', plan, 'brief', '--group', '1', '--prefix'], { encoding: 'utf8' });

test('two plans run one after the other each print their own task\'s facts and files', () => {
    const root = plans();
    // beta's task moved last: the newest-active rule handed its facts to alpha.
    task(root, SESSION_A, { started: '2026-11-13T10:00:00', updated: '2026-11-13T10:05:00',
        claims: ['docs/plans/alpha.md'] }, 'alpha fact');
    task(root, SESSION_B, { started: '2026-11-13T11:00:00', updated: '2026-11-13T11:05:00',
        claims: ['docs/plans/beta.md'] }, 'beta fact');

    const alpha = cli(root, 'docs/plans/alpha.md');
    const beta = cli(root, 'docs/plans/beta.md');
    assert.match(alpha, /alpha fact/);
    assert.match(alpha, /lib\/alpha\.js/);
    assert.doesNotMatch(alpha, /beta fact/);
    assert.doesNotMatch(alpha, /lib\/beta\.js/);
    assert.match(beta, /beta fact/);
    assert.match(beta, /lib\/beta\.js/);
    assert.doesNotMatch(beta, /alpha fact/);
    assert.equal(cli(root, 'docs/plans/alpha.md'), alpha, 'running beta in between changes nothing');
});

test('a task that intends a path the plan modifies names the plan too', () => {
    const root = plans();
    task(root, SESSION_C, { started: '2026-11-13T09:00:00', updated: '2026-11-13T09:05:00',
        intends: ['lib/alpha.js'] }, 'intends fact');
    task(root, SESSION_B, { started: '2026-11-13T11:00:00', updated: '2026-11-13T11:05:00',
        claims: ['docs/plans/beta.md'] }, 'beta fact');
    const out = prefix(root, 'docs/plans/alpha.md', 1);
    assert.match(out, /intends fact/);
    assert.doesNotMatch(out, /beta fact/);
});

test('two active tasks, neither naming the plan, are not guessed between', () => {
    const root = plans();
    task(root, SESSION_A, { started: '2026-11-13T10:00:00', updated: '2026-11-13T10:05:00',
        claims: ['docs/plans/other.md'] }, 'other fact');
    task(root, SESSION_B, { started: '2026-11-13T11:00:00', updated: '2026-11-13T11:05:00',
        claims: ['docs/plans/beta.md'] }, 'beta fact');
    const out = prefix(root, 'docs/plans/alpha.md', 1);
    assert.match(out, /No active task under .* names docs\/plans\/alpha\.md/);
    assert.doesNotMatch(out, /other fact|beta fact/);
});

test('a lone active task is still the plan\'s, named or not', () => {
    const root = plans();
    task(root, SESSION_A, { started: '2026-11-13T10:00:00', updated: '2026-11-13T10:05:00',
        claims: [] }, 'lone fact');
    assert.match(prefix(root, 'docs/plans/alpha.md', 1), /lone fact/);
});
```

2. Run it and watch it fail.

```
node --test tests/ledger-prefix-plan.test.js
```

   預期：第一條紅在 `assert.doesNotMatch(alpha, /beta fact/)`（alpha 拿到最新任務 beta 的 fact），第三條紅在 `names docs/plans/alpha.md`。若第一條紅在 `assert.match(alpha, /alpha fact/)` 而輸出是 `No active task`，是夾具沒被 `readActive` 讀到，先修夾具（見 Risks）。若第一條在修改前就綠，停下，回報 `blocked: not reproduced` 與 `alpha`、`beta` 兩段輸出。

3. Write the minimal implementation. In `scripts/ledger.js`, directly above the comment block that opens `// The byte-identical prefix every implementer in one group opens with:`, add:

```js
// A plan's path as the registry records a claim: relative to the root, posix.
const planRel = (root, planOpt) => posix(path.relative(root, path.resolve(root, planOpt)));

// The task this plan's facts come from. The newest active task was the old
// answer, and in a shared checkout that is whichever neighbour moved last —
// ledger-1: a group's prefix carried another group's facts. A task names the
// plan when it claims the file (the session that wrote it) or intends a path
// the plan modifies or tests (`task.js intends <plan>`); the newest of those
// wins. With none naming it, a lone active task is still this one; two or
// more are not guessed between.
function taskOfPlan(root, planOpt, tasks) {
    const rel = planRel(root, planOpt);
    const paths = new Set(tasks.flatMap((t) => t.modify.concat(t.test))
        .map((p) => String(p).replace(/\\/g, '/').replace(/:\d+-\d+$/, '')));
    const active = registry.readActive(root);
    const naming = active.filter((e) => registry.claimsOf(e.data).includes(rel)
        || registry.intendsOf(e.data).some((p) => paths.has(p)))
        .sort((a, b) => String(b.data.updated || '').localeCompare(String(a.data.updated || '')));
    if (naming.length) return naming[0].data;
    return active.length === 1 ? active[0].data : null;
}
```

4. In `scripts/ledger.js`, inside `prefix()`, replace these four lines:

```js
    const active = registry.readActive(root)
        .sort((a, b) => String(b.data.updated || '').localeCompare(String(a.data.updated || '')));
    const ctxFile = active.length ? contextPath(root, active[0].data) : null;
    let ctxText = 'No active task under ' + root + ' — nothing recorded yet.';
```

   with this, in `scripts/ledger.js`:

```js
    const owner = taskOfPlan(root, planOpt, tasks);
    const ctxFile = owner ? contextPath(root, owner) : null;
    let ctxText = owner || registry.readActive(root).length === 0
        ? 'No active task under ' + root + ' — nothing recorded yet.'
        : 'No active task under ' + root + ' names ' + planRel(root, planOpt) + ' — its context is not guessed.';
```

   `ctxText` 在 `owner` 存在時會被下面的 `if (ctxFile)` 覆寫，所以第一個分支只在沒有任何 active task 時才印出，與 `tests/ledger-brief-prefix.test.js:50-53` 的 `No active task` 相同。

5. Run it and watch it pass, with the existing prefix tests beside it.

```
node --test tests/ledger-prefix-plan.test.js tests/ledger-brief-prefix.test.js
```

6. Close the entry and stage the new test.

```
node scripts/todo.js done ledger-1
git add tests/ledger-prefix-plan.test.js
```

7. Commit: `fix(ledger): brief --prefix takes the plan's own task context (ledger-1)`.

## Task 2: orient 的 todo 區塊逐筆列出每個分類

**Files:**
- Modify: `scripts/orient.js:455-572` — 新增 `entryLine()`，`todoBlock()` 尾端加 `every entry, by heading:` 段
- Modify: `skills/fankeel/SKILL.md:381-384` — 開場規則補一句：這段在提問前跟著 orient 輸出顯示
- Test: `tests/orient-todo-groups.test.js`
- Read: `lib/todo.js` — `entries()` 的 `section`、`timing`（時機標題的行號）與 `text`；`timings()` 的 `line`、`title`；資料夾模式的 `id`、`title`；`add()` 的 `state`（`decision`）
- Read: `tests/orient-todo.test.js` — 既有斷言（見 Global Constraints），必須維持綠
- Read: `tests/orient-todo-order.test.js` — 資料夾模式夾具的寫法（`:299-311`）
- Read: `tests/tmp.js` — 暫存目錄

**Interfaces:**
- Consumes: none
- Produces: none（orient 輸出多一段，格式如下；`entryLine` 不匯出）。`  every entry, by heading:` 一行，接著每個非空分類一行 `    <分類> <筆數>`，其下每筆一行 `      <條目>`；Blocked/Watch 的條目尾端加 ` — <時機標題>`；資料夾模式條目為 `[<id>] <title>`，且略過 Ready（上方 `Ready N` 已逐筆列出）。

**Dispatch:** implementer, sonnet — 計畫已附程式碼，照抄並跑測試。

1. Write the failing test. In `tests/orient-todo-groups.test.js`, write:

```js
'use strict';
// Patrol 11-13: before /fankeel asks which task, the todo: block lists every
// entry under every heading, not only the three it offers and the timings.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const orient = require('../scripts/orient.js');
const tmp = require('./tmp.js');
const SCRIPT = path.join(__dirname, '..', 'scripts', 'orient.js');

const run = (args, cwd) =>
  execFileSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', cwd: cwd || process.cwd() });

function gitTodo(body) {
  const root = tmp('fankeel-orient-groups-');
  const opts = { cwd: root, stdio: ['ignore', 'ignore', 'ignore'] };
  execFileSync('git', ['init', '-q'], opts);
  execFileSync('git', ['config', 'user.email', 't@example.com'], opts);
  execFileSync('git', ['config', 'user.name', 'test'], opts);
  fs.writeFileSync(path.join(root, 'TODO.md'), body);
  execFileSync('git', ['add', '-A'], opts);
  execFileSync('git', ['commit', '-qm', 'todo'], opts);
  return root;
}

const reportAt = (root, y, m, d) => {
  const r = orient.scan(root, []);
  r.now = new Date(y, m - 1, d, 12, 0, 0).getTime();
  return orient.report(r);
};

// The lines under `every entry, by heading:`, up to the first line that is not
// indented four or more.
const blockOf = (out) => {
  const lines = out.split(/\r?\n/);
  const at = lines.indexOf('  every entry, by heading:');
  assert.notEqual(at, -1, out);
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((l) => !/^ {4}/.test(l));
  return end === -1 ? rest : rest.slice(0, end);
};

const BODY = [
  '## Ready', '- Ready one', '',
  '## Needs a decision', '- Need one', '- Need two', '- Need three', '- Need four', '- Need five', '',
  '## Blocked', '', '### an overflow seen', 'after: an overflow is observed. 09-01.', '', '- Blocked one', '',
  '## Watch', '', '### a demand appears', 'if: someone asks for it. 09-01.', '', '- Watch one', '- Watch two',
].join('\n') + '\n';

test('the todo: block ends on every entry under every heading, past the three it offers', () => {
  const root = gitTodo(BODY);
  assert.deepEqual(blockOf(reportAt(root, 2026, 9, 3)), [
    '    Ready 1',
    '      Ready one',
    '    Needs a decision 5',
    '      Need one',
    '      Need two',
    '      Need three',
    '      Need four',
    '      Need five',
    '    Blocked 1',
    '      Blocked one — an overflow seen',
    '    Watch 2',
    '      Watch one — a demand appears',
    '      Watch two — a demand appears',
  ]);
});

test('the offer lines above the full list are unchanged', () => {
  const root = gitTodo(BODY);
  const out = reportAt(root, 2026, 9, 3);
  assert.match(out, /Needs a decision 5 — newest 3 by last edit, offer these:/);
  assert.match(out, /and 2 more, not listed — Other takes one by name/);
  assert.ok(out.indexOf('  every entry, by heading:') > out.indexOf('  patrol: '), 'the full list comes after the patrol line');
});

test('an entry past the width is cut with an ellipsis, timing title included', () => {
  const long = 'x'.repeat(120);
  const root = gitTodo('## Ready\n\n## Needs a decision\n- ' + long + '\n');
  const block = blockOf(reportAt(root, 2026, 9, 3));
  assert.equal(block[1], '      ' + 'x'.repeat(99) + '…');
});

test('folder mode lists Needs a decision as [id] title and does not repeat Ready', () => {
  const dir = tmp('fankeel-orient-groups-folder-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
  const todo = require('../lib/todo.js');
  todo.add(dir, { label: 'rdy', title: '可以做', description: 'ready one', state: 'ready' });
  for (const t of ['決定一', '決定二', '決定三', '決定四']) {
    todo.add(dir, { label: 'need', title: t, description: 'needs ' + t, state: 'decision' });
  }
  execFileSync('git', ['init', '-q'], { cwd: dir });
  const block = blockOf(run(['--root', dir], dir));
  assert.equal(block[0], '    Needs a decision 4');
  for (const t of ['決定一', '決定二', '決定三', '決定四']) {
    assert.ok(block.some((l) => /^ {6}\[need-\d+\] /.test(l) && l.endsWith(t)), t + ' missing: ' + block.join('\n'));
  }
  assert.ok(!block.some((l) => /^ {4}Ready /.test(l)), 'Ready is listed above, not again');
});

test('a TODO with no entries prints no full list', () => {
  const root = gitTodo('# TODO\n\n## Ready\n\n## Needs a decision\n');
  assert.doesNotMatch(reportAt(root, 2026, 9, 3), /every entry, by heading/);
});
```

2. Run it and watch it fail.

```
node --test tests/orient-todo-groups.test.js
```

   預期：除最後一條外都紅在 `assert.notEqual(at, -1, out)`。

3. Write the minimal implementation. In `scripts/orient.js`, directly above `function todoBlock(dir, now) {`, add:

```js
// One entry of the full list the todo: block ends on: what the /fankeel
// opening shows before it asks, so an entry nobody offers is still on screen.
// Folder mode names it as `[id] title`, the id `task.js start --todo` takes; a
// Blocked or Watch entry carries the timing it waits under.
function entryLine(e, folder, timingTitle) {
    const head = folder ? '[' + e.id + '] ' + (e.title || e.text) : e.text;
    const t = (head + (timingTitle ? ' — ' + timingTitle : '')).replace(/\s+/g, ' ').trim();
    return '      ' + (t.length > TODO_ENTRY_WIDTH ? t.slice(0, TODO_ENTRY_WIDTH - 1) + '…' : t);
}
```

4. In `scripts/orient.js`, inside `todoBlock()`, directly above `    const audit = auditLine(dir, now);`, add:

```js
    // Every entry, every heading, last: the lines above offer at most three
    // and print Blocked and Watch as timings, and the opening asks from what is
    // on screen. Folder mode's Ready is already listed in full under its count.
    const titleAt = new Map(timings.map((t) => [t.line, t.title]));
    const listed = ['Ready', 'Needs a decision', 'Blocked', 'Watch']
        .filter((s) => !(folder && s === 'Ready'))
        .map((s) => [s, all.filter((e) => e.section === s)])
        .filter(([, es]) => es.length > 0);
    if (listed.length) {
        lines.push('  every entry, by heading:');
        for (const [s, es] of listed) {
            lines.push('    ' + s + ' ' + es.length);
            for (const e of es) lines.push(entryLine(e, folder, titleAt.get(e.timing)));
        }
    }
```

5. Run it and watch it pass, with the existing todo-block tests beside it.

```
node --test tests/orient-todo-groups.test.js tests/orient-todo.test.js tests/orient-todo-order.test.js tests/orient.test.js
```

6. Write the opening rule's line. In `skills/fankeel/SKILL.md`, replace:

```md
that block each time, so what is waiting is on screen whether or not it is
offered. Picking the patrol starts a task with `--route "survey,plan,build,verify,land"` — fixed, so the patrol goes from its survey straight on to building. `survey`'s own skill and
```

   with this, in `skills/fankeel/SKILL.md`（第 384 行 `offered.` 之後原有的句子原封保留）:

```md
that block each time, so what is waiting is on screen whether or not it is
offered. The block ends on `every entry, by heading:` — each entry under Needs a
decision, Blocked and Watch, and Ready too when the TODO is a file, one line
each — and it is shown with the rest of `orient`'s output, before the question. Picking the patrol starts a task with `--route "survey,plan,build,verify,land"` — fixed, so the patrol goes from its survey straight on to building. `survey`'s own skill and
```

7. Run the skill tests that read this file.

```
node --test tests/skills.test.js tests/todo-skill-wording-a.test.js tests/stages.test.js
```

8. Stage the new test and commit: `feat(orient): todo: block ends on every entry by heading (patrol 11-13)`.

```
git add tests/orient-todo-groups.test.js
```

   這一項是使用者在盤點中途加入的範圍，沒有 TODO 條目可關。

## Coverage

| promise | task |
|---|---|
| 加入範圍（使用者在盤點中途要求，不另開 TODO 條目）：以後 `/fankeel` 開場問「哪個任務」之前，先把 TODO 條目分組列在畫面上。 | Task 2 |
| 現在 `lib/stages.js:160` 只要求「Run orient, show its output」，而 `scripts/orient.js:535` 的 Needs a decision 只印最新三筆、Blocked 與 Watch 只印時機不印條目 | Task 2 — 由 orient 的輸出補齊，`lib/stages.js` 不改 |
| ledger-1 brief prefix 印到別組內容 — 讀 `scripts/ledger.js:489`，`prefix()` 讀 plan 但 context 取最新的 active task，疑似來源，沒有回歸測試 — do now（先重現） | Task 1 |
| ledger-1 完成條件：兩份不同計畫先後跑 brief --group --prefix，各自印自己的內容，並有一條測試在取錯時變紅。 | Task 1 |
