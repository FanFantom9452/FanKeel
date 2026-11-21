---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 A pane-replay Implementation Plan

**Goal:** 派工分頁把已交還的 agent 算成完成（station-110），Pane 讀出並畫出一個 index 加多組 plan 的 build 每組的進度與花費、總進度條與總計列（pane-31）。
**Architecture:** `lib/replay.js` 的 `stepsOf` 多認一種「完成」：最後一個 tool_use 是 `SubagentHandback`、它的 tool_result 沒報錯、而且那一行就是檔案最後一行；`lib/detail.js` 的快取 VERSION 加一，讓舊的 `open` 不再被沿用。`hooks/pane.ts` 新增 `groupsOf`：從 claim 的 `-index.md`，或從 task 開始後寫過的 build ledger 反推 index（所以 plan 檔沒被 git 追蹤也找得到），讀出每組的 done/total，再用 agent 標題配上組名算經過時間、token 與美元，放進 `Seen.groups`；`hooks/pane-status.ts` 的 `groupsBlock` 在兩組以上時取代逐 task 列，畫總進度條、每組一列、總計列。
**Tech Stack:** Node >=22.13（`package.json` `engines`），`node:test`，`hooks/*.ts` 由 node 直接載入（型別剝除，只能用 `import type`、不能用 enum），沒有任何依賴。
**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** 3dfa3bc99

## Global Constraints

- 不加依賴：`package.json` 沒有 `dependencies`，這組也不加。
- `lib/*.js` 是純函式、直接測；`lib/` 不碰 `scripts/` 或 `hooks/`（CONTRIBUTING.md `## Scope and ownership`）。
- 每個 export 都要有 importer，新的測試檔要先 `git add` 才看得到（CONTRIBUTING.md，`tests/source.test.js`）。
- JS 檔 `'use strict';`、四格縮排、分號；`hooks/*.ts` 兩格縮排、不加分號（照 `hooks/pane.ts` 現況）。
- Pane 的 tick 每 `POLL_MS` = 250 ms 跑一次（`hooks/pane.ts:27`）：沒動過的檔不重讀，用 `${mtimeMs}:${size}` 當 stamp 放進 `Cache`（`hooks/pane.ts:73`）；目錄列表找不到時隔 `SUB_RETRY_MS` = 10000 ms 才再試（`hooks/pane.ts:416`）。
- Pane 的錯誤一律吞掉並 `logOnce` 一次，不往外丟（`hooks/pane.ts:86`；hooks 每條路都要 exit 0）。
- ledger 第一行是 `# fankeel build ledger — plan: <plan 相對路徑>`（`lib/ledger.js:19`），完成行是 `Task <n>: complete`（`lib/ledger.js:20`）；ledger 位置是 `.fankeel/build/<plan basename>/progress.md`（`lib/ledger.js:51`）。
- 實作者只跑自己的測試檔，不跑整套；整套 `suite.js --fast` 由 parent 在 commit 前跑。
- `dispatch.floor` 是 sonnet。
- 每個 task 收尾在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id>` 關掉它那條 TODO。

## Risks

- `lib/detail.js` 的 VERSION 從 12 改成 13，會讓四個斷言 `12` 的既有測試變紅：`tests/agent-type.test.js:54`（測試名）與 `:57`、`tests/detail-turn-cost.test.js:59`、`tests/detail-cache.test.js:82-83`、`:100`、`:140`、`tests/detail-segments.test.js:51` — Task 1 — 四檔已在 A 的 owns，Task 1 第 5 步一起改成 13 並跑這四檔；`docs/90-agent/reference/station.md:405` 的「VERSION 12」是歷史敘述，`tests/station-token-docs.test.js:15` 照樣過，不用改。
- build 派工的 agent 描述不一定帶組名；`groupSpend` 只認標題含組 label（`a-pane-replay`）或 `group <字母>` 的 agent — Task 2 — 沒配到的組 `at/tokens/usd` 是 null，不是 0；測試要涵蓋一個沒有 agent 的組。
- `hooks/pane-status.ts` 要用 Task 2 在 `hooks/pane.ts` 定義的 `PlanGroup`、`GroupTotal`，而 `hooks/pane.ts` 本來就 import `hooks/pane-status.ts` — Task 2 — 只能寫 `import type`（node 載入時剝掉，不會循環載入，`tests/pane-status.test.js` 照樣不需要 `globalThis.h`）；`groupTotals` 是值，所以由 `hooks/pane.ts` 算好放進 `StatusInput.total`，`pane-status.ts` 不 import 它。
- Desktop 的分頁膠囊數字（`hooks/pane-svg.ts:863` `tabCounts`）只讀 `input.plan`，不在本組 owns — Task 3 — 沒有 claim plan 的多組 build 在「任務」膠囊上不顯示數字；tasks 分頁本身由 `statusRows` 的列畫（`hooks/pane-svg.ts:1013`），所以每組列與總計列在 Desktop 照樣出現。
- 既有 `tests/pane.test.js` 的 fake `list` 給每個目錄 `mtimeMs: 1`，早於所有 entry 的 `started` — Task 2 — `indexFor` 用 `mtimeMs >= started` 篩，所以既有測試不會掃到 ledger；先跑 `node --test tests/pane.test.js` 確認沒變紅。

## Task 1: 交還過的 agent 讀成完成

**Files:**
- Modify: `lib/replay.js` — `stepsOf` 認得最後一行是自己 `SubagentHandback` 的 tool_result
- Modify: `lib/detail.js:740-750` — `VERSION` 12 → 13，註解加一句（只動 `:746-747`；其餘不改）
- Test: `tests/agent-type.test.js` — 12 → 13（`:54` 測試名、`:57`）
- Test: `tests/detail-turn-cost.test.js` — 12 → 13（`:59`）
- Test: `tests/detail-cache.test.js` — 12 → 13（`:82`、`:83`、`:100`、`:140`）
- Test: `tests/detail-segments.test.js` — 12 → 13（`:51`）
- Read: `lib/usage.js` — `entriesOf` 讀 jsonl 的方式，不改
- Read: `tests/replay.test.js` — fixture 寫法照抄，不改
- Read: `tests/tmp.js` — 暫存目錄 helper
- Test: `tests/replay-handback.test.js`

**Interfaces:**
- Consumes: `replay.stepsOf(file: string, cap?: number) → { steps, total, dropped, droppedN, open: boolean, cur, lastAt, prompt, promptLen }`（`lib/replay.js:216`）；`detail.statesOf(d, live: boolean, since: number | null) → { [rowId]: 'done' | 'running' | 'lost' }`（`lib/detail.js:1051`）
- Produces: `stepsOf(...).open === false` 當最後一個 tool_use 是 `SubagentHandback`、它的 tool_result 沒有 `is_error: true`、而且帶那個 tool_result 的 user 行是最後一行非 meta 的 user/assistant 行；detail 快取 `v: 13`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/replay-handback.test.js`:

