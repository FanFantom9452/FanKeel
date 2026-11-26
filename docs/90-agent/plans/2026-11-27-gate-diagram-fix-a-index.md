---
status: design-intent
task: task-20261126T160536
date: 2026-11-27
---

# gate 關卡圖修正 A：plan index 讀得到 Implementation Plan

**Goal:** plan index 不再被同名的新任務覆蓋，且 `parseIndex` 讀得出每組的整格組名、`depends on` 組代號與 `build order:` 批次，lint 抓得到指向不存在組的依賴。
**Architecture:** `lib/planindex.js` 的 `parseIndex` 多回傳 `name`、`dependsOn`、`buildOrder`，`lintIndex` 多一條 `group <X> depends on unknown <Y>`，規則文字（index 命名、兩條新 lint 行）同一個 task 寫進 skills/fankeel-plan/SKILL.md 與 agents/fankeel-planner.md。`scripts/ledger.js lint` 在 index 的 frontmatter `task:` 不是執行 lint 的 session 的任務時，印一行指向下一個空號並 exit 1。
**Tech Stack:** Node ≥ 22.13（package.json `engines`），`node:test`＋`node:assert/strict`，無外部相依。
**Spec:** [2026-11-27-gate-diagram-fix-design.md](2026-11-27-gate-diagram-fix-design.md)
**Planned at:** b72c389e0

## Global Constraints

- Node `>=22.13`（package.json:8）；package.json 沒有任何 dependencies，不得新增。
- `'use strict';` 開頭，`lib/planindex.js` 與 `scripts/ledger.js` 用 4 空格縮排（照現有檔案）。
- `lib/*.js` 是純函式，不得 require `scripts/` 或 `hooks/`（CONTRIBUTING.md:20）；`lib/planindex.js` 檔頭寫明「Pure: the caller hands in how a group plan is read」，新函式不讀檔。
- `scripts/*.js` 是 `lib/` 的薄包裝（CONTRIBUTING.md:21）。`scripts/ledger.js` 的旗標必須在動詞之前，旗標不在該動詞的 `VERB_FLAGS` 清單就被拒（scripts/ledger.js:74-78）——新旗標要同時加進 `STRING_FLAGS` 與 `VERB_FLAGS.lint`。
- 測試用 `node:test`，暫存目錄一律取自 `tests/tmp.js`。新測試檔要先 `git add` 才會被 `tests/source.test.js` 看見；每個匯出名都要有 importer（CONTRIBUTING.md:24）——本組不新增匯出。
- `TASK_CAP = 3`、`LINE_CAP = 800`（lib/planindex.js:13-14）不變。
- 必須維持綠燈、但本組不改的測試：`tests/planindex.test.js`（:85、:91 對 fixture 斷言 `lintIndex(...)` 為 `[]`；:165-174 斷言 SKILL.md 逐字含四條既有 lint 句子與兩個表頭、planner 含 `` `owns` `` 與 `## 共用介面`）、`tests/ledger-lint.test.js`。
- 版本號只由 `scripts/version.js` 改（CONTRIBUTING.md:29）；不手改 SKILL.md frontmatter 的 `version:`。
- implementer 只跑自己的測試檔，從不跑全套；不 commit。

## Risks

