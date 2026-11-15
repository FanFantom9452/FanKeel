---
status: design-intent
last_verified: 2026-11-16
---

# 計畫的 Delete 項目 Implementation Plan

**Goal:** 計畫的 `**Files:**` 能寫 `- Delete: \`<path>\``，`deletesOf(planText)` 讀出整份計畫要刪的檔，`conflict()` 與每個讀「寫入的檔」的地方都把 Delete 與 Modify 同等看待。
**Architecture:** Task 1 動 `lib/plantasks.js` 的解析器：`ENTRY` 多認一種 `Delete`，`parsePlan` 的 task 多一個 `delete: string[]`（路徑先轉正斜線、去開頭 `./`），新匯出 `deletesOf`；`conflict()` 用 `modify` 加 `delete` 當「寫入」的檔；`skills/fankeel-plan/SKILL.md` 與 `agents/fankeel-planner.md` 說明第四種項目。Task 2 把 `conflict()` 以外仍只讀 `modify` 的地方補上 `delete`：`lib/detail.js` `sharedOf`、`scripts/ledger.js` `serialCause` 與 undeclared 清單、`lib/plantasks.js` 的 `lint`、`surfaces`、`sharedFileFindings`。D 組（交棒題）與 H 組（模擬）透過 `## 共用介面` 的 `deletesOf` 使用它。
**Tech Stack:** Node >=22.13，`node:test`、`node:assert/strict`，無相依套件。
**Spec:** [2026-11-16-away-stuck-design.md](2026-11-16-away-stuck-design.md)
**Planned at:** f0d5061e9

## Global Constraints

- Node `>=22.13`（`package.json` `engines.node`）；`package.json` 沒有 `dependencies`，也不得新增。
- `lib/` 不 require `scripts/` 或 `hooks/`（CONTRIBUTING.md「Core logic」一列）。
- 每個匯出的名字都要有 importer，測試算 importer（`tests/source.test.js:141-144`）；新檔要先 `git add` 才會被 `tests/source.test.js` 看到（CONTRIBUTING.md「Tests」一列）。
- 測試以 `node --test` 執行（`package.json` `scripts.test`）。
- 檔頭 `'use strict';`，4 格縮排，與 `lib/plantasks.js`、`tests/plantasks-literal.test.js` 相同。
- `skills/`、`agents/` 的文字照該檔現有的英文散文風格寫（`skills/fankeel-plan/SKILL.md`、`agents/fankeel-planner.md`）。
- `deletesOf` 的形狀照索引 `## 共用介面` 一字不改：`deletesOf(planText: string) → string[]`，去重、反斜線轉正斜線、去開頭 `./`，依首次出現排序，沒有就 `[]`。
- 既有的輸出字句不改（`tests/plantasks.test.js:387` 斷言 `which no task modifies or tests`，`tests/plantasks-shared-files.test.js:26,43` 斷言 `is written by Tasks`，`tests/ledger.test.js:234` 斷言 `No Files block, so serialised against everything`）；只改哪些 task 算進去。

## Risks

- 手寫的 task 物件沒有 `delete` 欄位（`tests/detail-tasks.test.js`、`scripts/ledger.js` 都可能自己組 task）— Task 1、Task 2 — `conflict()`、`sharedOf`、`serialCause`、`surfaces`、`sharedFileFindings` 一律讀 `t.delete || []`；Task 1 步驟 5 與 Task 2 步驟 4 先跑列出的既有測試確認仍綠。
- `worktreeExempt`（`lib/plantasks.js:288`）不納入 `delete`：worktree 模式下一個 task 刪、另一個改同一檔仍算 `files` 衝突，故意保守（merge 時是 modify/delete 衝突）— Task 1 — 不改 `worktreeExempt`，測試不涵蓋 worktree。
- 只有 Delete、沒有 Modify 的 task 以前是 `undeclared`，現在算有宣告 — Task 1、Task 2 — 測試 `a task that only deletes is declared` 與 `groups does not list a delete-only task as having no Files block` 釘住這個行為。
- Task 2 依 Task 1 的 `delete` 欄位，且兩者都改 `lib/plantasks.js` — Task 2 — Task 2 的替換以原文字定位，不以行號，因為 Task 1 已讓行號移動；開工前先確認 `parsePlan(...).tasks[0].delete` 存在。