In `tests/replay-handback.test.js`, the whole file:

```js
'use strict';
// station-110: an agent ends on its own SubagentHandback, so its last line is
// that call's tool_result. lib/replay.js stepsOf reads it as finished, and
// lib/detail.js statesOf counts it done rather than running.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const replay = require('../lib/replay.js');
const detail = require('../lib/detail.js');
const tmp = require('./tmp.js');

const T = (ms) => new Date(Date.UTC(2026, 10, 21, 10) + ms).toISOString();
const use = (id, name, input) => ({ type: 'tool_use', id, name, input });
const said = (rid, ms, content) => ({ type: 'assistant', requestId: rid, timestamp: T(ms),
    message: { model: 'claude-sonnet-5', usage: { input_tokens: 1 }, stop_reason: 'tool_use', content } });
const result = (ms, id, text, err) => ({ type: 'user', timestamp: T(ms),
    message: { content: [Object.assign({ type: 'tool_result', tool_use_id: id, content: text }, err ? { is_error: true } : {})] } });
const base = [
    { type: 'user', timestamp: T(0), message: { content: 'Build Task 1.' } },
    said('b1', 1, [use('u1', 'Read', { file_path: 'r/lib/x.js' })]),
    result(2, 'u1', 'x'),
    said('b2', 3, [use('h1', 'SubagentHandback', { message: 'done' })]),
];
const OK = '{"success": true}';

function write(dir, name, rows) {
    const file = path.join(dir, name);
    fs.writeFileSync(file, rows.map((o) => JSON.stringify(Object.assign({ isSidechain: true }, o)) + '\n').join(''));
    return file;
}

test('an agent whose last line answers its SubagentHandback has finished', () => {
    const dir = tmp('fankeel-handback-');
    const got = replay.stepsOf(write(dir, 'agent-h1.jsonl', base.concat([result(4, 'h1', OK)])));
    assert.deepEqual([got.open, got.cur], [false, null]);
});

test('a system reminder after the hand-back does not reopen it', () => {
    const dir = tmp('fankeel-handback-');
    const rows = base.concat([result(4, 'h1', OK), { type: 'user', isMeta: true, timestamp: T(5), message: { content: 'a system note' } }]);
    assert.equal(replay.stepsOf(write(dir, 'agent-h2.jsonl', rows)).open, false);
});

test('a hand-back still waiting, refused, or followed by a new message stays open', () => {
    const dir = tmp('fankeel-handback-');
    assert.equal(replay.stepsOf(write(dir, 'agent-h3.jsonl', base)).open, true, 'no tool_result yet');
    assert.equal(replay.stepsOf(write(dir, 'agent-h4.jsonl', base.concat([result(4, 'h1', 'refused', true)]))).open, true, 'is_error');
    const resumed = base.concat([result(4, 'h1', OK), { type: 'user', timestamp: T(5), message: { content: 'One more thing.' } }]);
    assert.equal(replay.stepsOf(write(dir, 'agent-h5.jsonl', resumed)).open, true, 'a SendMessage after the hand-back');
});

test('statesOf counts a handed-back agent done while the session is live, and a working one running', () => {
    const dir = tmp('fankeel-handback-');
    const handed = replay.stepsOf(write(dir, 'agent-a1.jsonl', base.concat([result(4, 'h1', OK)])));
    const working = replay.stepsOf(write(dir, 'agent-a2.jsonl', base));
    const d = { rows: [{ id: 'a1' }, { id: 'a2' }], steps: { a1: handed, a2: working }, dispatches: [] };
    assert.deepEqual(detail.statesOf(d, true, null), { a1: 'done', a2: 'running' });
    const all = { rows: [{ id: 'a1' }], steps: { a1: handed }, dispatches: [] };
    assert.deepEqual(Object.values(detail.statesOf(all, true, null)).filter((s) => s === 'running'), []);
});
```

2. Run it and watch it fail:

```
node --test tests/replay-handback.test.js
```

The first, second and fourth tests fail on `open` being `true`.

3. Write the minimal implementation. In `lib/replay.js`, inside `stepsOf`, add `errored` beside `answered` (line 220):

In `lib/replay.js`, replace `    const answered = new Set();` with:

```js
    const answered = new Set();
    const errored = new Set();
```

In `lib/replay.js`, replace the line `                answered.add(b.tool_use_id);` (line 241) with:

```js
                answered.add(b.tool_use_id);
                if (b.is_error === true) errored.add(b.tool_use_id);
```

In `lib/replay.js`, replace the two lines that compute `finished` (lines 250-251) with:

```js
    // station-110: every subagent ends on its own SubagentHandback, so its last
    // line is that call's tool_result, not an assistant line. That reads as
    // finished when the hand-back was not refused and nothing came after it —
    // a SendMessage puts a new user line after it and the agent works again.
    const lastUse = uses.length ? uses[uses.length - 1] : null;
    const handed = Boolean(lastUse) && !pending && lastUse.name === 'SubagentHandback' && !errored.has(lastUse.id)
        && Boolean(last) && last.type === 'user' && Array.isArray(last.message.content)
        && last.message.content.some((b) => b && b.type === 'tool_result' && b.tool_use_id === lastUse.id);
    const finished = handed || (Boolean(content) && !pending && !content.some((b) => b && b.type === 'tool_use')
        && last.message.stop_reason !== null);
```

In `lib/replay.js`, in the comment above `stepsOf` (line 203-206), replace `It has finished when its last` … `\`stop_reason: null\`.` with the same sentence plus one more, so the comment block reads:

```js
// And where it is now, off the same lines. It has finished when its last
// assistant line carries no tool_use, every tool_use it made has its
// tool_result, and that line closes a message — Claude Code writes one block
// per line, and a line written mid-message carries `stop_reason: null`. It has
// finished too when its last line is the tool_result of its own
// SubagentHandback and that result is not an error (station-110).
```

In `lib/detail.js`, replace lines 746-747 with:

```js
// 7 carries the main session's `effort`; 8 adds per-day `estimated`; 9 stops reading a compaction summary as a prompt; 10 files agents' days rows by agent type; 11 adds `segments`, `bins` and a `task` on days rows; 12 adds each point's `usd` and `compacts`; 13 reads an agent that answered its SubagentHandback as finished (`open: false`, station-110).
const VERSION = 13;
```

4. Run it and watch it pass:

```
node --test tests/replay-handback.test.js
node --test tests/replay.test.js
```

Both pass. `tests/replay.test.js` is the existing `stepsOf` suite and must stay green.

5. Change `12` to `13` at `tests/agent-type.test.js:54` and `:57`, `tests/detail-turn-cost.test.js:59`, `tests/detail-cache.test.js:82`, `:83`, `:100` and `:140`, `tests/detail-segments.test.js:51`, then run:

```
node --test tests/agent-type.test.js tests/detail-turn-cost.test.js tests/detail-cache.test.js tests/detail-segments.test.js
```

6. Commit and close the TODO:

```
git add lib/replay.js lib/detail.js tests/replay-handback.test.js tests/agent-type.test.js tests/detail-turn-cost.test.js tests/detail-cache.test.js tests/detail-segments.test.js
git commit -m "fix: 派工分頁把交還過的 agent 算成完成 (station-110)"
node F:/ymlab/fankeel-dist/scripts/todo.js done station-110
```

## Task 2: Pane 讀出多組 build 的每組進度與花費

**Files:**
- Modify: `hooks/pane.ts` — 新增 `PlanGroup`、`GroupTotal`、`indexCandidates`、`indexGroups`、`labelOf`、`groupSpend`、`groupTotals`、`readCached`、`indexFor`、`groupsOf`；`Seen.groups`；`gather` 填它；重繪 key 帶它；兩個 `StatusInput` 字面量（`:265`、`:1159`）帶 `groups`、`total`
- Modify: `hooks/pane-status.ts:1-185` — `import type { PlanGroup, GroupTotal }`、`StatusInput.groups`、`StatusInput.total`；同檔的 `ledgerDoneIds`（`:256`）、`planTasks`（`:270`）、`PlanTask`、`Entry` 照用，不改
- Read: `hooks/pane-agents.ts` — `AgentNode`（`:16`）、`Spend`（`:148`）型別，不改
- Read: `lib/ledger.js` — ledger 首行與位置（`:19`、`:51`），不改
- Read: `tests/pane.test.js` — fake `$` 的寫法，不改
- Test: `tests/pane-multi-group.test.js`

**Interfaces:**
- Consumes: `ledgerDoneIds(text: string, claim: string): number[] | null`、`planTasks(text: string): PlanTask[]`（`hooks/pane-status.ts`）；`AgentNode`（`hooks/pane-agents.ts:16`，用 `id`、`title`、`at`、`end`、`tokens`、`spend.usd`、`kids`、`group`）
- Produces:
  - `export type PlanGroup = { name: string; label: string; done: number; total: number; at: number | null; end: number | null; tokens: number | null; usd: number | null }`
  - `export type GroupTotal = { done: number; total: number; ms: number | null; tokens: number | null; usd: number | null }`
  - `export function indexCandidates(plan: string): string[]`
  - `export function indexGroups(index: string, text: string): string[]`
  - `export function labelOf(index: string, plan: string): string`
  - `export function groupSpend(label: string, agents: AgentNode[]): Pick<PlanGroup, 'at' | 'end' | 'tokens' | 'usd'>`
  - `export function groupTotals(groups: PlanGroup[], now: number): GroupTotal`
  - `export async function groupsOf($: EngineInterface, root: string, entry: Entry, agents: AgentNode[], cache: Cache, logged: Logged): Promise<PlanGroup[] | null>`
  - `Seen.groups: PlanGroup[] | null`（每 tick 由 `gather` 填，少於兩組是 null）
  - `StatusInput.groups?: PlanGroup[] | null`、`StatusInput.total?: GroupTotal | null`（`hooks/pane-status.ts`；`hooks/pane.ts` 填 `seen.groups` 與 `groupTotals(seen.groups, now)`，沒有組時 null）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/pane-multi-group.test.js`:

In `tests/pane-multi-group.test.js`, the whole file:

```js
'use strict';
// pane-31: an index plus group plans read as one entry a group — tasks done of
// all, and what the agents naming the group spent — found from the build
// ledgers even when no claim names a plan file (plans git does not track).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane.ts')).href);

const ROOT = 'F:/proj';
const DIR = 'docs/plans';
const STEM = '2026-11-21-demo';
const STARTED = Date.parse('2026-11-21T00:00:00.000Z');
const INDEX = `${DIR}/${STEM}-index.md`;
const A = `${DIR}/${STEM}-a-data.md`;
const B = `${DIR}/${STEM}-b-ui.md`;
const HEAD = '# fankeel build ledger — plan: ';
const MIN = 60000;

const plan = (...names) => ['# Demo', '', ...names.flatMap((n, i) => [`## Task ${i + 1}: ${n}`, '', '**Dispatch:** implementer, sonnet — code.', '']), '## Coverage', ''].join('\n');
const INDEX_TEXT = [
    '# Demo — Index', '', '## 共用介面', '',
    '| 名字 | 產出組 | 使用組 | 精確形狀 |', '|---|---|---|---|', '| `x` | A | B | `x()` |', '',
    '## Groups', '',
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |', '|---|---|---|---|---|---|---|',
    `| A data | [${STEM}-a-data.md](${STEM}-a-data.md) | §1 | \`a.js\` | 100 | none | none |`,
    `| B ui | [${STEM}-b-ui.md](${STEM}-b-ui.md) | §2 | \`b.js\` | 100 | none | A |`, '',
].join('\n');