- 舊 fixture 的 `depends on` 欄寫了說明文字（如 `I（真 station 上抓得到 `flows.json` 要等 E；…）`、`none（兩個 user 任務放組內最後）`），新 lint 行可能讓 tests/planindex.test.js:85、:91 的 `deepEqual(..., [])` 變紅 — Task 1 — `dependsOf` 先拿掉反引號片段與全形／半形括號內文，只留 `^[A-Z][A-Z0-9]*$` 的代號；Task 1 的測試直接對三份 fixture 斷言沒有 `depends on unknown`，並重跑 tests/planindex.test.js。
- 執行測試的 Claude session 的 `CLAUDE_CODE_SESSION_ID` 會傳到子行程，讓 lint 以真 session 的任務判斷 — Task 2 — 測試的子行程 env 把 `CLAUDE_CODE_SESSION_ID` 設成 `''`、`CLAUDE_PROJECT_DIR` 設成 `''`。
- design 寫的輸出是 `lint: index …` 與 `lint: group <X> depends on unknown <Y>`；現有 index lint 的輸出是 `fankeel ledger — lint: <n> findings` 下一行一條 — Task 1、Task 2 — index 歸屬是在其他檢查之前的單行拒絕 `fankeel ledger — lint: index <path> belongs to <task>, use <next>`（逐字含 `lint: index …`）；未知依賴是一般 finding `group <X> depends on unknown <Y>`，印在 `fankeel ledger — lint: <n> findings` 之下，exit 1。
- 一個 session 刻意 lint 別的任務的 index（例如 audit 回看）會 exit 1 — Task 2 — 這是 design §1 要的行為；沒有 `--session` 且環境不指名 session 時不檢查。
- SKILL.md 改段落時把既有四條 lint 句子改了字，tests/planindex.test.js:165-171 變紅 — Task 1 — 第 7 步的替換文字保留那四行原樣，第 9 步重跑 tests/planindex.test.js。

## Task 1: parseIndex 讀出組名、依賴與 build order，lint 抓未知依賴，規則寫進 skill 與 planner

**Files:**
- Modify: `lib/planindex.js` — 新增 `dependsOf`、`buildOrderOf`；`parseIndex` 每組多 `name`、`dependsOn`，整體多 `buildOrder`；`lintIndex` 多一條 `group <X> depends on unknown <Y>`
- Modify: `skills/fankeel-plan/SKILL.md` — index 命名規則、兩條新 lint 行、`build order:` 的讀法
- Modify: `agents/fankeel-planner.md` — index 命名規則一段
- Read: `lib/plantasks.js` — `barePath`、`parsePlan` 照舊使用，不改
- Read: `tests/fixtures/planindex/handover-resplit-index.md` — 中文 `build order:` 行與 `A1`…`C` 組代號
- Read: `tests/fixtures/planindex/2026-11-11-plan-handover-index.md` — 舊格式 `depends on` 欄帶括號說明
- Read: `tests/fixtures/planindex/2026-11-12-todo-batch-index.md` — `depends on` 欄帶括號與反引號說明
- Read: `tests/planindex.test.js` — 既有斷言必須維持綠燈
- Test: `tests/planindex-fields.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `parseIndex(text: string) → { groups, shared, buildOrder }` — 每個 `groups[i]` 為 `{ group: string, name: string, plan: string, owns: string[], est: number, dependsOn: string[] }`；`name` 是 `group` 欄整格；`dependsOn` 是 `depends on` 欄以逗號、`、` 或空白切開的組代號，`none`／`—`／空格為 `[]`；`buildOrder: string[][]` 從 `build order:` 行讀出依序批次，沒有該行為 `[]`；`shared` 照舊是 `Set<string>`。
- Produces: `lintIndex(text, read) → string[]` 多一種行 `group <X> depends on unknown <Y>`。

**Dispatch:** implementer, opus — the plan carries the code; transcription plus tests.

1. Write the failing test. 建立 `tests/planindex-fields.test.js`：

In `tests/planindex-fields.test.js`, the whole file:

```js
'use strict';

// 2026-11-27-gate-diagram-fix-design.md §1, §2: parseIndex reads each group's
// whole name, its `depends on` codes and the index's build order, lint names
// a dependency on a group the table does not have, and the plan skill and the
// planner state the index naming rule and both new lint lines.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { parseIndex, lintIndex } = require('../lib/planindex.js');

const REPO = path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures', 'planindex');
const fixture = (name) => fs.readFileSync(path.join(FIX, name), 'utf8');

const HEAD = '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |';
const index = (rows, order) => [
    '## Groups', '', HEAD, '|---|---|---|---|---|---|---|',
    ...rows.map((r) => '| ' + r.name + ' | [' + r.code + '.md](' + r.code + '.md) | §1 | `lib/' + r.code.toLowerCase() + '.js` | 100 | none | ' + r.deps + ' |'),
    '',
    ...(order === undefined ? [] : ['build order: ' + order, '']),
].join('\n');