## Task 1: Delete 項目、deletesOf 與 conflict

**Files:**
- Modify: `lib/plantasks.js` — `ENTRY` 認得 `Delete`；`parsePlan` 收 `delete`；新增 `deletePath`、`deletesOf`；`conflict()` 以 modify+delete 為寫入；匯出 `deletesOf`
- Modify: `skills/fankeel-plan/SKILL.md` — Files 段改為四種項目，多一段說明 `Delete:`
- Modify: `agents/fankeel-planner.md` — `owns` 那句加上 `Delete:`
- Test: `tests/plantasks-delete.test.js`
- Read: `tests/plantasks-literal.test.js` — 測試檔的寫法照它

**Interfaces:**
- Consumes: none
- Produces: `deletesOf(planText: string) → string[]`；`parsePlan` 每個 task 多 `delete: string[]`

**Dispatch:** implementer, opus

1. Write the failing test. Create `tests/plantasks-delete.test.js`:

In `tests/plantasks-delete.test.js`, the whole file:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { parsePlan, parseTasks, conflict, deletesOf } = require('../lib/plantasks.js');

const task = (n, files) => [
    '## Task ' + n + ': t' + n, '',
    '**Files:**', ...files, '',
    '**Interfaces:**', '- Consumes: none', '- Produces: none', '',
].join('\n');

test('deletesOf reads every Delete: under a Files block, normalised and deduplicated', () => {
    const plan = [
        '# P', '',
        task(1, ['- Modify: `lib/x.js`', '- Delete: `a/b.js` — the old one']),
        task(2, ['- Modify: `lib/y.js`', '- Delete: `.\\a\\c.js`', '- Delete: `./a/b.js`']),
    ].join('\n');
    assert.deepEqual(deletesOf(plan), ['a/b.js', 'a/c.js']);
});

test('a Delete: outside a Files block or inside a fence is not read', () => {
    const plan = [
        task(1, ['- Modify: `lib/x.js`']),
        'Prose quoting the format:', '',
        '- Delete: `prose/no.js`', '',
        '```markdown', '**Files:**', '- Delete: `fenced/no.js`', '```', '',
    ].join('\n');
    assert.deepEqual(deletesOf(plan), []);
    assert.deepEqual(deletesOf(''), []);
});

test('parsePlan gives every task a delete list', () => {
    const { tasks } = parsePlan(task(1, ['- Modify: `lib/x.js`', '- Delete: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`']));
    assert.deepEqual(tasks[0].delete, ['a/b.js']);
    assert.deepEqual(tasks[1].delete, []);
    assert.deepEqual(tasks[0].modify, ['lib/x.js']);
});