// A minimal engine: files by path, and each directory's mtime by its name.
function fake(files, mtimes) {
    const has = (p) => Object.keys(files).some((k) => k === p || k.startsWith(p + '/'));
    return {
        fs: {
            exists: async (p) => has(p),
            read: async (p) => { if (!(p in files)) throw new Error('ENOENT ' + p); return files[p]; },
            stat: async (p) => { if (!(p in files)) throw new Error('ENOENT ' + p); return { kind: 'file', size: files[p].length, mtimeMs: 1, isLink: false }; },
            list: async (dir) => [...new Set(Object.keys(files).filter((p) => p.startsWith(dir + '/')).map((p) => p.slice(dir.length + 1).split('/')[0]))]
                .map((name) => ({ name, kind: (dir + '/' + name) in files ? 'file' : 'dir', size: 0, mtimeMs: (mtimes || {})[name] ?? 1, isLink: false })),
        },
        ui: { log: () => {} },
    };
}
const node = (id, title, at, end, tokens, usd) => ({ id, title, type: 'fankeel-implementer', model: 'sonnet 5', effort: 'medium',
    at, end, tokens, spend: usd === null ? null : { peak: 0, usd, written: 0 }, kids: [], stalled: false });
const AGENTS = [
    node('x1', 'a-data Task 1: one', STARTED + MIN, STARTED + 42 * MIN, 1200000, 3.1),
    node('x2', 'group B Task 1: three', STARTED + 2 * MIN, null, 500, null),
    node('x3', 'Task 9: unrelated', STARTED, STARTED + 1, 7, 9),
];
const logged = () => ({ plan: '' });

test('indexCandidates walks a group plan\'s basename back to the index beside it; an index is its own', async () => {
    const { indexCandidates } = await load();
    const got = indexCandidates(A);
    assert.equal(got[0], `${DIR}/${STEM}-a-index.md`);
    assert.ok(got.includes(INDEX), JSON.stringify(got));
    assert.deepEqual(indexCandidates(INDEX), [INDEX]);
});

test('indexGroups reads the groups table\'s plan links in order, beside the index; labelOf is what follows the stem', async () => {
    const { indexGroups, labelOf } = await load();
    assert.deepEqual(indexGroups(INDEX, INDEX_TEXT), [A, B]);
    assert.deepEqual([labelOf(INDEX, A), labelOf(INDEX, B)], ['a-data', 'b-ui']);
});

test('groupsOf finds the index from a ledger written since the task started, with no plan claimed', async () => {
    const { groupsOf } = await load();
    const files = {
        [`${ROOT}/${INDEX}`]: INDEX_TEXT,
        [`${ROOT}/${A}`]: plan('one', 'two'),
        [`${ROOT}/${B}`]: plan('three'),
        [`${ROOT}/.fankeel/build/${STEM}-a-data/progress.md`]: HEAD + A + '\nTask 1: complete — one\n',
        [`${ROOT}/.fankeel/build/2026-10-01-old/progress.md`]: HEAD + 'docs/plans/2026-10-01-old.md\n',
    };
    const $ = fake(files, { [`${STEM}-a-data`]: STARTED + 1000, '2026-10-01-old': 5 });
    const entry = { claims: ['a.js'], started: new Date(STARTED).toISOString() };
    const groups = await groupsOf($, ROOT, entry, AGENTS, new Map(), logged());
    assert.deepEqual(groups, [
        { name: `${STEM}-a-data`, label: 'a-data', done: 1, total: 2, at: STARTED + MIN, end: STARTED + 42 * MIN, tokens: 1200000, usd: 3.1 },
        { name: `${STEM}-b-ui`, label: 'b-ui', done: 0, total: 1, at: STARTED + 2 * MIN, end: null, tokens: 500, usd: null },
    ]);
});

test('a claimed index is read without listing the build directory; a group no agent names has nulls, not zeros', async () => {
    const { groupsOf } = await load();
    const files = { [`${ROOT}/${INDEX}`]: INDEX_TEXT, [`${ROOT}/${A}`]: plan('one', 'two'), [`${ROOT}/${B}`]: plan('three') };
    const $ = fake(files);
    let listed = 0;
    const list = $.fs.list;
    $.fs.list = async (dir) => { listed += 1; return list(dir); };
    const entry = { claims: ['a.js', INDEX], started: new Date(STARTED).toISOString() };
    const groups = await groupsOf($, ROOT, entry, [], new Map(), logged());
    assert.equal(listed, 0);
    assert.deepEqual(groups.map((g) => [g.label, g.done, g.total, g.at, g.end, g.tokens, g.usd]), [['a-data', 0, 2, null, null, null, null], ['b-ui', 0, 1, null, null, null, null]]);
});

test('one group, no index, or no start is no groups', async () => {
    const { groupsOf } = await load();
    const one = INDEX_TEXT.split('\n').filter((l) => !l.includes('b-ui')).join('\n');
    const single = fake({ [`${ROOT}/${INDEX}`]: one, [`${ROOT}/${A}`]: plan('one') });
    assert.equal(await groupsOf(single, ROOT, { claims: [INDEX], started: new Date(STARTED).toISOString() }, [], new Map(), logged()), null);
    assert.equal(await groupsOf(fake({}), ROOT, { claims: ['a.js'], started: new Date(STARTED).toISOString() }, [], new Map(), logged()), null);
    assert.equal(await groupsOf(fake({}), ROOT, { claims: ['a.js'] }, [], new Map(), logged()), null);
});

test('groupTotals sums tasks, tokens and dollars, and times the build from the first group\'s start to now while one runs', async () => {
    const { groupTotals, groupSpend } = await load();
    const a = Object.assign({ name: 'a', label: 'a-data', done: 1, total: 2 }, groupSpend('a-data', AGENTS));
    const b = Object.assign({ name: 'b', label: 'b-ui', done: 0, total: 1 }, groupSpend('b-ui', AGENTS));
    const now = STARTED + 100 * MIN;
    assert.deepEqual(groupTotals([a, b], now), { done: 1, total: 3, ms: 99 * MIN, tokens: 1200500, usd: 3.1 });
    assert.deepEqual(groupTotals([], now), { done: 0, total: 0, ms: null, tokens: null, usd: null });
});
```

2. Run it and watch it fail:

```
node --test tests/pane-multi-group.test.js
```

Every test fails: `indexCandidates`, `groupsOf` and the rest are not exported yet.

3. Write the minimal implementation, in `hooks/pane.ts` and `hooks/pane-status.ts`.

In `hooks/pane.ts`, in `type Seen`, right after `  plan: PlanInfo | null` (line 41), add:

```ts
  // pane-31: the groups of an index-plus-groups build this task runs (groupsOf), null where it runs fewer than two.
  groups: PlanGroup[] | null