test('name is the whole group cell, and group is still its first word', () => {
    const { groups } = parseIndex(index([{ code: 'E1', name: 'E1 Web Push 程式庫', deps: 'none' }]));
    assert.equal(groups[0].group, 'E1');
    assert.equal(groups[0].name, 'E1 Web Push 程式庫');
});

test('depends on: none, a dash and an empty cell are [], codes split on commas, 、 and spaces', () => {
    const { groups } = parseIndex(index([
        { code: 'A', name: 'A a', deps: 'none' },
        { code: 'B', name: 'B b', deps: '—' },
        { code: 'C', name: 'C c', deps: 'A, B' },
        { code: 'D', name: 'D d', deps: 'A、B C' },
        { code: 'E', name: 'E e', deps: '' },
    ]));
    assert.deepEqual(groups.map((g) => g.dependsOn), [[], [], ['A', 'B'], ['A', 'B', 'C'], []]);
});

test('an older index explaining a wait in parentheses keeps only the codes', () => {
    const { groups } = parseIndex(index([
        { code: 'A', name: 'A a', deps: 'none（兩個 user 任務放組內最後）' },
        { code: 'G', name: 'G g', deps: 'F（只讀共用介面表的 `tables` 形狀；可與 F 並行）' },
        { code: 'K', name: 'K k', deps: 'I (the real station waits on E)' },
        { code: 'H', name: 'H h', deps: 'F、G 與 E' },
    ]));
    assert.deepEqual(groups.map((g) => g.dependsOn), [[], ['F'], ['I'], ['F', 'G', 'E']]);
});

test('an index with no depends on column reads every dependsOn as []', () => {
    const text = '| group | plan file | owns |\n|---|---|---|\n| A a | [a.md](a.md) | `lib/a.js` |\n';
    assert.deepEqual(parseIndex(text).groups.map((g) => g.dependsOn), [[]]);
});

test('buildOrder reads the build order line as batches, in order; no line is []', () => {
    const rows = ['A', 'B', 'C', 'D', 'I'].map((c) => ({ code: c, name: c + ' x', deps: 'none' }));
    assert.deepEqual(parseIndex(index(rows, 'A, C, D at once; then B; I last.')).buildOrder, [['A', 'C', 'D'], ['B'], ['I']]);
    assert.deepEqual(parseIndex(index(rows)).buildOrder, []);
});

test('this design\'s own index reads as its 共用介面 row states', () => {
    const text = [
        '## Groups', '', HEAD, '|---|---|---|---|---|---|---|',
        '| A plan index 讀得到 | [a.md](a.md) | §1, §2 | `lib/planindex.js` | 420 | `parseIndex` | none |',
        '| B 折行與接線 | [b.md](b.md) | §3 | `lib/chartroom/geometry/layout.js` | 360 | none | none |',
        '| C 自動生成關卡圖 | [c.md](c.md) | §4 | `lib/gateboard.js` | 650 | none | A, D |',
        '| D 流程圖與短句 | [d.md](d.md) | §4, §5 | `lib/gateflow.js` | 520 | `flowBoard` | none |',
        '', 'build order: A, B, D at once; then C.', '',
    ].join('\n');
    const { groups, buildOrder } = parseIndex(text);
    assert.deepEqual(groups.map((g) => [g.group, g.name, g.dependsOn]), [
        ['A', 'A plan index 讀得到', []],
        ['B', 'B 折行與接線', []],
        ['C', 'C 自動生成關卡圖', ['A', 'D']],
        ['D', 'D 流程圖與短句', []],
    ]);
    assert.deepEqual(buildOrder, [['A', 'B', 'D'], ['C']]);
});

test('a Chinese build order line: a group written after 等 starts its own batch', () => {
    assert.deepEqual(parseIndex(fixture('handover-resplit-index.md')).buildOrder, [['A1', 'A3', 'B'], ['A4'], ['A2', 'A5'], ['C']]);
});

test('a build order line inside a fence is not the index\'s', () => {
    const rows = [{ code: 'A', name: 'A a', deps: 'none' }];
    const text = index(rows) + '\n```md\nbuild order: A at once.\n```\n';
    assert.deepEqual(parseIndex(text).buildOrder, []);
});