test('two tasks that both touch a/b.js conflict, whichever verb each uses', () => {
    const [mod, del] = parseTasks(task(1, ['- Modify: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(mod, del), 'files');
    assert.equal(conflict(del, mod), 'files');
    const [d1, d2] = parseTasks(task(1, ['- Modify: `lib/x.js`', '- Delete: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(d1, d2), 'files');
    const [t1, d3] = parseTasks(task(1, ['- Modify: `lib/x.js`', '- Test: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(t1, d3), 'files');
});

test('a Read: of a file a neighbour deletes serialises the pair', () => {
    const [r, d] = parseTasks(task(1, ['- Modify: `lib/x.js`', '- Read: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(r, d), 'read');
});

test('a task that only deletes is declared, and disjoint ones still run at once', () => {
    const [d, m] = parseTasks(task(1, ['- Delete: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`']));
    assert.equal(conflict(d, m), null);
    const [e] = parseTasks(task(1, ['- Read: `a/b.js`']));
    assert.equal(conflict(e, m), 'undeclared');
});

test('a hand-built task with no delete field still compares', () => {
    const a = { modify: ['lib/x.js'], test: [], read: [], consumes: [], produces: [] };
    const b = { modify: ['lib/y.js'], test: [], read: [], consumes: [], produces: [] };
    assert.equal(conflict(a, b), null);
});
```

2. Run it and watch it fail:

```
node --test tests/plantasks-delete.test.js
```

Expected: every test fails with `deletesOf is not a function` or a `delete` field that is `undefined`.

3. Write the minimal implementation in `lib/plantasks.js`.

In `lib/plantasks.js`, replace line 24 (`const ENTRY = ...`) with:

```js
const ENTRY = /^-\s*(Modify|Test|Read|Delete|Consumes|Produces):\s*(.*)$/;
```

In `lib/plantasks.js`, directly after the `ticked` function (ends at line 61), add:

```js
// A `Delete:` path the way the handover gate and `lib/guard.js` compare it:
// forward slashes and no leading `./`, so `.\a\b.js` and `a/b.js` are one
// file. Only Delete is normalised — a Modify path is matched by `barePath`
// against what the author wrote, and changing it would move every lint line.
const deletePath = (p) => String(p || '').replace(/\\/g, '/').replace(/^(\.\/)+/, '');
```

In `lib/plantasks.js` `parsePlan`, in the task literal on line 107, change `read: [],` to `read: [], delete: [],` so the line reads:

```js
            task = { n: Number(t[1]), name: t[2].trim(), line: n, modify: [], test: [], read: [], delete: [], consumes: [], produces: [], consumesText: [], producesText: [], interfaces: false, dispatch: null, dispatchNote: '', model: '', effort: '', flows: [], lines: [] };
```

In `lib/plantasks.js` `parsePlan`, replace lines 170-172 (`const inFiles = ...`, `const inInterfaces = ...` and `if (inFiles) task[key].push(...)`) with:

```js
        const inFiles = block === 'files' && (key === 'modify' || key === 'test' || key === 'read' || key === 'delete');
        const inInterfaces = block === 'interfaces' && (key === 'consumes' || key === 'produces');
        if (inFiles) task[key].push(...ticked(e[2], false).map((p) => (key === 'delete' ? deletePath(p) : p)));
```

In `lib/plantasks.js`, directly after `const parseTasks = (text) => parsePlan(text).tasks;` (line 184), add:

```js
// Every file the plan says it deletes, for the handover question to show once
// and the session record to keep (`preanswer.deletes`). Only a `Delete:` under
// a task's `**Files:**` counts — prose and fenced examples never reach
// `parsePlan`'s entries — and the first mention fixes the order.
function deletesOf(planText) {
    const out = [];
    for (const t of parseTasks(planText)) {
        for (const p of t.delete) if (p && !out.includes(p)) out.push(p);
    }
    return out;
}
```

In `lib/plantasks.js` `conflict()`, replace the body from `if (!a.modify.length || !b.modify.length) return 'undeclared';` through `const owned = (t) => [...t.modify, ...t.test].map(barePath);` (lines 204-215) with:

```js
    // A file deleted is a file written: two tasks touching one path are a pair
    // whatever the verb. A hand-built task (tests, `scripts/ledger.js`) may
    // carry no `delete` at all.
    const writes = (t) => [...t.modify, ...(t.delete || [])];
    if (!writes(a).length || !writes(b).length) return 'undeclared';
    const skip = Array.isArray(exempt) ? exempt : [];
    const own = (list) => (list || []).map(barePath).filter((p) => !skip.includes(p));
    const files = [
        [own(writes(a)), own(writes(b))], [own(writes(a)), own(b.test)],
        [own(a.test), own(writes(b))], [own(a.test), own(b.test)],
    ];
    if (files.some(([x, y]) => shares(x, y))) return 'files';
    // A file being edited is not a file to read. A `Read:` of a neighbour's
    // `Modify:`, `Delete:` or `Test:` waits for that neighbour's commit; two
    // readers of one file do not conflict, because nothing moves under either.
    const owned = (t) => [...writes(t), ...t.test].map(barePath);
```

In `lib/plantasks.js`, the `module.exports` line (line 801), add `deletesOf` after `parseTasks`:

```js
module.exports = { parsePlan, parseTasks, deletesOf, conflict, groups, ready, proseConflicts, surfaces, missingInterfaces, fences, lint, filedPaths, requireConflicts, readSize, workflowScript, isName, EXEMPT, barePath, REVIEWER_MODEL, READ_CAP, FILE_CAP };
```

4. Write the skill and agent text.

In `skills/fankeel-plan/SKILL.md`, replace the line `Every task carries a **Files** block, in three kinds:` and the fenced block under it (lines 185-192); in `skills/fankeel-plan/SKILL.md`, lines 185-192 become:

````md
Every task carries a **Files** block, in four kinds:

```markdown
**Files:**
- Modify: `path` — what changes in it
- Read: `path` — what it depends on there, and does not change
- Test: `path`
- Delete: `path` — a file this task removes
```
````

In `skills/fankeel-plan/SKILL.md`, after the paragraph that ends `backticked token on the line is the path, as for the other two kinds.` (line 204), add a blank line and:

```md
`Delete:` lists the files the task removes, one path per line. `conflict()`
counts it as it counts `Modify:` — two tasks touching one file are a pair
whatever the verb — and `deletesOf` (`lib/plantasks.js`) collects every
`Delete:` in the plan for the handover question, which shows the list so the
user approves it once before leaving. A deletion the plan does not list is
refused after handover as it always was, and waits on the 收工清單.
```

In `agents/fankeel-planner.md`, replace lines 33-34 (`Your row's \`owns\` cell is the whole list of paths you may put under` and the line after it) with:

```md
Your row's `owns` cell is the whole list of paths you may put under
`Modify:`, `Test:` or `Delete:`; every other path is `Read:`. A name you take from
```

5. Run it and watch it pass, with the existing parser tests beside it:

```
node --test tests/plantasks-delete.test.js tests/plantasks.test.js tests/plantasks-literal.test.js tests/plantasks-levels.test.js tests/plantasks-ranged-paths.test.js tests/plantasks-shared-files.test.js
```

Expected: all pass; the new file's 7 tests among them.

6. Stage the new test file so `tests/source.test.js` sees `deletesOf`'s importer:

```
git add tests/plantasks-delete.test.js lib/plantasks.js skills/fankeel-plan/SKILL.md agents/fankeel-planner.md
```

Commit `feat: plan Delete: entries and deletesOf`.

## Task 2: 其餘讀「寫入的檔」的地方算進 Delete

**Files:**
- Modify: `lib/plantasks.js:440-830` — `surfaces` 到 `lint` 一段（Task 1 加的約 20 行已計入）；`lint` 的 `declared` 與 fence 的 `files` 加 `t.delete`；`surfaces` 的 `unsure` 與 `sharedFileFindings` 的 `writers` 算進 `delete`
- Modify: `lib/detail.js:390-420` — `sharedOf` 以 modify+delete 為寫入
- Modify: `scripts/ledger.js:110-310` — `serialCause` 的 `files`、`read` 兩段與 `groups` 的 `undeclared` 算進 `delete`
- Test: `tests/plantasks-delete.test.js` — 檔尾加本 task 的測試
- Read: `tests/ledger-lint.test.js` — 以子程序跑 `ledger.js groups` 的寫法（`:20-31`、`:332-345`）
- Read: `tests/tmp.js` — 測試用暫存目錄
- Read: `tests/plantasks.test.js` — `design()` 輔助函式的檔案表形狀（`:46-70`）

**Interfaces:**
- Consumes: Task 1 的 `parsePlan` task 欄位 `delete: string[]`
- Produces: none

**Dispatch:** implementer, opus

1. Write the failing test. Append to the end of `tests/plantasks-delete.test.js`:

In `tests/plantasks-delete.test.js`, append after the last test:

```js
// Task 2: every reader of "the files a task writes" besides conflict().
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { lint, surfaces } = require('../lib/plantasks.js');
const detail = require('../lib/detail.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const designWith = (files) => [
    '# A design', '', '## File table', '',
    '| file | change | dispatch |', '|---|---|---|',
    ...files.map((f) => '| `' + f + '` | something | implementer, sonnet |'), '',
].join('\n');

test('waitsOf names the deleted file a refused pair shares, for files and for read', () => {
    const plan = [
        task(1, ['- Modify: `lib/a.js`']),
        task(2, ['- Modify: `lib/b.js`', '- Delete: `lib/a.js`']),
        task(3, ['- Modify: `lib/c.js`', '- Read: `lib/d.js`']),
        task(4, ['- Delete: `lib/d.js`']),
    ].join('\n');
    assert.deepEqual(detail.waitsOf(parseTasks(plan)), [
        [],
        [{ n: 1, kind: 'files', file: 'lib/a.js' }],
        [],
        [{ n: 3, kind: 'read', file: 'lib/d.js' }],
    ]);
});

test('lint counts a design file a task only deletes, and a fence naming a deleted file', () => {
    const plan = task(1, [
        '- Modify: `lib/a.js`', '- Delete: `old/x.js`',
    ]) + '\nIn `old/x.js`, the block that goes:\n\n```js\nx\n```\n';
    const out = lint(plan, designWith(['lib/a.js', 'old/x.js']));
    assert.equal(out.filter((l) => /old\/x\.js/.test(l)).length, 0, out.join('\n'));
});

test('a delete-only task is no reason to keep a group off workflow, and a deleted file counts as written', () => {
    const three = [
        task(1, ['- Delete: `old/x.js`']),
        task(2, ['- Modify: `lib/b.js`']),
        task(3, ['- Modify: `lib/c.js`']),
    ].join('\n');
    assert.deepEqual(surfaces(three).map((g) => g.surface), ['workflow']);
    const shared = [
        task(1, ['- Modify: `lib/a.js`']),
        task(2, ['- Modify: `lib/b.js`', '- Delete: `lib/a.js`']),
        task(3, ['- Modify: `lib/c.js`', '- Delete: `lib/a.js`']),
    ].join('\n');
    assert.ok(lint(shared, designWith([])).some((l) => /^`lib\/a\.js` is written by Tasks 1, 2, 3 /.test(l)));
});

test('groups does not list a delete-only task as having no Files block, and names the deleted file it shares', () => {
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-delete-cfg-');
    delete process.env.CLAUDE_PROJECT_DIR;
    const dir = tmp('fankeel-delete-');
    const plan = path.join(dir, 'plan.md');
    fs.writeFileSync(plan, [
        task(1, ['- Modify: `lib/a.js`']),
        task(2, ['- Delete: `lib/a.js`']),
    ].join('\n'));
    const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
    assert.match(out, /2 groups over 2 tasks/);
    assert.match(out, /Shared by consecutive tasks: lib\/a\.js/);
    assert.doesNotMatch(out, /No Files block/);
});
```

2. Run it and watch it fail:

```
node --test tests/plantasks-delete.test.js
```

Expected: the four new tests fail — `waitsOf` gives `file: null` for task 2 and task 4; lint prints `design file table names old/x.js, which no task modifies or tests` and `` `old/x.js` is named but not in its Files block``; `surfaces` gives `agents`; no `is written by` line; `groups` prints `No Files block, so serialised against everything: 2` and no `Shared by` line. Task 1's seven still pass.

3. Write the minimal implementation.

In `lib/plantasks.js` `surfaces`, replace `for (const t of tasks) if (!t.modify.length) unsure.add(t.n);` with:

```js
    for (const t of tasks) if (!t.modify.length && !(t.delete || []).length) unsure.add(t.n);
```

In `lib/plantasks.js` `sharedFileFindings`, replace `for (const p of new Set([...t.modify, ...t.test].map(barePath))) {` with:

```js
        for (const p of new Set([...t.modify, ...(t.delete || []), ...t.test].map(barePath))) {
```

In `lib/plantasks.js` `lint`, replace `const declared = new Set(tasks.flatMap((t) => [...t.modify, ...t.test].map(barePath)));` with:

```js
    // A design file a task deletes is a file the plan handles, as one it modifies is.
    const declared = new Set(tasks.flatMap((t) => [...t.modify, ...t.test, ...t.delete].map(barePath)));
```

In `lib/plantasks.js` `lint`, replace `const files = [...t.modify, ...t.test, ...t.read].map(barePath);` with:

```js
        const files = [...t.modify, ...t.test, ...t.read, ...t.delete].map(barePath);
```

In `lib/detail.js` `sharedOf`, replace the function (lines 406-418) with:

```js
function sharedOf(a, b, kind) {
    // A `Delete:` is a write, as `plantasks.conflict` counts it; a hand-built
    // task may carry no `delete` at all.
    const writes = (t) => [...t.modify, ...(t.delete || [])];
    if (kind === 'files') {
        for (const [x, y] of [[writes(a), writes(b)], [writes(a), b.test], [a.test, writes(b)], [a.test, b.test]]) {
            const hit = firstShared(x, y, barePath);
            if (hit) return hit;
        }
        return null;
    }
    const owned = (t) => [...writes(t), ...t.test];
    if (kind === 'read') return firstShared(a.read, owned(b), barePath) || firstShared(b.read, owned(a), barePath);
    if (kind === 'interface') return firstShared(a.consumes, b.produces) || firstShared(b.consumes, a.produces);
    return null;
}
```

In `scripts/ledger.js` `serialCause`, replace the `files` and `read` branches (lines 122-129) with:

```js
        // A `Delete:` is a write, as `plantasks.conflict` counts it.
        const writes = (t) => [...t.modify, ...(t.delete || []), ...t.test];
        if (reason === 'files') {
            const owned = writes(b);
            for (const p of writes(a)) if (owned.includes(p)) shared.add(p);
        }
        if (reason === 'read') {
            for (const p of a.read || []) if (writes(b).includes(p)) shared.add(p);
            for (const p of b.read || []) if (writes(a).includes(p)) shared.add(p);
        }
```

In `scripts/ledger.js`, replace line 302 (`const undeclared = tasks.filter((t) => !t.modify.length).map((t) => t.n);`) with:

```js
    const undeclared = tasks.filter((t) => !t.modify.length && !(t.delete || []).length).map((t) => t.n);
```

4. Run it and watch it pass, with the suites these three files already have:

```
node --test tests/plantasks-delete.test.js tests/plantasks.test.js tests/plantasks-shared-files.test.js tests/detail-tasks.test.js tests/ledger.test.js tests/ledger-lint.test.js
```

Expected: all pass; the new file's 11 tests among them.

5. Commit:

```
git add tests/plantasks-delete.test.js lib/plantasks.js lib/detail.js scripts/ledger.js
```

Commit `fix: Delete: entries count as writes in lint, groups and the plan tab`.

## Coverage

| promise | task |
|---|---|
| 計畫 `**Files:**` 多一種項目 `- Delete: \`<path>\``，`lib/plantasks.js` 的 `ENTRY` 認得它；新增 `deletesOf(planText)` 回傳整份計畫所有 Delete 路徑（去重、正斜線、相對 repo 根）。 | Task 1 |
| Delete 路徑算進該 task 的檔案（`conflict()` 判斷平行時與 Modify 同等）。 | Task 1; Task 2 for `sharedOf`, `serialCause`, `groups`' undeclared list, `lint`, `surfaces`, `sharedFileFindings` |
| `skills/fankeel-plan/SKILL.md` 說明：任務要刪的檔寫成 `Delete:`；沒寫的刪除在交棒後照舊被拒並排隊。 | Task 1 |
| `tests/plantasks.test.js`（或現有的 plan 測試）：`- Delete: \`a/b.js\`` 被 `deletesOf` 讀到，並讓兩個都碰 `a/b.js` 的 task 判為衝突。 | Task 1 — in `tests/plantasks-delete.test.js`, per the index |