```

In `hooks/pane.ts`, in `blank` (line 75), add `groups: null, ` right after `plan: null, ` so the line reads:

```ts
const blank = (id: string): Seen => ({ id, entry: null, init: false, others: [], pending: null, context: null, limits: [], plan: null, groups: null, remote: null, probe: null, agents: [], shells: [], station: null, pkey: '', todos: [], model: null, effort: null, spend: null, lang: 'zh', root: '' })
```

In `hooks/pane.ts`, right after the closing `}` of `planOf` (line 343), add:

```ts
// pane-31: one group of an index-plus-groups build (skills/fankeel-plan, "Splitting a plan that will not fit"): its
// plan's basename, the label after the index's stem (`a-pane-replay`), its tasks done and in all, and what the agents
// whose title names it spent — from the first one's `at` to the last one's `end`, `end` null while one still runs;
// all four null where no agent names it.
export type PlanGroup = { name: string; label: string; done: number; total: number; at: number | null; end: number | null; tokens: number | null; usd: number | null }
// The build whole: tasks done and in all, from the first group's start to the last one's end (now while one runs), tokens and dollars summed.
export type GroupTotal = { done: number; total: number; ms: number | null; tokens: number | null; usd: number | null }

// lib/ledger.js HEADER_PREFIX.
const LEDGER_HEAD = '# fankeel build ledger — plan: '
const baseOf = (p: string): string => p.slice(Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\')) + 1)
const dirOf = (p: string): string => p.slice(0, Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\')) + 1)

// Where a group plan's index could be: `<dir>/<prefix>-index.md` for each shorter prefix of its basename, longest
// first. An index is its own.
export function indexCandidates(plan: string): string[] {
  const base = baseOf(plan).replace(/\.md$/, '')
  if (base.endsWith('-index')) return [plan]
  const parts = base.split('-')
  const out: string[] = []
  for (let i = parts.length - 1; i >= 1; i--) out.push(`${dirOf(plan)}${parts.slice(0, i).join('-')}-index.md`)
  return out
}

// The group plans an index's groups table links, in its order, as paths beside the index: a table row whose second
// cell is nothing but `[..](<file>.md)`.
export function indexGroups(index: string, text: string): string[] {
  const out: string[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line.startsWith('|')) continue
    const m = /^\[[^\]]*\]\(([^()/\\\s]+\.md)\)$/.exec((line.split('|')[2] ?? '').trim())
    const plan = m ? dirOf(index) + m[1] : ''
    if (plan && plan !== index && !out.includes(plan)) out.push(plan)
  }
  return out
}

// A group's label: its plan's basename after the index's stem and a dash; the whole basename where it does not start so.
export function labelOf(index: string, plan: string): string {
  const stem = baseOf(index).replace(/-index\.md$/, '')
  const base = baseOf(plan).replace(/\.md$/, '')
  return base.startsWith(`${stem}-`) ? base.slice(stem.length + 1) : base
}

// What the agents whose title names a group spent: a title holding its label, or `group <letter>` for the label's
// first part; a workflow's group node is passed over, its agents are not.
export function groupSpend(label: string, agents: AgentNode[]): Pick<PlanGroup, 'at' | 'end' | 'tokens' | 'usd'> {
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
  const want = label.toLowerCase()
  const letter = want.split('-')[0].replace(/[^a-z0-9]/g, '')
  const byLetter = letter ? new RegExp(`\\bgroup\\s+${letter}\\b`, 'i') : null
  const mine = all(agents).filter((a) => !a.group && (String(a.title).toLowerCase().includes(want) || (!!byLetter && byLetter.test(String(a.title)))))
  if (!mine.length) return { at: null, end: null, tokens: null, usd: null }
  const toks = mine.map((a) => a.tokens).filter((t): t is number => typeof t === 'number' && Number.isFinite(t))
  const usds = mine.map((a) => (a.spend ? a.spend.usd : null)).filter((u): u is number => typeof u === 'number' && Number.isFinite(u))
  return {
    at: Math.min(...mine.map((a) => a.at)),
    end: mine.some((a) => a.end === null) ? null : Math.max(...mine.map((a) => a.end as number)),
    tokens: toks.length ? toks.reduce((s, t) => s + t, 0) : null,
    usd: usds.length ? usds.reduce((s, u) => s + u, 0) : null,
  }
}

// The build whole, for the total row.
export function groupTotals(groups: PlanGroup[], now: number): GroupTotal {
  const sum = (xs: (number | null)[]): number | null => {
    const got = xs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
    return got.length ? got.reduce((s, x) => s + x, 0) : null
  }
  const begun = groups.filter((g) => g.at !== null)
  const ms = begun.length ? Math.max(...begun.map((g) => g.end ?? now)) - Math.min(...begun.map((g) => g.at as number)) : null
  return { done: groups.reduce((s, g) => s + g.done, 0), total: groups.reduce((s, g) => s + g.total, 0), ms, tokens: sum(groups.map((g) => g.tokens)), usd: sum(groups.map((g) => g.usd)) }
}

// A file's text, read again only when its time or size moved. Keyed `text:<file>`, apart from planOf's parsed tasks.
async function readCached($: EngineInterface, file: string, cache: Cache): Promise<string> {
  const stat = await $.fs.stat(file)
  const stamp = `${stat.mtimeMs}:${stat.size}`
  const key = `text:${file}`
  const hit = cache.get(key)
  if (hit && hit.stamp === stamp && typeof hit.value === 'string') return hit.value
  const text = String(await $.fs.read(file))
  cache.set(key, { stamp, value: text })
  return text
}