test('a depends on naming a group the table does not have is one lint line', () => {
    const text = index([
        { code: 'A', name: 'A a', deps: 'none' },
        { code: 'B', name: 'B b', deps: 'A, Z' },
    ]);
    assert.deepEqual(lintIndex(text, () => null), ['group B depends on unknown Z']);
});

test('the older fixtures depend only on groups they have', () => {
    for (const name of ['2026-11-11-plan-handover-index.md', 'handover-resplit-index.md', '2026-11-12-todo-batch-index.md']) {
        const out = lintIndex(fixture(name), () => null);
        assert.deepEqual(out.filter((l) => / depends on unknown /.test(l)), [], name);
    }
});

test('the plan skill and the planner state the index rule and both lint lines', () => {
    const flat = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8').replace(/\s+/g, ' ');
    const skill = flat('skills/fankeel-plan/SKILL.md');
    const planner = flat('agents/fankeel-planner.md');
    for (const s of ['`<stem>-2-index.md`', '`lint: index <path> belongs to <task>, use <next>`', '`group <X> depends on unknown <Y>`', '`--session <id>`']) {
        assert.ok(skill.includes(s), s);
    }
    for (const s of ['`<stem>-2-index.md`', '`lint: index <path> belongs to <task>, use <next>`']) {
        assert.ok(planner.includes(s), s);
    }
});
```

2. Run it and watch it fail:

```sh
node --test tests/planindex-fields.test.js
```

預期：`name`、`dependsOn`、`buildOrder` 都是 `undefined`，未知依賴那條回 `[]`，文件那條缺字串。

3. Write the minimal implementation. 在 `col` 定義（lib/planindex.js:56）之後加兩個函式：

In `lib/planindex.js`, after `const col = (head, ...names) => …;`, add:

```js
// A `depends on` cell's group codes. An older index explains a wait in the
// same cell — inside parentheses, or with a backticked path — so those are
// dropped first; what is left splits on commas, 、 and spaces, and only a
// code-shaped word (`A`, `E1`) counts. `none`, `—` and an empty cell are [].
function dependsOf(cell) {
    return String(cell || '')
        .replace(/`[^`]*`/g, ' ')
        .replace(/（[^）]*）|\([^)]*\)/g, ' ')
        .split(/[\s,，、;；]+/)
        .filter((t) => /^[A-Z][A-Z0-9]*$/.test(t));
}

// A segment's groups up to the word saying it waits: `D 等 A` and
// `C after A` are the batch [D] and [C], not [D, A].
const WAITS = /等|\bwaits?\s+(?:for|on)\b|\bafter\b/i;

// The `build order:` line outside a fence, as batches in order: `;` or `；`
// ends one, a group already placed is not placed again, and only the codes
// the groups table has count (`A, C, D at once; then B; I last` is
// [[A, C, D], [B], [I]]). No line is [].
function buildOrderOf(text, codes) {
    const known = new Set(codes);
    let line = null;
    let fenceLen = 0;
    for (const raw of String(text || '').split(/\r?\n/)) {
        const l = raw.trim();
        const f = /^`{3,}/.exec(l);
        if (f && (!fenceLen || f[0].length >= fenceLen)) { fenceLen = fenceLen ? 0 : f[0].length; continue; }
        if (fenceLen) continue;
        const m = /^build order:\s*(.*)$/i.exec(l);
        if (m) { line = m[1]; break; }
    }
    if (line === null) return [];
    const placed = new Set();
    const out = [];
    for (const seg of line.split(/[;；]/)) {
        const head = seg.split(WAITS)[0];
        const batch = (head.match(/[A-Z][A-Z0-9]*/g) || []).filter((c) => known.has(c) && !placed.has(c));
        for (const c of batch) placed.add(c);
        if (batch.length) out.push(batch);
    }
    return out;
}
```

4. 把 `parseIndex`（lib/planindex.js:58-88）整個換成；同檔 `lintIndex` 裡，`owned by` 那組雙重迴圈（:197-203）結束之後、`const plans = new Map();` 之前，加未知依賴那段：

In `lib/planindex.js`, replace `function parseIndex(text) { … }` with:

```js
function parseIndex(text) {
    const groups = [];
    const shared = new Set();
    for (const t of tables(text)) {
        const g = col(t.head, 'group');
        const file = col(t.head, 'plan file');
        if (g !== -1 && file !== -1) {
            const owns = col(t.head, 'owns', 'files');
            const est = col(t.head, 'est. lines');
            const dep = col(t.head, 'depends on');
            for (const r of t.rows) {
                const link = /\]\(([^)]+)\)/.exec(r[file] || '');
                const name = String(r[g] || '').trim();
                groups.push({
                    group: name.split(/\s+/)[0],
                    name,
                    plan: link ? link[1] : (ticks(r[file])[0] || ''),
                    owns: owns === -1 ? [] : ticks(r[owns]).map(barePath).filter(isPath),
                    est: est === -1 ? 0 : Number((/\d[\d,]*/.exec(r[est] || '') || ['0'])[0].replace(/,/g, '')),
                    dependsOn: dep === -1 ? [] : dependsOf(r[dep]),
                });
            }
        } else if (t.heading === '共用介面') {
            const skip = [col(t.head, '產出組'), col(t.head, '使用組')];
            for (const r of t.rows) {
                r.forEach((c, i) => {
                    if (skip.includes(i)) return;
                    if (i === 0) shared.add(nameKey(c.replace(/`/g, '')));
                    for (const tok of ticks(c)) shared.add(nameKey(tok));
                });
            }
        }
    }
    return { groups, shared, buildOrder: buildOrderOf(text, groups.map((x) => x.group)) };
}
```

In `lib/planindex.js`, inside `lintIndex`, before `const plans = new Map();`, add:

```js
    // A wait on a group the table does not have: a typo, or a row cut away.
    const codes = new Set(groups.map((x) => x.group));
    for (const g of groups) {
        for (const d of g.dependsOn) {
            if (!codes.has(d)) out.push('group ' + g.group + ' depends on unknown ' + d);
        }
    }
```

5. 檔頭註解（lib/planindex.js:3-9）最後一句 `Pure: the caller hands in how a group plan is read.` 之前補一句：

In `lib/planindex.js`, in the opening comment, before `Pure: the caller hands in how a group plan is read.`, add:

```js
// Since 2026-11-27 (gate-diagram-fix §2) each group also carries its whole
// `name` and `dependsOn`, and the index its `buildOrder`, for lib/gateboard.js.
```

6. 在 `skills/fankeel-plan/SKILL.md` 的 index 形狀清單裡，`keys on the basename).` 那個 bullet（:74-77）之後加第三個 bullet：

In `skills/fankeel-plan/SKILL.md`, after the bullet ending `keys on the basename).`, add:

```md
- The index is this task's own. Before writing `<stem>-index.md`, when that
  file already exists and its frontmatter `task:` names another task, or it
  has no `task:` line, write `<stem>-2-index.md` instead — the smallest
  `<stem>-<n>` from 2 with no index on disk — and name the group plans from
  that stem. The index's frontmatter carries `task: task-<started>`.
```

7. 同檔，把 lint 句子那段（:85-89，從 `` `node <plugin>/scripts/ledger.js --plan <index> lint` checks the written `` 到 `` (`## Commands a hook stops`). ``）整段換成；前四條 lint 句子逐字不動：

In `skills/fankeel-plan/SKILL.md`, replace the paragraph beginning `` `node <plugin>/scripts/ledger.js --plan <index> lint` checks the written `` with:

```md
`node <plugin>/scripts/ledger.js --plan <index> lint` checks the written
group plans: `group <g>: <n> tasks > 3`;
`group <g>: est. <n> lines > 800` (the row's number or fence lines, the larger); `<path>: owned by <g1> and <g2>`;
`group <g>: <name> from group <g2> is not in 共用介面`;
`group <X> depends on unknown <Y>` (a `depends on` code no row has — the cell splits on commas, `、` and spaces, and `none`, `—`, backticked text and words in parentheses are no code);
`group <g>: Task <n> runs <command> — <why>; add **Blocked:** <kind> — …` (`## Commands a hook stops`).
Before any of them, an index whose frontmatter `task:` is not the task of the
session running lint — `--session <id>`, else the session the environment
names — stops it with one line and exit 1:
`lint: index <path> belongs to <task>, use <next>`, `<next>` the name the
rule above gives. The `build order:` line is read as batches: `;` or `；`
ends one, and a group written after `等`, `waits for` or `after` waits
rather than joins (`lib/planindex.js` `parseIndex`, `buildOrder`).
```

8. 在 `agents/fankeel-planner.md` 的 `## Writing` 段落，`not in a fourth task.` 那句之後加一段：

In `agents/fankeel-planner.md`, after the paragraph ending `notes file, not in a fourth task.`, add:

```md
The plan path you are given carries the index's stem. The session names an
index `<stem>-2-index.md` — the smallest free `<stem>-<n>` from 2 — when
`<stem>-index.md` already holds another task's `task:` or none
(skills/fankeel-plan/SKILL.md). When `ledger.js --plan <index> lint` prints
`lint: index <path> belongs to <task>, use <next>`, the index is not this
task's: write that line to the notes file and return, rather than writing
over another task's plans.
```

9. Run it and watch it pass, then the existing index tests:

```sh
node --test tests/planindex-fields.test.js
node --test tests/planindex.test.js
```

兩個都要 `ℹ fail 0`。若 tests/planindex.test.js:85 或 :91 多出 `depends on unknown`，先讀該 fixture 那一列的 `depends on` 格，修 `dependsOf` 的過濾而不是改 fixture（fixture 不屬本組）。

## Task 2: ledger.js lint 拒絕別的任務的 index

**Files:**
- Modify: `scripts/ledger.js` — `--session` 旗標給 `lint`；新增 `sessionTask`、`indexTask`、`nextIndex`；index lint 前先比對 frontmatter `task:`
- Read: `lib/live.js` — `envSession(configDir, env) → string | null`（lib/live.js:190-198）
- Read: `lib/handoff.js` — `dirFor(root, data) → string | null`（lib/handoff.js:85-91，已匯出於 :1503）
- Read: `lib/registry.js` — `readSession(root, id)`、`writeSession(root, id, data)`、`resolveRoot`
- Read: `lib/profile.js` — `configDirOf`（lib/profile.js:220，已匯出）
- Read: `lib/tracked.js` — `posix(p)`，ledger.js 已 require
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/ledger-index-owner.test.js`

**Interfaces:**
- Consumes: nothing. 呼叫的都是既有匯出（見 Read 各行）；`scripts/ledger.js` 照舊 require `lib/planindex.js` 的 `isIndex`、`lintIndex`，簽名不變。
- Produces: `node scripts/ledger.js --plan <index> [--session <id>] lint` — index 的 frontmatter `task:` 存在、執行者的任務可知且兩者不同時，印 `fankeel ledger — lint: index <path> belongs to <task>, use <next>` 並 exit 1；`<path>` 是 `--plan` 的值（posix），`<next>` 是同目錄下最小的空號 `<stem>-<n>-index.md`（n 從 2 起）。

**Dispatch:** implementer, opus — the plan carries the code; transcription plus tests.

1. Write the failing test. 建立 `tests/ledger-index-owner.test.js`：

In `tests/ledger-index-owner.test.js`, the whole file:

```js
'use strict';

// 2026-11-27-gate-diagram-fix-design.md §1: an index another task wrote is not
// written over. ledger.js lint names the task it belongs to and the next free
// name.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const SID = 'aaaaaaaa-0000-4000-8000-000000000127';
const MINE = 'task-20261127T010203';
const OTHER = 'task-20261126T085711';
const TABLE = [
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
    '|---|---|---|---|---|---|---|',
    '| A a | [x-a.md](x-a.md) | §1 | `lib/a.js` | 100 | none | none |',
].join('\n');

function setup() {
    const dir = tmp('fankeel-index-owner-');
    registry.writeSession(dir, SID, { task: 't', stage: 'plan', route: ['plan', 'build'], active: true, started: '2026-11-27T01:02:03.000Z' });
    fs.mkdirSync(path.join(dir, 'docs', 'plans'), { recursive: true });
    return dir;
}

function write(dir, name, task) {
    const front = task === undefined ? '' : '---\nstatus: design-intent\ntask: ' + task + '\n---\n\n';
    fs.writeFileSync(path.join(dir, 'docs', 'plans', name), front + '# x — index\n\n' + TABLE + '\n');
}

// The running session's id is cleared, so only --session names one.
function run(dir, args) {
    const env = { ...process.env, CLAUDE_CODE_SESSION_ID: '', CLAUDE_PROJECT_DIR: '' };
    try {
        return { code: 0, out: execFileSync(process.execPath, [SCRIPT, '--root', dir, ...args], { cwd: dir, env, encoding: 'utf8', stdio: 'pipe' }) };
    } catch (e) {
        return { code: e.status, out: String(e.stdout) };
    }
}
const lint = (dir, name, session) => run(dir, ['--plan', 'docs/plans/' + name, ...(session ? ['--session', session] : []), 'lint']);

test('an index another task holds stops lint with the next free name', () => {
    const dir = setup();
    write(dir, 'x-index.md', OTHER);
    const r = lint(dir, 'x-index.md', SID);
    assert.equal(r.code, 1, r.out);
    assert.equal(r.out.trim(), 'fankeel ledger — lint: index docs/plans/x-index.md belongs to ' + OTHER + ', use docs/plans/x-2-index.md');
});

test('the next free name skips a number already on disk, and counts from the unnumbered stem', () => {
    const dir = setup();
    write(dir, 'x-index.md', OTHER);
    write(dir, 'x-2-index.md', 'task-20261120T000000');
    assert.match(lint(dir, 'x-index.md', SID).out, /, use docs\/plans\/x-3-index\.md\n$/);
    assert.match(lint(dir, 'x-2-index.md', SID).out, /belongs to task-20261120T000000, use docs\/plans\/x-3-index\.md\n$/);
});

test('this task\'s own index lints as before', () => {
    const dir = setup();
    write(dir, 'x-index.md', MINE);
    const r = lint(dir, 'x-index.md', SID);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /lint: clean/);
});

test('an index with no task line, or a lint with no session, is not judged', () => {
    const dir = setup();
    write(dir, 'x-index.md');
    assert.match(lint(dir, 'x-index.md', SID).out, /lint: clean/);
    write(dir, 'y-index.md', OTHER);
    const r = lint(dir, 'y-index.md');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /lint: clean/);
});

test('--session belongs to lint alone', () => {
    const dir = setup();
    write(dir, 'x-index.md', MINE);
    const r = run(dir, ['--plan', 'docs/plans/x-index.md', '--session', SID, 'show']);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /refused: --session/);
});
```

2. Run it and watch it fail:

```sh
node --test tests/ledger-index-owner.test.js
```

預期：前兩條拿到 `lint takes --root, --plan; refused: --session.`（`--session` 尚未是 lint 的旗標）。

3. Write the minimal implementation. 在 `scripts/ledger.js` 的 require 區：

In `scripts/ledger.js`, replace `const { contextPath } = require('../lib/handoff.js');` with:

```js
const { contextPath, dirFor } = require('../lib/handoff.js');
const { envSession } = require('../lib/live.js');
```

4. 旗標表（scripts/ledger.js:66 與 :78）兩行整行換掉：

In `scripts/ledger.js`, replace the `STRING_FLAGS` line and the `VERB_FLAGS` line with:

```js
const STRING_FLAGS = { root: 'root', plan: 'plan', range: 'range', group: 'group', render: 'render', task: 'task', session: 'session' };
const VERB_FLAGS = { init: BASE_FLAGS.concat(['range']), complete: BASE_FLAGS.concat(['range', 'render']), fix: BASE_FLAGS.concat(['range', 'render', 'task']), brief: BASE_FLAGS.concat(['group', 'prefix']), ready: BASE_FLAGS.concat(['worktree']), workflow: BASE_FLAGS.concat(['group']), lint: BASE_FLAGS.concat(['session']) };
```

（兩行各自留在原位置：`STRING_FLAGS` 在 :66，`VERB_FLAGS` 在 :78，中間的 `VERBS` 與 `BASE_FLAGS` 不動。）

5. 在 `readPlan`（scripts/ledger.js:251-258）之後加三個函式：

In `scripts/ledger.js`, after `function readPlan(root, plan) { … }`, add:

```js
// gate-diagram-fix §1: the task the session running lint holds — `--session
// <id>`, else the session the environment names (lib/live.js envSession) —
// as its handoff directory names it, `task-<started>` with any same-second
// suffix (lib/handoff.js dirFor). null when neither names a session with a
// start: then an index is not judged by owner at all.
function sessionTask(root, sessionOpt) {
    const id = sessionOpt || envSession(profileLib.configDirOf(process.env), process.env);
    if (!id) return null;
    const data = registry.readSession(root, id);
    const dir = data ? dirFor(root, data) : null;
    return dir ? path.basename(dir) : null;
}

// An index's frontmatter `task:`, or null when it has no frontmatter or no
// such line.
function indexTask(text) {
    const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(String(text || ''));
    const m = fm && /^task:\s*(\S+)\s*$/m.exec(fm[1]);
    return m ? m[1] : null;
}

// The name an index `<stem>-index.md` another task holds hands over to:
// `<stem>-2-index.md`, `-3-`, … the first not on disk. An index already
// numbered (`<stem>-2-index.md`) counts from its stem when `<stem>-index.md`
// sits beside it, so a topic that merely ends in a digit keeps its number.
function nextIndex(file) {
    const dir = path.dirname(file);
    let stem = path.basename(file).replace(/-index\.md$/, '');
    const numbered = /^(.*)-\d+$/.exec(stem);
    if (numbered && fs.existsSync(path.join(dir, numbered[1] + '-index.md'))) stem = numbered[1];
    for (let n = 2; ; n++) {
        const next = path.join(dir, stem + '-' + n + '-index.md');
        if (!fs.existsSync(next)) return next;
    }
}
```

6. 在 `lint` 分支（scripts/ledger.js:1032）的 `if (planindex.isIndex(planText)) {` 之後、`const read = …` 之前加：

In `scripts/ledger.js`, inside `if (planindex.isIndex(planText)) {`, before `const read = (rel) => {`, add:

```js
            // An index with the same name as another task's is that task's:
            // stopped before any other finding, since the fix is a new name.
            const holder = indexTask(planText);
            const mine = holder ? sessionTask(root, opts.session) : null;
            if (holder && mine && holder !== mine) {
                const next = posix(path.join(path.dirname(opts.plan), path.basename(nextIndex(file))));
                fail('fankeel ledger — lint: index ' + posix(opts.plan) + ' belongs to ' + holder + ', use ' + next);
            }
```

7. Run it and watch it pass, then the neighbours that run the same script:

```sh
node --test tests/ledger-index-owner.test.js
node --test tests/ledger-lint.test.js
```

兩個都要 `ℹ fail 0`。

## Coverage

| promise | task |
|---|---|
| planner 寫 index 前，若 `<stem>-index.md` 已存在，而且它的 frontmatter `task:` 不是本任務，或沒有 `task:` 欄，就改用最小的空號 | Task 1 |
| `ledger.js lint` 讀到 index frontmatter 的 `task:` 和目前 session 的任務不同時，印一行 `lint: index <path> belongs to <task>, use <下一個空號>` 並 exit 1 | Task 2 |
| `lib/planindex.js` 的 `parseIndex` 每組多回傳 `name`（Groups 表 `group` 欄的整格，例：`E1 Web Push 程式庫`）與 `dependsOn: string[]` | Task 1 |
| `parseIndex` 另回傳 `buildOrder: string[][]`，從 `build order:` 行讀出依序的批次 | Task 1 |
| `dependsOn` 指到 Groups 表裡沒有的組時，`ledger.js lint` 在 `fankeel ledger — lint: <n> findings` 底下列一條 `group <X> depends on unknown <Y>` 並 exit 1。 | Task 1 |