// The index this task builds from: the newest claimed `-index.md`; else, for a task with a start, the index beside
// the plan of the newest ledger written since — .fankeel/build/ listed for directories that moved at or after the
// start, so a plan git does not track is found too. Kept once found; while none is, listed again every SUB_RETRY_MS.
async function indexFor($: EngineInterface, root: string, entry: Entry, cache: Cache): Promise<string> {
  const claims = Array.isArray(entry.claims) ? entry.claims.filter((c): c is string => typeof c === 'string') : []
  const claimed = [...claims].reverse().find((c) => c.endsWith('-index.md'))
  if (claimed) return claimed
  const started = Date.parse(String(entry.started))
  if (!Number.isFinite(started)) return ''
  const key = `groups-index:${started}`
  const known = cache.get(key)
  if (known && typeof known.value === 'string' && known.value) return known.value
  if (known && Date.now() - Number(known.stamp) < SUB_RETRY_MS) return ''
  let index = ''
  const build = `${root}/.fankeel/build`
  if (await $.fs.exists(build)) {
    const dirs = (await $.fs.list(build)).filter((f) => f.kind === 'dir' && f.mtimeMs >= started).sort((a, b) => b.mtimeMs - a.mtimeMs)
    for (const d of dirs) {
      const ledger = `${build}/${d.name}/progress.md`
      if (!(await $.fs.exists(ledger))) continue
      const first = String(await $.fs.read(ledger)).split(/\r?\n/)[0]
      if (!first.startsWith(LEDGER_HEAD)) continue
      for (const c of indexCandidates(first.slice(LEDGER_HEAD.length))) {
        if (await $.fs.exists(`${root}/${c}`)) {
          index = c
          break
        }
      }
      if (index) break
    }
  }
  cache.set(key, { stamp: String(Date.now()), value: index })
  return index
}

// pane-31: each group of the index this task builds from, in the index's order: its tasks from its plan file (none
// where the file is not there yet), its done from its own ledger (ledgerDoneIds; none before it has one), and what
// its agents spent. Fewer than two groups is null: planOf draws a lone plan as it always did.
export async function groupsOf($: EngineInterface, root: string, entry: Entry, agents: AgentNode[], cache: Cache, logged: Logged): Promise<PlanGroup[] | null> {
  try {
    const index = await indexFor($, root, entry, cache)
    if (!index) return null
    const plans = indexGroups(index, await readCached($, `${root}/${index}`, cache))
    if (plans.length < 2) return null
    const out: PlanGroup[] = []
    for (const plan of plans) {
      const name = baseOf(plan).replace(/\.md$/, '')
      const label = labelOf(index, plan)
      const planFile = `${root}/${plan}`
      const tasks: PlanTask[] = (await $.fs.exists(planFile)) ? planTasks(await readCached($, planFile, cache)) : []
      const ledger = `${root}/.fankeel/build/${name}/progress.md`
      const done = (await $.fs.exists(ledger)) ? (ledgerDoneIds(await readCached($, ledger, cache), plan) ?? []) : []
      out.push({ name, label, done: done.filter((n) => tasks.some((t) => t.n === n)).length, total: tasks.length, ...groupSpend(label, agents) })
    }
    return out
  } catch (err) {
    logOnce($, logged, 'plan', `fankeel pane: plan groups unreadable, ${String(err)}`)
    return null
  }
}
```

In `hooks/pane.ts`, in `gather`, right after `  const { nodes: agents, spent } = await agentsOf($, entry, id, found.root, cache, logged)` (line 870), add:

```ts
  const groups = await groupsOf($, found.root, entry, agents, cache, logged)
```

In `hooks/pane.ts`, in `gather`'s return (line 890), add `groups, ` right after `plan, ` so the line reads:

```ts
  return { id, entry, init: false, others, pending, context, limits, plan, groups, remote, probe, agents, main, spend, shells: [], station, pkey, todos, model, effort: null, lang: 'zh', root: found.root }
```

In `hooks/pane.ts`, in the redraw key (line 1022), add `next.groups` right after `next.plan` so the line reads:

```ts
    const now = JSON.stringify([next.entry, next.others, next.context, next.limits, next.plan, next.groups, next.remote, next.probe, next.agents, next.main ?? null, next.spend, next.shells, next.station, next.pkey, next.todos, next.model, next.effort, next.lang, minute, second])
```

In `hooks/pane-status.ts`, right after `import type { Lang, Word } from './pane-lang.ts'` (line 13), add:

```ts
// pane-31: the groups of an index-plus-groups build, as hooks/pane.ts groupsOf and groupTotals make them. A type
// import only: node strips it at load, so this file still loads (and tests) without hooks/pane.ts.
import type { PlanGroup, GroupTotal } from './pane.ts'
```

In `hooks/pane-status.ts`, in `type StatusInput`, right after `  plan: PlanInfo | null` (line 141), add:

```ts
  // pane-31: the groups of the index this task builds from (hooks/pane.ts groupsOf) and their total (groupTotals);
  // two or more draw the tasks block as a bar, a row a group and a total row in place of the plan's tasks.
  groups?: PlanGroup[] | null
  total?: GroupTotal | null
```

In `hooks/pane.ts`, in `writePane`, replace `      id: seen.id, entry: seen.entry, others: seen.others, plan: seen.plan, cols: PANE_COLS, room: 0, now: at, probe: seen.probe,` (line 265) with:

```ts
      id: seen.id, entry: seen.entry, others: seen.others, plan: seen.plan, groups: seen.groups, total: seen.groups ? groupTotals(seen.groups, at) : null, cols: PANE_COLS, room: 0, now: at, probe: seen.probe,
```

In `hooks/pane.ts`, in the drawn `StatusInput` (line 1155), right after `      plan: seen.plan,` (line 1159), add:

```ts
      groups: seen.groups,
      total: seen.groups ? groupTotals(seen.groups, now) : null,
```

`groupTotals` is defined above in this same file, so no import is added. Line numbers are at 3dfa3bc99; this task's own insertion after `planOf` (`:343`) and the two `Seen.groups` lines at `:41` move `:265` down two lines and `:1159` down by about 150, so find each line by its text.

`blank` (line 75) and `gather`'s return (line 890) are the only two `Seen` literals in `hooks/pane.ts` at 3dfa3bc99; lines 265 and 1159 are the two `StatusInput` literals, given `groups` and `total` above.

4. Run it and watch it pass:

```
node --test tests/pane-multi-group.test.js
node --test tests/pane.test.js tests/pane-status.test.js
```

All pass. `tests/pane.test.js` drives `gather` through the fake engine; its directories carry `mtimeMs: 1`, before every entry's `started`, so `indexFor` finds no ledger there and its plan tests are unchanged.

5. Commit:

```
git add hooks/pane.ts hooks/pane-status.ts tests/pane-multi-group.test.js
git commit -m "feat: Pane 讀出多組 build 每組的進度與花費 (pane-31)"
```

This task only produces the data; Task 3 draws it and closes pane-31.

## Task 3: Pane 畫出每組一列、總進度條與總計列

**Files:**
- Modify: `hooks/pane-status.ts` — 新增 `groupsBlock`；`statusRows` 在兩組以上時用它取代 `tasksBlock`，總覽的計數列也讀它
- Modify: `hooks/pane-lang.ts` — `status.build`、`status.total` 兩種語言
- Read: `hooks/pane-bar.ts` — `bar(part, whole, cells)`（`:120`）、`minutes`（`:180`）、`DIM`，不改
- Read: `hooks/pane-agents.ts` — `tokenLabel`（`:110`），不改
- Read: `tests/pane-status.test.js` — `status()`、`body()` 的寫法，不改
- Test: `tests/pane-status-groups.test.js`

**Interfaces:**
- Consumes: `export type PlanGroup = { name: string; label: string; done: number; total: number; at: number | null; end: number | null; tokens: number | null; usd: number | null }`、`export type GroupTotal = { done: number; total: number; ms: number | null; tokens: number | null; usd: number | null }`、`StatusInput.groups?: PlanGroup[] | null`、`StatusInput.total?: GroupTotal | null`；`bar(part: number, whole: number, cells: number): { fill: string; track: string }`、`minutes(ms: number): number`（`hooks/pane-bar.ts`）；`tokenLabel(n: number): string`（`hooks/pane-agents.ts`）
- Produces: `Word` 多 `'status.build'`、`'status.total'`；兩組以上時 tasks 區塊的列是：頭 `▾ 計畫步驟 D/T`、進度條 `build <bar> D / T`、每組 `<mark> <label> d/t · <n> 分 · <tokens> tok · $<usd>`、`總計 <h>h<m>m · <tokens> tok · $<usd>`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/pane-status-groups.test.js`:

In `tests/pane-status-groups.test.js`, the whole file:

```js
'use strict';
// pane-31: an index-plus-groups build draws the tasks block as an overall bar, one row a group with its minutes,
// tokens and dollars, and a total row; one group or none still draws the plan's own tasks.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-status.ts')).href);
const loadBar = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-bar.ts')).href);
const ID = 'f0a58f35-ae39-4954-89d6-e0b9129a4082';
const NOW = Date.parse('2026-11-21T12:00:00.000Z');
const MIN = 60000;
const entry = { task: '多組 build', stage: 'build', active: true, route: ['plan', 'build'] };
const line = (row) => row.segs.map((seg) => seg.text).join('');
// The tasks block's rows without the cell each opens with (its rail, or the space under it).
const body = (rows) => rows.filter((r) => r.block === 'tasks' && r.segs.length).map((r) => line({ segs: r.segs.slice(1) }));
const status = (m, over) => m.statusRows(Object.assign({ id: ID, entry, others: [], plan: null, cols: 41, room: 60, now: NOW }, over));

const GROUPS = [
    { name: '2026-11-21-demo-a-data', label: 'a-data', done: 1, total: 2, at: NOW - 50 * MIN, end: NOW - 9 * MIN, tokens: 1200000, usd: 3.1 },
    { name: '2026-11-21-demo-b-ui', label: 'b-ui', done: 1, total: 1, at: NOW - 20 * MIN, end: NOW - 5 * MIN, tokens: 500, usd: null },
    { name: '2026-11-21-demo-c-docs', label: 'c-docs', done: 0, total: 3, at: null, end: null, tokens: null, usd: null },
];
// What groupTotals(GROUPS, NOW) gives: the first start to the last end is 45 minutes.
const TOTAL = { done: 2, total: 6, ms: 45 * MIN, tokens: 1200500, usd: 3.1 };

test('two groups or more draw the head, the bar, a row a group and the total row', async () => {
    const m = await load();
    const { bar } = await loadBar();
    // 41 columns: 40 inside the rail, less `build ` and ` 2 / 6`, capped at 20 cells.
    const { fill, track } = bar(2, 6, 20);
    assert.deepEqual(body(status(m, { groups: GROUPS, total: TOTAL })), [
        '▾ 計畫步驟 2/6',
        `build ${fill}${track} 2 / 6`,
        '○ a-data 1/2 · 41 分 · 1.2M tok · $3.10',
        '● b-ui 1/1 · 15 分 · 500 tok · $?',
        '○ c-docs 0/3',
        '總計 0h45m · 1.2M tok · $3.10',
    ]);
});

test('a group whose agent still runs is marked running, and English says build and total', async () => {
    const m = await load();
    const running = [Object.assign({}, GROUPS[0], { end: null }), GROUPS[1]];
    const total = { done: 2, total: 3, ms: 50 * MIN, tokens: 1200500, usd: 3.1 };
    const rows = body(status(m, { groups: running, total, lang: 'en' }));
    assert.equal(rows[0], '▾ tasks 2/3');
    assert.match(rows[1], /^build .* 2 \/ 3$/);
    assert.equal(rows[2], '◉ a-data 1/2 · 50 min · 1.2M tok · $3.10');
    assert.equal(rows[4], 'total 0h50m · 1.2M tok · $3.10');
});

test('folded, the block is its head alone', async () => {
    const m = await load();
    assert.deepEqual(body(status(m, { groups: GROUPS, total: TOTAL, folded: { tasks: true } })), ['▸ 計畫步驟 2/6']);
});

test('one group, or none, draws the plan\'s own tasks as before', async () => {
    const m = await load();
    const plan = { name: 'p', done: [1], tasks: [{ n: 1, name: 'one', user: false }, { n: 2, name: 'two', user: false }] };
    const want = body(status(m, { plan }));
    assert.deepEqual(want, ['▾ 計畫步驟 1/2', '● 1 one', '○ 2 two']);
    assert.deepEqual(body(status(m, { plan, groups: GROUPS.slice(0, 1), total: TOTAL })), want);
    assert.deepEqual(body(status(m, { plan, groups: null, total: null })), want);
});

test('the overview\'s count row reads the groups\' tasks when no plan is claimed', async () => {
    const m = await load();
    const rows = status(m, { groups: GROUPS, total: TOTAL, tab: 'overview' });
    assert.ok(rows.some((r) => r.block === 'summary' && line(r).includes('計畫步驟 2/6')), JSON.stringify(rows.map(line)));
});
```

2. Run it and watch it fail:

```
node --test tests/pane-status-groups.test.js
```

The first, second, third and fifth tests fail: `statusRows` ignores `groups`, so the tasks block is empty with `plan: null`. The fourth passes already.

3. Write the minimal implementation. Line numbers below are at 3dfa3bc99; Task 2 added seven lines to `hooks/pane-status.ts` above `:142` (the type import and the two `StatusInput` fields), so `:482`, `:778` and `:817` sit about seven lines lower — find each by its text.

In `hooks/pane-lang.ts`, in `ZH`, right after `  'status.noRoom': ' · 列數不夠',` (line 79), add:

```ts
  // pane-31: the tasks block of an index-plus-groups build, its bar's word and its total row's
  'status.build': 'build',
  'status.total': '總計',
```

In `hooks/pane-lang.ts`, in `EN`, right after `    'status.noRoom': ' · out of rows',` (line 224), add:

```ts
    'status.build': 'build',
    'status.total': 'total',
```

In `hooks/pane-status.ts`, right after the closing `}` of `tasksBlock` (line 482), add:

```ts
// pane-31: an index-plus-groups build as the tasks block — the head with every group's tasks done of all, a bar of
// the same, one row a group (● every task done, ◉ an agent of it still runs, ○ else) with its minutes, tokens and
// dollars, `?` where one is not known and nothing where no agent names the group, then the total row.
function groupsBlock(groups: PlanGroup[], total: GroupTotal, inner: number, now: number, folded: boolean, lang?: Lang): Row[] {
  const top = row('tasks', head('tasks', folded, `${say(lang, 'fold.tasks')} ${total.done}/${total.total}`))
  if (folded) return [top]
  const tok = (n: number | null): string => `${n === null ? '?' : tokenLabel(n)} tok`
  const usd = (n: number | null): string => (n === null ? '$?' : `${n.toFixed(2)}`)
  const word = `${say(lang, 'status.build')} `
  const tail = ` ${total.done} / ${total.total}`
  const { fill, track } = bar(total.done, total.total, Math.max(4, Math.min(20, inner - width(word) - width(tail))))
  const rows = [top, row('tasks', dim(word), { text: fill, color: DONE }, { text: track, color: DIM }, dim(tail))]
  for (const g of groups) {
    const known = g.at !== null || g.tokens !== null || g.usd !== null
    const ms = g.at === null ? null : (g.end ?? now) - g.at
    const spent = known ? ` · ${say(lang, 'status.min', { n: mins(ms) })} · ${tok(g.tokens)} · ${usd(g.usd)}` : ''
    // 1: the mark the row opens with.
    const text = cut(` ${g.label} ${g.done}/${g.total}${spent}`, inner - 1)
    if (g.total > 0 && g.done >= g.total) rows.push(row('tasks', { text: '●', color: DONE }, dim(text)))
    else if (g.at !== null && g.end === null) rows.push(row('tasks', { text: '◉', color: OUT }, { text, bold: true }))
    else rows.push(row('tasks', { text: '○', color: TODO }, { text }))
  }
  const m = total.ms === null ? null : minutes(total.ms)
  const hm = m === null ? '?' : `${Math.floor(m / 60)}h${m % 60}m`
  rows.push(row('tasks', dim(cut(`${say(lang, 'status.total')} ${hm} · ${tok(total.tokens)} · ${usd(total.usd)}`, inner))))
  return rows
}
```

In `hooks/pane-status.ts`, in `statusRows`, replace the line `  const tasks = tasksBlock(entry, input.plan, input.agents ?? [], inner, now, !!folded.tasks, lang)` (line 778) with:

```ts
  const many = !!input.groups && input.groups.length >= 2 && !!input.total
  const tasks = many ? groupsBlock(input.groups as PlanGroup[], input.total as GroupTotal, inner, now, !!folded.tasks, lang) : tasksBlock(entry, input.plan, input.agents ?? [], inner, now, !!folded.tasks, lang)
```

In `hooks/pane-status.ts`, in `statusRows`'s overview branch, replace the line `      const parts: [string, Tab][] = plan && plan.tasks.length ? [[say(lang, 'summary.tasks', { d: plan.tasks.filter((t) => plan.done.includes(t.n)).length, n: plan.tasks.length }), 'tasks']] : []` (line 817) with:

```ts
      const sum = many ? (input.total as GroupTotal) : null
      const parts: [string, Tab][] = sum ? [[say(lang, 'summary.tasks', { d: sum.done, n: sum.total }), 'tasks']] : plan && plan.tasks.length ? [[say(lang, 'summary.tasks', { d: plan.tasks.filter((t) => plan.done.includes(t.n)).length, n: plan.tasks.length }), 'tasks']] : []
```

4. Run it and watch it pass:

```
node --test tests/pane-status-groups.test.js
node --test tests/pane-status.test.js tests/pane-lang.test.js tests/pane-multi-group.test.js tests/pane.test.js
```

All pass. `tests/pane-lang.test.js` checks both languages carry the same keys and the English has no CJK; `tests/pane-status.test.js` keeps the lone-plan rows.

5. Commit and close the TODO:

```
git add hooks/pane-status.ts hooks/pane-lang.ts tests/pane-status-groups.test.js
git commit -m "feat: Pane 畫出多組 build 每組一列、總進度條與總計 (pane-31)"
node F:/ymlab/fankeel-dist/scripts/todo.js done pane-31
```

## Coverage

| promise | task |
|---|---|
| station-110 派工分頁｜完成 agent 算在跑 — lib/replay.js:248 判斷「完成」時不認 SubagentHandback — do now | Task 1 |
| pane-31 Pane｜多組 build 沒進度花費 — hooks/pane.ts:315 的 planOf 只讀一份 progress.md — do now | Task 2（資料：每組 done/total、時間、token、美元、總計，plan 檔未追蹤也找得到）、Task 3（畫面：總進度條、每組一列、總計列、pane-status 測試，關 pane-31） |
