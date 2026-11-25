---
status: design-intent
task: task-20261125T080438
---

# Pane TODO 分頁 Implementation Plan — group A2

**Goal:** the desktop Pane's notes tab becomes a TODO tab. It lists the survey's do-now picks first, then the other groups' counts, the conclusion with `class → next`, and the reads folded. A press on a pick shows that TODO whole, and back or Esc returns to the list. The notes move to the bottom of the tasks tab, and `.fankeel/render.json` gains a `pane-todo` page.
**Architecture:** `hooks/pane-status.ts` draws the TODO tab as rows in a new block `survey` (`surveyBlock`, `detailBlock`). `hooks/pane-svg.ts` turns those rows into one Svg with a hit per pressable row (`surveySvg`), and its back row takes `Escape`. `hooks/pane.ts` reads the newest `survey-<n>.md` and the opened TODO file through A1's `hooks/pane-survey.ts` (`surveyName`, `parseSurvey`, `parseTodoEntry`), caches them by `mtimeMs:size` stamp, and keeps which TODO is open in memory (`todoNav`). The render page is a static HTML file that `tests/pane-todo-press.test.js` writes from `paneParts` output.
**Tech Stack:** Node >= 22.13 with type stripping (`package.json:8`) and no dependencies. The Claude Code mod engine draws `Svg` and `Client` (`hooks/pane.ts:1370-1376`). Tests use `node:test`.
**Spec:** ../records/task-20261125T080438/design-2.md

**Planned at:** 16f9c2c97

Spec scope: §2 as the index numbers it; the last `direction:` line and the final `## Approach` win.

Index: [2026-11-25-pane-todo-flow-entry-index.md](2026-11-25-pane-todo-flow-entry-index.md). This group depends on A1, and it uses only the three `hooks/pane-survey.ts` names in the index's `## 共用介面`. A1's plan ([2026-11-25-pane-todo-flow-entry-a1-survey.md](2026-11-25-pane-todo-flow-entry-a1-survey.md)) fixes two points the index leaves open: `groups[].name` is the report's raw `## ` heading, and a TODO row is read only under a `## ` heading. A2 does not draw those headings. As the mockup (`T_GROUP`, `.fankeel/build/2026-11-25-pane-survey/mockup.html:355`) and design-2.md:37 (`要你決定 2 · 等 5 · 保留 37`) do, it groups `survey.groups.flatMap(g => g.rows)` by `SurveyTodo.verdict` in the order ask → wait → keep. It skips `now` rows, which are the picks, and draws `other` rows (a verdict A1 could not name) last as 其他. A1's shape does not change.

## Global Constraints

- Node `>=22.13` (`package.json:8`), with no `dependencies` and no `devDependencies`. Add none.
- A `hooks/*.ts` file must load under plain node type stripping. Imports carry the `.ts` extension (`hooks/pane-svg.ts:6-8`), and only erasable TypeScript is allowed: no `enum`, `namespace` or parameter properties. A type-only import is stripped at load (`hooks/pane-status.ts:14-16`).
- The mod cannot require `lib/` (`hooks/pane-gate.ts:2`, `hooks/pane-status.ts:117-118`). Anything taken from the survey report goes through `hooks/pane-survey.ts`. `hooks/pane-gate.ts` is modified by no group; A2 only reads its `taskDir` (`hooks/pane-gate.ts:9-14`).
- `OVERVIEW` (`hooks/pane-status.ts:119`) does not change. `lib/overview-fields.json` and `tests/overview-parity.test.js` stay untouched and passing.
- `say()` reads `STRINGS[lang][key]`. A key in `ZH` that is missing from `EN` fails to type (`EN: Record<Word, string>`, `hooks/pane-lang.ts:166`), and `headOf` calls `say(lang, \`fold.${fold}\`)` for every fold. A missing word throws (`hooks/pane-svg.ts:276-277`). A new fold needs a `fold.<name>` word in both tables.
- `tests/pane-lang.test.js:109` and `:124` still call `say(…, 'view.notes' | 'ask.notes' | 'tab.notes')`, so those keys stay in `hooks/pane-lang.ts`.
- Style: `hooks/*.ts` use 2-space indents and no semicolons. Tests use `'use strict'`, 4-space indents and semicolons. A test loads hooks with `pathToFileURL` and sets `globalThis.h` first (`tests/pane-picks.test.js:1-12`).
- Budget (design-2.md Situation): the Pane redraws every 250 ms (`POLL_MS`, `hooks/pane.ts:27`). The survey report and the TODO file are parsed again only when their `mtimeMs:size` stamp moves, the same as `todosOf` (`hooks/pane.ts:838-844`). The survey block must not push one redraw over 5 ms.
- `fit()` gives a segment that carries `press` 4 extra cells (`hooks/pane-status.ts:681-692`). A pressable row is cut to `inner - 7`.
- Each task writes its own new test file (`tests/pane-todo.test.js`, `tests/pane-todo-svg.test.js`, `tests/pane-todo-press.test.js`), and the implementer runs that file plus the neighbour files its last step names. The parent runs `node <plugin>/scripts/suite.js --fast` before committing the group.
- Release (project memory): this is a feature, so land bumps the minor version with `scripts/version.js` from the source repo. No task does that.

## Risks

- A1's `parseSurvey` grammar is A1's tests' (`tests/pane-survey.test.js`), not this plan's. Task 3's `REPORT` follows it as A1's plan writes it: the `- do now：` titles split at `；` and matched to rows by title, rows read only under a `## ` heading, the verdict's closing `（…）` as the reason or else the evidence, `route: unchanged` giving `next: ''`. — Task 3 — its first test asserts the parsed ids, groups and counts before it draws anything, so a grammar A1 changed fails there with the parsed value in the message.
- Existing assertions in `tests/pane-status.test.js` and `tests/pane-svg.test.js` name the notes tab. Each task rewrites the ones its own code change breaks (Task 1: `TABS`, the notes on tasks, the asks, the summary jump, the tab-bar words; Task 2: the notes card). Between Task 1 and Task 2, `tests/pane-svg.test.js`'s `every Client hit layer…` test fails on the notes card. — Task 1, Task 2 — Task 1's last step names that one expected failure; Task 2 fixes it.
- `hooks/**` is in render.json's `untraced` (`.fankeel/render.json:54`), so a hooks change reaches no page by `src`. The `pane-todo` page is reached through its `src` entry `tests/pane-todo-press.test.js` and by the flow table's entry name. Its HTML lives under the gitignored `.fankeel/build/` (`.fankeel/.gitignore:3`) and exists only after the test has run. — Task 3 — Task 3 checks that a relative `url` resolves against the render.json directory (`lib/shots.js:135-139`, so `build/pane-todo/index.html` means `.fankeel/build/pane-todo/index.html`). The render reviewer runs `node --test tests/pane-todo-press.test.js` before it takes the shot.
- Esc reaches the back row only where the surface hands the hit layer its keys (`hooks/pane-tabs.ts:37-48`). Elsewhere the back row's press still works. The precedent is the spend list's × with `key: 'Escape'` (`hooks/pane-svg.ts:732`). — Task 2 — Task 2 asserts the key is on the hit. No task tests the engine.

## Task 1: TODO tab rows and words

**Flows:** F1, F2

**Files:**
- Modify: `hooks/pane-status.ts` — `Seg.press` and `Seg.arg`, `TABS` (`:115`), `Fold` (`:124`), `StatusInput` (`:192-245`), `RAILS` (`:250-264`), new `surveyBlock` / `detailBlock` / `whyOf` / `GROUP_WORD`, and `statusRows` (`:937-976`): the survey block on the todo tab, notes moved into tasks, and the summary's notes count jumping to tasks.
- Modify: `hooks/pane-lang.ts` — the TODO tab's words in `ZH` and `EN`.
- Read: `hooks/pane-survey.ts` — the `Survey`, `SurveyTodo` and `TodoEntry` types (A1; index `## 共用介面`)
- Read: `tests/pane-picks.test.js:1-20` — the test file's shape
- Test: `tests/pane-todo.test.js`
- Test: `tests/pane-status.test.js` — `:30` (the `RAIL` table `:52` deep-compares with `RAILS`), `:749`, `:775-776`, `:816`, `:854`, `:856`, `:952`, `:1037`, `:1062`
- Test: `tests/pane-svg.test.js` — `:494-510` (the tab-bar press) and `:570` (the tab-bar words)

**Interfaces:**
- Consumes: `type Survey = { picks: SurveyTodo[]; groups: { name: string; rows: SurveyTodo[] }[]; conclusion: string; cls: string; next: string; reads: { path: string; why: string }[]; counts: { notFound: number; unknown: number; skipped: number } }`, `type SurveyTodo = { id: string | null; title: string; why: string; verdict: 'now' | 'ask' | 'wait' | 'keep' | 'other' }` and `type TodoEntry = { id: string; title: string; description: string; state: string; label: string; group: string; done: string; body: string[] }`, all from `hooks/pane-survey.ts` (A1)
- Produces: `TABS = ['overview', 'agents', 'shell', 'tasks', 'todo', 'spend']` in `hooks/pane-status.ts`, and `Seg.press` gains `'open-todo' | 'back-todo' | 'open-group'` with `Seg.arg?: string` (the TODO id, or the group's verdict key `'ask' | 'wait' | 'keep' | 'other'`)
- Produces: `StatusInput.survey?: Survey | null` (null: survey still reading), `StatusInput.todoOpen?: { id: string; entry: TodoFile | null | undefined } | null`, `StatusInput.todoGroup?: string | null` and `StatusInput.todoCur?: string | null`

**Dispatch:** implementer, sonnet — the plan carries the code. The work is transcription plus one new test file and named assertion edits.

### Steps

1. Write the failing test. Create `tests/pane-todo.test.js` with:

```js
'use strict';
// design-2.md §2 (.fankeel/build/2026-11-25-pane-survey/mockup.html): the Pane's notes tab is a TODO tab — the survey's
// picks first, a press shows one TODO whole, back or Esc returns; the notes sit at the bottom of the tasks tab.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
const NOW = Date.parse('2026-11-25T09:00:00.000Z');
const entry = { task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'design', 'plan', 'build'], stage: 'survey', active: true, notes: ['先關做完的', '合併規則在 design 決定'] };
const T = (id, title, why, verdict) => ({ id, title, why, verdict });
// groups[].name is the report's raw `## ` heading (A1); the tab groups the rows by verdict instead (mockup T_GROUP).
const SURVEY = {
    picks: [T('todo-12', '盤點｜已做完未關', '12 條 done 未關', 'now'), T('docs-23', '合併 docs-23 與 ask-5', '跟 ask-5 講同一件事', 'now'), T('ask-5', '關掉 ask-5', '跟 docs-23 重複', 'now')],
    // The headings do not group the tab; the verdicts do. A `now` row A1 left in a group is the picks' business.
    groups: [
        { name: 'Ready', rows: [T('todo-9', '舊的 do now', '已在別輪挑過', 'now'), T('flow-3', '等 B 組落地再接', 'B 還沒合', 'wait')] },
        { name: 'Needs a decision', rows: [T('pane-30', 'chip 修好還是拿掉', '要你選', 'ask'), T('stall-2', '三個原因先處理哪一個', '要你排', 'ask')] },
        { name: 'Watch', rows: [T('keep-1', '留著看', '還沒到時候', 'keep')] },
    ],
    conclusion: '47 條 TODO 裡 12 條已做完未關、3 條互相重複，先在 design 決定合併規則',
    cls: 'bounded',
    next: 'design',
    reads: [{ path: 'lib/todo.js', why: 'STATES 與 done 的寫法' }, { path: 'scripts/todo-check.js', why: '哪條檢查擋重複標題' }],
    counts: { notFound: 1, unknown: 2, skipped: 0 },
};
const FILE = { id: 'todo-12', title: '盤點｜已做完未關', description: '12 條 TODO 做完了卻沒關', state: 'ready', label: 'todo', group: '', done: '12 條都關掉', body: ['逐條找做完它的 commit。', '完成條件：12 條都關掉'] };
const line = (row) => row.segs.map((seg) => seg.text).join('');
const status = (m, over) => m.statusRows(Object.assign({ id: ID, entry, others: [], plan: null, cols: 41, room: 200, now: NOW, tab: 'todo', survey: SURVEY }, over));
const block = (rows, name) => rows.filter((r) => r.block === name && r.segs.length);
const words = (rows, name) => block(rows, name).map((r) => line(r).trim());

test('the notes tab is the TODO tab', async () => {
    const m = await hook('pane-status.ts');
    assert.deepEqual(m.TABS, ['overview', 'agents', 'shell', 'tasks', 'todo', 'spend']);
});

test('the TODO tab lists the picks first with id, title and reason, then the groups, the verdict and class → next, the reads folded', async () => {
    const m = await hook('pane-status.ts');
    const rows = status(m);
    assert.deepEqual(words(rows, 'ask'), ['這輪要做哪幾條 TODO？']);
    const got = words(rows, 'survey');
    assert.equal(got[0], '▌survey 挑的這輪任務 3 條');
    assert.equal(got[1], '○ todo-12 盤點｜已做完未關');
    assert.equal(got[2], '12 條 done 未關');
    assert.equal(got[3], '○ docs-23 合併 docs-23 與 ask-5');
    assert.equal(got[5], '○ ask-5 關掉 ask-5');
    const heads = got.filter((t) => t.startsWith('▸ ') && !t.startsWith('▸ 讀了'));
    assert.deepEqual(heads, ['▸ 要你決定 2', '▸ 等 1', '▸ 保留 1'], 'grouped by verdict, ask → wait → keep; the now row is not a group');
    assert.ok(!got.some((t) => t.includes('Needs a decision') || t.includes('Watch') || t.includes('todo-9')), 'no raw heading, no now row');
    assert.ok(got.includes('分類 bounded → design'), got.join(' | '));
    assert.deepEqual(got.slice(-2), ['▸ 讀了 2 個檔', '讀不到 1 · 不確定 2 · 略過 0']);
    assert.ok(!got.some((t) => t.includes('lib/todo.js')), 'the reads start folded');
    const open = block(rows, 'survey').find((r) => line(r).includes('todo-12'));
    assert.deepEqual(open.segs.filter((g) => g.press).map((g) => [g.press, g.arg]), [['open-todo', 'todo-12']]);
    const head = block(rows, 'survey').find((r) => line(r).includes('要你決定'));
    assert.deepEqual(head.segs.filter((g) => g.press).map((g) => [g.press, g.arg]), [['open-group', 'ask']]);
    const odd = Object.assign({}, SURVEY, { groups: [{ name: '別的段', rows: [T('x-1', 'x', '', 'other'), T('k-1', 'k', '', 'keep')] }] });
    const oddHeads = words(status(m, { survey: odd }), 'survey').filter((t) => t.startsWith('▸ ') && !t.startsWith('▸ 讀了'));
    assert.deepEqual(oddHeads, ['▸ 保留 1', '▸ 其他 1'], 'a verdict A1 could not name draws last, as 其他');
});

test('survey still reading draws one row and nothing of a last round', async () => {
    const m = await hook('pane-status.ts');
    assert.deepEqual(words(status(m, { survey: null }), 'survey'), ['▌survey 讀取中…']);
});

test('twelve picks show eight and 還有 4 條; none says so; all read says 都讀到了; the reads unfold with their rows', async () => {
    const m = await hook('pane-status.ts');
    const many = Object.assign({}, SURVEY, { picks: Array.from({ length: 12 }, (_, i) => T('pick-' + (i + 1), '第 ' + (i + 1) + ' 條', '理由', 'now')) });
    const got = words(status(m, { survey: many }), 'survey');
    assert.equal(got.filter((t) => t.startsWith('○ pick-')).length, 8);
    assert.ok(got.includes('還有 4 條'), got.join(' | '));
    const none = words(status(m, { survey: Object.assign({}, SURVEY, { picks: [] }) }), 'survey');
    assert.ok(none.some((t) => t.startsWith('這輪沒挑 TODO')), none.join(' | '));
    const clean = Object.assign({}, SURVEY, { counts: { notFound: 0, unknown: 0, skipped: 0 } });
    assert.deepEqual(words(status(m, { survey: clean }), 'survey').slice(-2), ['▸ 讀了 2 個檔', '都讀到了']);
    const unfolded = words(status(m, { folded: { survey: true } }), 'survey');
    assert.ok(unfolded.includes('▾ 讀了 2 個檔'), unfolded.join(' | '));
    assert.ok(unfolded.includes('lib/todo.js — STATES 與 done 的寫法'), unfolded.join(' | '));
});

test('a listed group opens under its row, each of its rows a press', async () => {
    const m = await hook('pane-status.ts');
    const got = words(status(m, { todoGroup: 'ask' }), 'survey');
    const at = got.indexOf('▾ 要你決定 2');
    assert.ok(at > 0, got.join(' | '));
    assert.equal(got[at + 1], '· pane-30 chip 修好還是拿掉');
});

test('an opened TODO replaces the list: the back row, its title, why survey picked it, its body and 完成條件', async () => {
    const m = await hook('pane-status.ts');
    const rows = status(m, { todoOpen: { id: 'todo-12', entry: FILE } });
    assert.deepEqual(words(rows, 'ask'), []);
    const got = words(rows, 'survey');
    assert.equal(got[0], '▌‹ 回到 TODO 清單');
    assert.equal(got[1], 'todo-12 · 可做 · todo');
    assert.equal(got[2], '盤點｜已做完未關');
    assert.ok(got.includes('survey 挑它：12 條 done 未關'), got.join(' | '));
    assert.ok(got.includes('逐條找做完它的 commit。'), got.join(' | '));
    assert.equal(got.filter((t) => t.startsWith('完成條件：')).length, 1);
    assert.equal(got[got.length - 1], '完成條件：12 條都關掉');
    assert.deepEqual(words(status(m, { todoOpen: { id: 'gone-1', entry: null } }), 'survey').slice(1), ['? gone-1.md 不在 TODO 資料夾裡']);
    assert.deepEqual(words(status(m, { todoOpen: { id: 'todo-12', entry: undefined } }), 'survey').slice(1), ['…']);
});

test('the notes sit at the bottom of the tasks tab, and the overview notes count opens the tasks tab', async () => {
    const m = await hook('pane-status.ts');
    const tasks = status(m, { tab: 'tasks' }).filter((r) => r.segs.length).map((r) => r.block);
    const order = tasks.filter((b, i) => b !== tasks[i - 1]);
    assert.deepEqual(order.slice(-2), ['notes', 'foot']);
    const summary = block(status(m, { tab: 'overview' }), 'summary');
    assert.deepEqual(summary.map((r) => [line(r).slice(1), r.jump]), [['筆記 2', 'tasks']]);
});
```

2. Run it and watch it fail. It should fail on `TABS`.

```
node --test tests/pane-todo.test.js
```

3. Write the words. In `hooks/pane-lang.ts`, in `ZH` after `'view.spend'` (`:88`), add:

```ts
  // design-2 §2: the TODO tab that took the notes tab's place (.fankeel/build/2026-11-25-pane-survey/mockup.html)
  'view.todo': 'survey 還沒寫報告。',
  'ask.todo': '這輪要做哪幾條 TODO？',
  'tab.todo': 'TODO',
  'fold.survey': '讀檔',
  'survey.head': 'survey 挑的這輪任務',
  'survey.n': '{n} 條',
  'survey.none': '這輪沒挑 TODO：survey 判斷這輪不必帶 TODO，看下面的結論。',
  'survey.rest': '還有 {n} 條',
  'survey.cls': '分類 ',
  'survey.reads': '讀了 {n} 個檔',
  'survey.miss': '讀不到 {a} · 不確定 {b} · 略過 {c}',
  'survey.allRead': '都讀到了',
  'survey.loading': 'survey 讀取中…',
  'survey.back': '‹ 回到 TODO 清單',
  'survey.gone': '? {id}.md 不在 TODO 資料夾裡',
  'survey.pick': 'survey 挑它：',
  'survey.done': '完成條件：',
  // The rows outside the picks, grouped by verdict as the mockup's T_GROUP; other is a verdict A1 could not name.
  'survey.g.ask': '要你決定',
  'survey.g.wait': '等',
  'survey.g.keep': '保留',
  'survey.g.other': '其他',
```

In `hooks/pane-lang.ts`, in `EN` after `'view.spend'` (`:234`), add:

```ts
    'view.todo': 'No survey report yet.',
    'ask.todo': 'Which TODO does this round take?',
    'tab.todo': 'TODO',
    'fold.survey': 'reads',
    'survey.head': "this round's picks",
    'survey.n': '{n}',
    'survey.none': 'No TODO picked this round: the survey carries none; see the conclusion below.',
    'survey.rest': '{n} more',
    'survey.cls': 'class ',
    'survey.reads': 'read {n} files',
    'survey.miss': 'not found {a} · unknown {b} · skipped {c}',
    'survey.allRead': 'all read',
    'survey.loading': 'survey is reading…',
    'survey.back': '‹ back to the TODO list',
    'survey.gone': '? {id}.md is not in the TODO folder',
    'survey.pick': 'picked because: ',
    'survey.done': 'done when: ',
    'survey.g.ask': 'needs you',
    'survey.g.wait': 'waiting',
    'survey.g.keep': 'kept',
    'survey.g.other': 'other',
```

4. Write the types. In `hooks/pane-status.ts`, under the `import type { PlanGroup, GroupTotal } from './pane.ts'` line (`:16`), add:

```ts
// design-2 §2: the survey report and a TODO file as hooks/pane-survey.ts parses them (group A1). A type import only.
import type { Survey, SurveyTodo, TodoEntry as TodoFile } from './pane-survey.ts'
```

In `hooks/pane-status.ts`, replace the `Seg` type line (`:113`) and the two lines after it (the `TABS` comment and `TABS`, `:114-115`) with:

```ts
// design-2 §2: 'open-todo' shows the TODO `arg` names whole, 'back-todo' returns to the list, 'open-group' lists the
// rows whose verdict is `arg` ('ask' | 'wait' | 'keep' | 'other').
export type Seg = { text: string; color?: string; backgroundColor?: string; bold?: boolean; gap?: number; press?: 'station' | 'fold' | 'todo' | 'lang' | 'open-todo' | 'back-todo' | 'open-group'; fold?: Fold; to?: string; arg?: string; title?: string }
// design §1: six tabs, each answering one question. Away went into tasks; the TODO into the overview. design-2 §2: the
// notes tab is the TODO tab, and the notes went to the bottom of tasks.
export const TABS = ['overview', 'agents', 'shell', 'tasks', 'todo', 'spend'] as const
```

In `hooks/pane-status.ts`, replace the `Fold` type line (`:124`) with:

```ts
// survey: the TODO tab's reads, folded until pressed (statusRows reads `folded.survey` as open).
export type Fold = 'task' | 'route' | 'tasks' | 'todo' | 'agents' | 'shells' | 'agRun' | 'agDone' | 'agWf' | 'picks' | 'survey'
```

In `hooks/pane-status.ts`, in `StatusInput`, after the `desktop?: boolean` line (`:244`), add:

```ts
  // design-2 §2: the newest survey report of this task (hooks/pane.ts surveyOf), null while survey still runs or no
  // report is there; absent draws no TODO tab block. todoOpen: the TODO the tab shows whole, its file null where it is
  // gone and undefined while not read; todoGroup: the verdict key ('ask' | 'wait' | 'keep' | 'other') of the group
  // whose rows are listed; todoCur: the row last opened, drawn bold.
  survey?: Survey | null
  todoOpen?: { id: string; entry: TodoFile | null | undefined } | null
  todoGroup?: string | null
  todoCur?: string | null
```

In `hooks/pane-status.ts`, in `RAILS`, after `todo: WHERE,` (`:262`), add:

```ts
  survey: WHERE,
```

5. Write the blocks. In `hooks/pane-status.ts`, directly above `function tasksBlock(` (`:553`), add:

```ts
// design-2 §2: the TODO tab. null is survey still reading: its one row, nothing of the last round. Else the picks first,
// the biggest block: `○ id title` and the reason under it, both a press that opens it; eight at most, then 還有 N 條.
// Then a row a verdict group that has rows (要你決定 · 等 · 保留 · 其他), a press that lists them under it; the conclusion wrapped whole; 分類 class → next;
// and the reads folded under 讀了 N 個檔, opened by its press, with the 讀不到 · 不確定 · 略過 counts under it.
const SHOW = 8
// The rows outside the picks are grouped by verdict, not by the report's `## ` heading (mockup T_GROUP, design-2.md:37),
// in this order. `now` rows are the picks; `other`, a verdict A1 could not name, goes last. The press's arg is the key.
const GROUP_ORDER = ['ask', 'wait', 'keep', 'other'] as const
const GROUP_WORD: Record<(typeof GROUP_ORDER)[number], Word> = { ask: 'survey.g.ask', wait: 'survey.g.wait', keep: 'survey.g.keep', other: 'survey.g.other' }
function surveyBlock(survey: Survey | null, inner: number, readsOpen: boolean, group: string | null, cur: string | null, lang?: Lang): Row[] {
  if (survey === null) return [row('survey', title('survey', say(lang, 'survey.loading')))]
  const pad: Seg = { text: ' ' }
  const indent: Seg = { text: '   ' }
  const rows: Row[] = [row('survey', title('survey', say(lang, 'survey.head')), dim(` ${say(lang, 'survey.n', { n: survey.picks.length })}`))]
  // 7: the pad, the mark and the pad before a title, and the four cells fit() gives a press.
  const item = (t: SurveyTodo, mark: string): void => {
    const open: Partial<Seg> = t.id ? { press: 'open-todo', arg: t.id } : {}
    rows.push(row('survey', pad, { text: mark, color: TODO }, pad, { text: cut(`${t.id ? `${t.id} ` : ''}${t.title}`, inner - 7), bold: !!t.id && t.id === cur, ...open }))
    if (t.why) rows.push(row('survey', indent, { ...dim(cut(t.why, inner - 7)), ...open }))
  }
  if (!survey.picks.length) for (const t of wrap(say(lang, 'survey.none'), inner - 1)) rows.push(row('survey', pad, dim(t)))
  for (const t of survey.picks.slice(0, SHOW)) item(t, '○')
  if (survey.picks.length > SHOW) rows.push(row('survey', indent, dim(say(lang, 'survey.rest', { n: survey.picks.length - SHOW }))))
  const rest = survey.groups.flatMap((g) => g.rows).filter((t) => t.verdict !== 'now')
  for (const key of GROUP_ORDER) {
    const list = rest.filter((t) => t.verdict === key)
    if (!list.length) continue
    const on = key === group
    rows.push(row('survey', pad, { text: cut(`${on ? '▾' : '▸'} ${say(lang, GROUP_WORD[key])} ${list.length}`, inner - 5), color: WHERE, press: 'open-group', arg: key }))
    if (!on) continue
    for (const t of list.slice(0, SHOW)) item(t, '·')
    if (list.length > SHOW) rows.push(row('survey', indent, dim(say(lang, 'survey.rest', { n: list.length - SHOW }))))
  }
  for (const t of wrap(survey.conclusion, inner - 1)) rows.push(row('survey', pad, { text: t }))
  if (survey.cls || survey.next) rows.push(row('survey', pad, dim(say(lang, 'survey.cls')), { text: `${survey.cls || '?'} → ${survey.next || '?'}`, bold: true }))
  if (survey.reads.length) {
    const c = survey.counts
    const miss = c.notFound + c.unknown + c.skipped ? say(lang, 'survey.miss', { a: c.notFound, b: c.unknown, c: c.skipped }) : say(lang, 'survey.allRead')
    // The counts are a row of their own, folded or not: beside the head they would not fit 41 columns.
    rows.push(row('survey', head('survey', !readsOpen, say(lang, 'survey.reads', { n: survey.reads.length }))))
    rows.push(row('survey', indent, dim(cut(miss, inner - 3))))
    if (readsOpen) for (const r of survey.reads) rows.push(row('survey', indent, dim(cut(`${r.path} — ${r.why}`, inner - 3))))
  }
  return rows
}

// lib/todo.js STATES as the Pane's TODO words: `decision` is todo.decide.
const STATE_WORD: Record<string, Word> = { ready: 'todo.ready', decision: 'todo.decide', blocked: 'todo.blocked', watch: 'todo.watch' }

// design-2 §2: one TODO whole, in the list's place. The back row comes first (back-todo, and Esc on Desktop), then
// `id · state · label · group`, the title bold and wrapped whole, why survey picked it, the description, every body
// line wrapped, and 完成條件 last. A file that is gone says so under the back row; one not read yet is `…`.
function detailBlock(open: { id: string; entry: TodoFile | null | undefined }, why: string, inner: number, lang?: Lang): Row[] {
  const pad: Seg = { text: ' ' }
  const rows: Row[] = [row('survey', { ...title('survey', say(lang, 'survey.back')), press: 'back-todo' })]
  const e = open.entry
  if (e === undefined) return [...rows, row('survey', pad, dim('…'))]
  if (e === null) return [...rows, row('survey', pad, { text: cut(say(lang, 'survey.gone', { id: open.id }), inner - 1), color: GUARD })]
  const para = (s: string, seg: Partial<Seg> = {}): void => {
    for (const t of wrap(s, inner - 1)) rows.push(row('survey', pad, { text: t, ...seg }))
  }
  const state = Object.hasOwn(STATE_WORD, e.state) ? say(lang, STATE_WORD[e.state]) : e.state
  rows.push(row('survey', pad, dim(cut([e.id, state, e.label, e.group].filter(Boolean).join(' · '), inner - 1))))
  para(e.title, { bold: true })
  if (why) para(`${say(lang, 'survey.pick')}${why}`, { color: WHERE })
  if (e.description) para(e.description)
  for (const l of e.body) if (l.trim() && !/^完成條件[：:]/.test(l.trim())) para(l.trim())
  if (e.done) para(`${say(lang, 'survey.done')}${e.done}`, { bold: true })
  return rows
}

// Why the survey picked or filed the TODO `id`: its row's reason in the report, '' where no row names it.
function whyOf(survey: Survey | null | undefined, id: string): string {
  if (!survey) return ''
  return [...survey.picks, ...survey.groups.flatMap((g) => g.rows)].find((t) => t.id === id)?.why ?? ''
}
```

6. Wire the blocks into `statusRows`. In `hooks/pane-status.ts`, directly after the TODO block's `if (todo.length) blocks.push(todo)` (`:944`), add:

```ts
  // design-2 §2: the TODO tab's one block, the list or the TODO opened from it. `folded.survey` means the reads are
  // open: the fold starts closed, and a press sets it.
  if (tab === 'todo' && input.survey !== undefined) {
    const open = input.todoOpen ?? null
    blocks.push(open ? detailBlock(open, whyOf(input.survey, open.id), inner, lang) : surveyBlock(input.survey, inner, !!folded.survey, input.todoGroup ?? null, input.todoCur ?? null, lang))
  }
```

In `hooks/pane-status.ts`, replace the comment above `OWN` and the `OWN` line (`:947-949`) with:

```ts
    // design §1: what each tab draws besides the gate and the clash, which every tab keeps. Away went into Tasks,
    // and the TODO is the overview's (the terminal, with no tab, still draws its block). design-2 §2: the notes went to
    // the bottom of Tasks, and the TODO tab draws the survey block.
    const OWN: Record<Tab, string[]> = { overview: [], agents: ['agents'], shell: ['shells'], tasks: ['tasks', 'away', 'notes'], todo: ['survey'], spend: ['limits', 'spend'] }
```

In `hooks/pane-status.ts`, replace the ask-row line (`:967`) with:

```ts
    // design-2 §2: a TODO opened whole has its back row first instead.
    if (tab !== 'overview' && !(tab === 'todo' && input.todoOpen)) blocks.unshift(wrap(say(lang, `ask.${tab}` as Word), inner).map((t) => row('ask', dim(t))))
```

In `hooks/pane-status.ts`, replace the `counts` line (`:973`) with:

```ts
      const counts: [Word, number, Tab][] = [['summary.agents', (input.agents ?? []).length, 'agents'], ['summary.shells', (input.shells ?? []).length, 'shell'], ['summary.notes', allNotes.length, 'tasks']]
```

7. Run it and watch it pass.

```
node --test tests/pane-todo.test.js
```

8. Rewrite the neighbour assertions this task's `TABS` and `OWN` change breaks. Change nothing else in these files.

In `tests/pane-status.test.js`, replace `:30` with the line below. Step 4 adds `survey: WHERE` to `RAILS`, and `:52` (`assert.deepEqual(m.RAILS, RAIL)`) compares the whole table; `WHERE` is the colour this file names `SECOND` (`#8a8a8a`, as `todo` and `notes` beside it). `:52` itself stays as it is.

```js
const RAIL = { clash: '#d7af5f', away: '#d7af5f', gate: '#d7af5f', limits: SECOND, spend: SECOND, view: SECOND, ask: SECOND, tasks: SECOND, agents: SECOND, shells: SECOND, notes: SECOND, todo: SECOND, survey: SECOND, foot: '#585858' };
```

In `tests/pane-status.test.js`, replace `:749` with:

```js
    assert.deepEqual(m.TABS, ['overview', 'agents', 'shell', 'tasks', 'todo', 'spend']);
```

In `tests/pane-status.test.js`, replace `:775-776` (design-2 §2: the notes are drawn on the tasks tab, all of them) with:

```js
    assert.equal(text(status(m, { tab: 'tasks' }), 'notes').length, 3);
    assert.equal(text(status(m, { tab: 'tasks', entry: { ...entry, notes: ['1', '2', '3', '4', '5'] } }), 'notes').length, 6);
```

In `tests/pane-status.test.js`, replace `:816` (the TODO tab with no `survey` given says what fills it) with:

```js
    const lists = { agents: ['agents'], shell: ['shells'], tasks: ['task', 'away', 'tasks', 'notes'], todo: ['view'], spend: ['limits', 'spend'] };
```

In `tests/pane-status.test.js`, replace `:854` with:

```js
    for (const tab of ['agents', 'shell', 'tasks', 'todo', 'spend']) assert.ok(view({ tab, entry: bare }).length >= 1, tab);
```

In `tests/pane-status.test.js`, replace `:856` (survey still reading draws its own row, not the grey view words) with:

```js
    assert.deepEqual(view({ tab: 'todo', survey: null }), []);
```

In `tests/pane-status.test.js`, replace `:952` (a `tab: 'notes'` is no tab now, and `OWN.notes` is undefined) with:

```js
    for (const tab of ['agents', 'shell', 'tasks', 'todo']) assert.deepEqual(drawn(status(m, { limits, tab }), 'limits'), [], tab);
```

In `tests/pane-status.test.js`, replace `:1037` with:

```js
    const asks = { agents: '誰在跑、跑多久、誰派了誰？', shell: '哪些背景指令還在跑、結果如何？', tasks: '走到哪、還剩什麼？', todo: '這輪要做哪幾條 TODO？', spend: '錢和額度花在哪？' };
```

In `tests/pane-status.test.js`, replace `:1062` with:

```js
    assert.deepEqual(drawn(rows, 'summary').map((r) => [line(r).slice(1), r.jump]), [['計畫步驟 1/5', 'tasks'], ['代理 1', 'agents'], ['背景終端 1', 'shell'], ['筆記 2', 'tasks']]);
```

In `tests/pane-svg.test.js`, replace `:494` (the test's name) with:

```js
test('a press on the tab bar switches the Desktop Pane tab: Tasks lists the notes at its bottom, the overview carries the count cards', async () => {
```

In `tests/pane-svg.test.js`, replace `:505-507` (the fourth pill is Tasks, where the notes now sit) with:

```js
    assert.equal(await press(hooks, $, 'tabs', centre(tabsSvg('overview', 41).hits[3])), 'next');
    const after = await pane('desktop');
    assert.ok(tabBar(after).children[0].props.alt.includes('▸任務'));
```

In `tests/pane-svg.test.js`, replace `:570` with:

```js
    for (const word of ['總覽', '代理', 'Shell', '任務', 'TODO', '花費']) assert.ok(zh.source.includes('>' + word + '<'), word);
```

9. Run this task's test and the neighbours.

```
node --test tests/pane-todo.test.js tests/pane-status.test.js tests/pane-lang.test.js tests/pane-picks.test.js tests/overview-parity.test.js tests/pane-svg.test.js
```

Every test passes except `tests/pane-svg.test.js`'s `every Client hit layer lies over its Svg row…`, which still presses the notes card into the old notes tab; Task 2 fixes it. Put any other failing test name in the report.

10. Commit `hooks/pane-status.ts`, `hooks/pane-lang.ts`, `tests/pane-todo.test.js`, `tests/pane-status.test.js` and `tests/pane-svg.test.js`. The message is `feat(pane): TODO tab rows and words (design-2 §2)`.

## Task 2: TODO tab drawing on Desktop

**Flows:** F1

**Files:**
- Modify: `hooks/pane-svg.ts` — `Act` (`:192`), `ICON.todo` (`:211-228`), `cardsOf`'s notes card opening tasks (`:470`), `tabCounts` (`:865-879`), new `surveySvg`, and a `survey` branch in `paneParts` (`:1157-1163`).
- Read: `hooks/pane-tabs.ts:37-48` — how a hit's `key` is pressed
- Read: `hooks/pane-status.ts` — `Row`, `Seg.press` / `Seg.arg`, `StatusInput.survey` and `statusRows` from Task 1
- Test: `tests/pane-todo-svg.test.js`
- Test: `tests/pane-svg.test.js` — `:527-532` (the notes card)

**Interfaces:**
- Consumes: `Seg.press` `'open-todo' | 'back-todo' | 'open-group'` with `Seg.arg`, `StatusInput.survey` and `StatusInput.todoOpen` from `hooks/pane-status.ts` (Task 1)
- Produces: `Act` gains `{ press: 'open-todo'; id: string } | { press: 'back-todo' } | { press: 'open-group'; group: string }` in `hooks/pane-svg.ts`
- Produces: `surveySvg(rows: Row[], cols: number, mark?: Mark, id?: string): { source: string; hits: Hit[] }` in `hooks/pane-svg.ts`

**Dispatch:** implementer, sonnet — the plan carries the code. The work is transcription plus tests.

### Steps

1. Write the failing tests. Create `tests/pane-todo-svg.test.js` with:

```js
'use strict';
// design-2.md §2: the TODO tab on Claude Desktop — its pill counts the picks, the notes card opens Tasks, and each
// pressable row of the list is a hit: a pick opens it, a group lists it, the back row takes Esc.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const NOW = Date.parse('2026-11-25T09:00:00.000Z');
const entry = { task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'design', 'plan', 'build'], stage: 'survey', active: true, notes: ['先關做完的', '合併規則在 design 決定'] };
const T = (id, title, why, verdict) => ({ id, title, why, verdict });
const SURVEY = {
    picks: [T('todo-12', '盤點｜已做完未關', '12 條 done 未關', 'now'), T('docs-23', '合併 docs-23 與 ask-5', '跟 ask-5 講同一件事', 'now'), T('ask-5', '關掉 ask-5', '跟 docs-23 重複', 'now')],
    groups: [{ name: 'Needs a decision', rows: [T('pane-30', 'chip 修好還是拿掉', '要你選', 'ask')] }],
    conclusion: '47 條 TODO 裡 12 條已做完未關', cls: 'bounded', next: 'design',
    reads: [{ path: 'lib/todo.js', why: 'STATES 與 done 的寫法' }], counts: { notFound: 1, unknown: 0, skipped: 0 },
};
const FILE = { id: 'todo-12', title: '盤點｜已做完未關', description: '', state: 'ready', label: 'todo', group: '', done: '12 條都關掉', body: [] };
const input = (over) => Object.assign({ id: '12404e2d-af65-4f62-8036-d871bcdae8e1', entry, others: [], plan: null, cols: 41, room: 200, now: NOW, tab: 'todo', survey: SURVEY, desktop: true }, over);

test('the TODO pill counts the picks, and the overview notes card opens the tasks tab', async () => {
    const s = await hook('pane-svg.ts');
    const m = await hook('pane-status.ts');
    const over = input({ tab: 'overview' });
    const bar = s.tabsSvg('todo', 41, 'zh', undefined, s.tabCounts(over));
    assert.ok(bar.alt.includes('▸TODO 3'), bar.alt);
    assert.ok(bar.source.includes('M16 4h2'), 'the TODO pill draws the clipboard icon');
    const cards = s.paneParts(over, m.statusRows(over), { client: true }).find((p) => p.id === 'cards');
    assert.ok(cards.hits.some((h) => h.act.press === 'tab' && h.act.tab === 'tasks' && h.name.startsWith('筆記')), cards.hits.map((h) => h.name).join(' | '));
});

test('on Desktop each pick row is a target that opens it, a group row lists it, the reads head is a fold, and the back row takes Esc', async () => {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const parts = s.paneParts(input(), m.statusRows(input()), { client: true });
    const list = parts.find((p) => p.id === 'survey');
    assert.ok(list && list.source.startsWith('<svg'), 'the list is one drawing');
    assert.deepEqual(list.hits[0].act, { press: 'open-todo', id: 'todo-12' });
    assert.ok(list.hits.some((h) => h.act.press === 'open-group' && h.act.group === 'ask'), 'the group hit carries the verdict key');
    assert.ok(parts.some((p) => p.id === 'fold-survey'), 'the reads head is its own fold');
    const open = input({ todoOpen: { id: 'todo-12', entry: FILE } });
    const back = s.paneParts(open, m.statusRows(open), { client: true }).find((p) => p.id === 'survey').hits[0];
    assert.deepEqual(back.act, { press: 'back-todo' });
    assert.equal(back.key, 'Escape');
});
```

2. Run them and watch them fail. They should fail on `▸TODO 3`.

```
node --test tests/pane-todo-svg.test.js
```

3. Write the drawing. In `hooks/pane-svg.ts`, replace the `Act` line (`:192`) with:

```ts
// design-2 §2: open-todo shows a TODO whole, back-todo returns to the TODO list, open-group lists the rows of one verdict.
export type Act = { press: 'fold'; fold: Fold } | { press: 'lang' } | { press: 'station'; to: string } | { press: 'tab'; tab: Tab } | { press: 'agent'; id: string } | { press: 'spend'; cat: string | null } | { press: 'remote' } | { press: 'open-todo'; id: string } | { press: 'back-todo' } | { press: 'open-group'; group: string }
```

In `hooks/pane-svg.ts`, in `ICON`, after the `notes:` line (`:215`), add:

```ts
  // Lucide clipboard-list, the TODO tab (design-2 §2).
  todo: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
```

In `hooks/pane-svg.ts`, replace the notes card line in `cardsOf` (`:470`) with:

```ts
  // design-2 §2: the notes are at the bottom of the tasks tab, so their card opens it.
  if (notes.length) cards.push({ k: 'notes', tab: 'tasks', n: notes.length, note: notes[notes.length - 1] })
```

In `hooks/pane-svg.ts`, in `tabCounts`, directly above `return out` (`:878`), add:

```ts
  // design-2 §2: the TODO pill counts the survey's picks.
  if (input.survey && input.survey.picks.length) out.todo = String(input.survey.picks.length)
```

In `hooks/pane-svg.ts`, directly above `// The rows a drawing a hit layer sits over takes` (`:444`), add:

```ts
// design-2 §2: rows of the TODO tab's block as one drawing (linesSvg), with a target over each row whose segment opens a
// TODO (open-todo), lists a group (open-group) or goes back to the list (back-todo, which Esc presses too). Under the
// pointer a row is tinted, and held down darker, as a fold head is.
export function surveySvg(rows: Row[], cols: number, mark?: Mark, id = 'survey'): { source: string; hits: Hit[] } {
  const W = paneW(cols)
  const hits: Hit[] = []
  let tint = ''
  rows.forEach((r, i) => {
    const s = r.segs.slice(1).find((g) => g.press === 'open-todo' || g.press === 'back-todo' || g.press === 'open-group')
    if (!s) return
    const act: Act = s.press === 'open-todo' ? { press: 'open-todo', id: s.arg ?? '' } : s.press === 'open-group' ? { press: 'open-group', group: s.arg ?? '' } : { press: 'back-todo' }
    const state = stateOf(mark, id, hits.length)
    if (state) tint += `<rect x="0" y="${i * ROW_PX}" width="${W}" height="${ROW_PX}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}"/>`
    hits.push({ x: 0, y: i * ROW_PX, w: W, h: ROW_PX, act, name: altOf([r.segs]), ...(act.press === 'back-todo' ? { key: 'Escape' } : {}) })
  })
  const lines = linesSvg(rows, cols)
  if (!lines) return { source: '', hits: [] }
  const at = lines.indexOf('</style>') + 8
  return { source: whole(lines.slice(0, at) + tint + lines.slice(at)), hits }
}
```

In `hooks/pane-svg.ts`, in `paneParts`, directly above `const rest = head(top, true) ? body.slice(1) : body` (`:1163`), add:

```ts
    // design-2 §2: the TODO tab's block, its rows one drawing between its fold heads (the reads' 讀了 N 個檔).
    if (name === 'survey' && client) {
      let run: Row[] = []
      let n = 0
      const flush = (): void => {
        if (!run.length) return
        const id = n ? `survey-${n}` : 'survey'
        n++
        const s = surveySvg(run, cols, more.mark, id)
        draw(s.source, run, s.hits.length ? { id, cells: tall(s.source), hits: s.hits } : {})
        run = []
      }
      for (const r of body) {
        if (r.segs[1]?.press === 'fold' && r.segs[1]?.fold) {
          flush()
          if (!head(r, false)) keep([r])
        } else run.push(r)
      }
      flush()
      continue
    }
```

4. Rewrite the neighbour assertion this task's `cardsOf` change breaks. In `tests/pane-svg.test.js`, replace `:527` (the comment) with:

```js
    // design-2 §2: the overview's notes card opens the tasks tab, where the notes now sit.
```

In `tests/pane-svg.test.js`, replace `:532` with:

```js
    assert.ok(tabBar(await pane('desktop')).children[0].props.alt.includes('▸任務'));
```

5. Run them and watch them pass. Then run the svg neighbours; every test passes. Put any failing test name in the report.

```
node --test tests/pane-todo-svg.test.js tests/pane-todo.test.js
node --test tests/pane-svg.test.js tests/pane-svg-fit.test.js tests/pane-svg-ask.test.js tests/pane-svg-groups.test.js
```

6. Commit `hooks/pane-svg.ts`, `tests/pane-todo-svg.test.js` and `tests/pane-svg.test.js`. The message is `feat(pane): TODO tab drawing and presses on Desktop (design-2 §2)`.

## Task 3: reading the survey report and the TODO file, the presses, and the pane-todo page

**Flows:** F1, F2

**Files:**
- Modify: `hooks/pane.ts` — imports (`:3-16`), `Seen` (`:32-71`), `blank` (`:79`), `Logged` (`:82`), new `surveyNext` / `surveyOf` / `todoFileOf` / `todoNav`, `pressed` (`:793-806`), `look`'s survey read (`:1022`, `:1052`), `State` (`:1103-1142`), `tick`'s TODO file read and print key (`:1178-1184`), `register`'s state (`:1213-1215`), and the render input (`:1317-1345`).
- Modify: `.fankeel/render.json` — the `pane-todo` page.
- Read: `hooks/pane-survey.ts` — `surveyName`, `parseSurvey`, `parseTodoEntry` and their types (A1)
- Read: `tests/pane-survey.test.js` — A1's fixtures, if `REPORT`'s parse differs (see Risks)
- Read: `hooks/pane-gate.ts:9-14` — `taskDir`, already imported at `hooks/pane.ts:7`
- Read: `lib/shots.js:135-139` — how a relative `url` resolves
- Read: `hooks/pane-status.ts` — `statusRows`, `TABS` and `StatusInput` from Task 1
- Read: `hooks/pane-svg.ts` — `Act`, `paneParts`, `tabsSvg`, `tabCounts` and `SVG_MAX` from Task 2
- Test: `tests/pane-todo-press.test.js`

**Interfaces:**
- Consumes: `surveyName(names: string[]): string | null`, `parseSurvey(text: string): Survey` and `parseTodoEntry(id: string, text: string): TodoEntry` from `hooks/pane-survey.ts` (A1)
- Consumes: `StatusInput.survey`, `StatusInput.todoOpen`, `StatusInput.todoGroup` and `StatusInput.todoCur` from `hooks/pane-status.ts` (Task 1), and `Act`'s `open-todo` / `back-todo` / `open-group` from `hooks/pane-svg.ts` (Task 2)
- Produces: `surveyNext(got: Survey, route: string[]): Survey`, `type TodoNav = { open: string | null; cur: string | null; group: string | null }` and `todoNav(nav: TodoNav, act: Act): TodoNav`, all exported from `hooks/pane.ts`

**Budget:** `tests/pane-todo-press.test.js`

**Dispatch:** implementer, sonnet — the plan carries the code. The work is transcription plus tests.

### Steps

1. Write the failing tests. Create `tests/pane-todo-press.test.js` with:

```js
'use strict';
// design-2.md §2 proves-it-done: a survey-2.md with three do-now rows draws three titles and bounded → design; a press
// on the first shows its title and 完成條件, back returns to the list. Also the redraw budget and the pane-todo page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
const NOW = Date.parse('2026-11-25T09:00:00.000Z');
const entry = { task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'design', 'plan', 'build'], stage: 'survey', active: true, notes: ['先關做完的'] };
const T = (id, title, why, verdict) => ({ id, title, why, verdict });
const line = (row) => row.segs.map((seg) => seg.text).join('');
const block = (rows, name) => rows.filter((r) => r.block === name && r.segs.length);
const words = (rows, name) => block(rows, name).map((r) => line(r).trim());
const base = (over) => Object.assign({ id: ID, entry, others: [], plan: null, cols: 41, room: 200, now: NOW, tab: 'todo', desktop: true }, over);

// A survey-2.md in the grammar A1's parseSurvey reads (GatePage.tsx gateTodosOf, lib/gatereport.js parseReport,
// lib/handoff.js readsOf): the conclusion first, the do-now titles split at ；, every row under a `## ` heading as the
// patrol report docs/90-agent/records/task-20261124T130719/survey.md writes them, then the keys and the reads.
const REPORT = [
    '47 條 TODO 裡 12 條已做完未關、3 條互相重複，先在 design 決定合併規則。',
    '',
    '- do now：盤點｜已做完未關；合併 docs-23 與 ask-5；關掉 ask-5',
    '',
    '## Ready',
    '',
    '- todo-12 盤點｜已做完未關 — lib/todo.js:35 的 done 行都在，state 還是 ready — do now（12 條 done 未關）',
    '- docs-23 合併 docs-23 與 ask-5 — 兩條講同一件事 — do now（跟 ask-5 講同一件事）',
    '- ask-5 關掉 ask-5 — 跟 docs-23 重複 — do now',
    '',
    '## Needs a decision',
    '',
    '- pane-30 Pane｜遠端 chip 沒反應 — 剩 Desktop 實按 — needs the user（要你在 Desktop 上按）',
    '',
    'not found: todo-12 的 done commit',
    'unknown: none',
    'skipped: 3 個檔超過大小上限',
    'class: bounded — 兩個既有流程各加一塊。',
    'route: unchanged',
    '',
    'reads:',
    'lib/todo.js — STATES 與 done 的寫法',
    'scripts/todo-check.js — 哪條檢查擋重複標題',
].join('\n');
const T12 = ['---', 'title: 盤點｜已做完未關', 'description: 12 條 TODO 做完了卻沒關', 'state: ready', 'label: todo', '---', '', '逐條找做完它的 commit。', '完成條件：12 條都關掉'].join('\n');

test('REPORT parses as A1 reads it: three picks in do-now order, one group under its raw heading, the counts and the reads', async () => {
    const sv = await hook('pane-survey.ts');
    const s = sv.parseSurvey(REPORT);
    assert.deepEqual(s.picks.map((t) => [t.id, t.why]), [['todo-12', '12 條 done 未關'], ['docs-23', '跟 ask-5 講同一件事'], ['ask-5', '跟 docs-23 重複']]);
    assert.deepEqual(s.groups.map((g) => [g.name, g.rows.map((t) => t.id)]), [['Needs a decision', ['pane-30']]]);
    assert.equal(s.conclusion, '47 條 TODO 裡 12 條已做完未關、3 條互相重複，先在 design 決定合併規則。');
    assert.deepEqual([s.cls, s.next], ['bounded', '']);
    assert.deepEqual(s.counts, { notFound: 1, unknown: 0, skipped: 3 });
    assert.equal(s.reads.length, 2);
});

test('todoNav: open-todo opens and marks the row, back-todo returns to the list, open-group toggles', async () => {
    const p = await hook('pane.ts');
    const start = { open: null, cur: null, group: null };
    const opened = p.todoNav(start, { press: 'open-todo', id: 'todo-12' });
    assert.deepEqual(opened, { open: 'todo-12', cur: 'todo-12', group: null });
    assert.deepEqual(p.todoNav(opened, { press: 'back-todo' }), { open: null, cur: 'todo-12', group: null });
    const listed = p.todoNav(start, { press: 'open-group', group: 'ask' });
    assert.equal(listed.group, 'ask');
    assert.equal(p.todoNav(listed, { press: 'open-group', group: 'ask' }).group, null);
    assert.equal(p.todoNav(start, { press: 'tab', tab: 'todo' }), start);
});

test('a survey-2.md with three do-now rows: three titles and bounded → design; the first opened shows its title and 完成條件; back returns', async () => {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const survey = p.surveyNext(sv.parseSurvey(REPORT), entry.route);
    assert.equal(survey.next, 'design');
    const input = base({ survey });
    const list = words(m.statusRows(input), 'survey');
    for (const title of ['盤點｜已做完未關', '合併 docs-23 與 ask-5', '關掉 ask-5']) assert.ok(list.some((t) => t.includes(title)), title + ' in ' + list.join(' | '));
    assert.ok(list.includes('分類 bounded → design'), list.join(' | '));
    assert.ok(list.includes('▸ 要你決定 1'), list.join(' | '));
    assert.ok(list.includes('讀不到 1 · 不確定 0 · 略過 3'), list.join(' | '));
    const first = s.paneParts(input, m.statusRows(input), { client: true }).find((x) => x.id === 'survey').hits[0];
    let nav = p.todoNav({ open: null, cur: null, group: null }, first.act);
    assert.equal(nav.open, 'todo-12');
    const open = Object.assign({}, input, { todoOpen: { id: nav.open, entry: sv.parseTodoEntry('todo-12', T12) }, todoCur: nav.cur });
    const detail = words(m.statusRows(open), 'survey');
    assert.ok(detail.includes('盤點｜已做完未關'), detail.join(' | '));
    assert.ok(detail.includes('完成條件：12 條都關掉'), detail.join(' | '));
    const back = s.paneParts(open, m.statusRows(open), { client: true }).find((x) => x.id === 'survey').hits[0];
    nav = p.todoNav(nav, back.act);
    const again = m.statusRows(Object.assign({}, input, { todoOpen: nav.open ? { id: nav.open, entry: undefined } : null, todoCur: nav.cur }));
    assert.deepEqual(words(again, 'survey'), list);
    assert.ok(block(again, 'survey').some((r) => r.segs.some((g) => g.arg === 'todo-12' && g.bold)), 'the row opened last is drawn bold');
});

test('surveyNext keeps a route the report names and takes the station after survey for route: unchanged', async () => {
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const got = sv.parseSurvey(REPORT);
    assert.equal(p.surveyNext(Object.assign({}, got, { next: 'plan' }), ['survey', 'design']).next, 'plan');
    assert.equal(p.surveyNext(got, ['survey', 'build']).next, 'build');
    assert.equal(p.surveyNext(got, []).next, '');
});

// design-2 Situation budget: the survey block must not push one redraw over 5 ms. The largest data set the design
// table names (12 picks with a 60-character title and an 80-character reason, groups of three digits, 8 reads, a
// 120-character conclusion), drawn as the Desktop Pane draws it, 20 times; each drawing stays under SVG_MAX.
test('budget: the largest TODO tab draws in under 5 ms a redraw', async () => {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const rows = (n, v) => Array.from({ length: n }, (_, i) => T('row-' + (i + 1), '標題'.repeat(30), '理由'.repeat(40), v));
    const big = { picks: rows(12, 'now'), groups: [{ name: 'Needs a decision', rows: rows(128, 'ask') }, { name: 'Blocked', rows: rows(305, 'wait') }, { name: 'Watch', rows: rows(512, 'keep') }], conclusion: '結論'.repeat(60), cls: 'architectural', next: 'design', reads: Array.from({ length: 8 }, (_, i) => ({ path: 'docs/90-agent/judgements/' + i + '.md', why: '原因'.repeat(20) })), counts: { notFound: 12, unknown: 34, skipped: 56 } };
    const input = base({ survey: big, folded: { survey: true }, todoGroup: 'keep' });
    s.paneParts(input, m.statusRows(input), { client: true });
    const t0 = process.hrtime.bigint();
    let parts = [];
    for (let i = 0; i < 20; i++) parts = s.paneParts(input, m.statusRows(input), { client: true });
    const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 20;
    assert.ok(ms < 5, ms.toFixed(2) + ' ms a redraw');
    for (const p of parts) if ('source' in p) assert.ok(p.source.length <= s.SVG_MAX, p.id + ' ' + p.source.length);
});

// The page .fankeel/render.json shoots as `pane-todo` (the flow table's `new:pane-todo`): the Pane is drawn inside
// Claude Code and served nowhere, so this writes the TODO tab's drawings, as paneParts makes them, into a static page.
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
test('writes the pane-todo page render.json names: the list, a TODO opened from it, and survey still reading', async () => {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const survey = p.surveyNext(sv.parseSurvey(REPORT), entry.route);
    const frame = (name, over) => {
        const input = base(Object.assign({ survey, lang: 'zh' }, over));
        const rows = m.statusRows(input);
        const tabs = s.tabsSvg('todo', 41, 'zh', undefined, s.tabCounts(input));
        const body = s.paneParts(input, rows, { client: true }).map((x) => ('source' in x ? '<div>' + x.source + '</div>' : '<pre>' + x.rows.map((r) => esc(r.segs.map((g) => g.text).join(''))).join('\n') + '</pre>')).join('');
        return '<figure data-block="' + name + '"><figcaption>' + name + '</figcaption><div class="pane">' + tabs.source + body + '</div></figure>';
    };
    const html = '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>Pane TODO 分頁</title>' +
        '<style>body{margin:0;padding:16px;background:#1f1e1d;color:#e4e4e4;font:12px ui-monospace,Consolas,monospace;display:flex;gap:24px;flex-wrap:wrap}' +
        '.pane{width:328px}pre{margin:0;white-space:pre;color:#8a8a8a}figure{margin:0}figcaption{color:#8a8a8a;margin-bottom:8px}div>svg{display:block}</style></head>' +
        '<body><main data-block="pane-todo">' +
        frame('pane-todo-list', {}) +
        frame('pane-todo-detail', { todoOpen: { id: 'todo-12', entry: sv.parseTodoEntry('todo-12', T12) }, todoCur: 'todo-12' }) +
        frame('pane-todo-loading', { survey: null }) +
        '</main></body></html>';
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    const page = conf.pages.find((x) => x.name === 'pane-todo');
    assert.ok(page, 'render.json has a pane-todo page');
    assert.equal(page.url, 'build/pane-todo/index.html');
    // lib/shots.js cells(): a url that is not http(s) is a path against the render.json directory.
    const file = path.resolve(path.join(root, '.fankeel'), page.url);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    assert.match(fs.readFileSync(file, 'utf8'), /survey 挑的這輪任務/);
    assert.match(html, /survey 讀取中…/);
    assert.match(html, /‹ 回到 TODO 清單/);
});
```

2. Run them and watch them fail. They should fail on `todoNav` (the first test, on A1's parse, already passes).

```
node --test tests/pane-todo-press.test.js
```

3. Write the reading. In `hooks/pane.ts`, below the `import type { Pending } from './pane-gate.ts'` line (`:8`), add:

```ts
// design-2 §2: the survey report and a TODO file, read the way group A1 wrote them down (the mod cannot read lib/).
import { surveyName, parseSurvey, parseTodoEntry } from './pane-survey.ts'
import type { Survey, TodoEntry as TodoFile } from './pane-survey.ts'
```

In `hooks/pane.ts`, in `Seen`, after the `picks: TodoPick[] | null` line (`:58`), add:

```ts
  // design-2 §2: the newest survey report of the task directory (surveyOf), null while survey runs or none is there;
  // and the TODO file the TODO tab opened (todoFileOf), its id beside it so a later press does not show an earlier file.
  survey: Survey | null
  todoEntry?: { id: string; file: TodoFile | null }
```

In `hooks/pane.ts`, in `blank` (`:79`), replace `picks: [],` with:

```ts
picks: [], survey: null,
```

In `hooks/pane.ts`, in the `Logged` type (`:82`), replace `main: string }` at its end with:

```ts
main: string; survey: string }
```

In `hooks/pane.ts`, directly above `// lib/todo.js STATES, the open ones in the order` (`:808`), add:

```ts
// design-2 §2: the report with its `next` filled where it says `route: unchanged` (parseSurvey leaves it ''): the
// station after survey on the entry's route, '' with none.
export function surveyNext(got: Survey, route: string[]): Survey {
  if (got.next) return got
  const at = route.indexOf('survey')
  return { ...got, next: at >= 0 ? route[at + 1] ?? '' : '' }
}

// design-2 §2: the newest survey-<n>.md of the task directory, parsed again only when its stamp moved (the redraw
// budget is 5 ms). null while survey runs, which is the stage being survey with no gate out, so the last round's list
// is never drawn as this one's. Also null where no report is there.
async function surveyOf($: EngineInterface, dir: string | null, entry: Entry, pending: Pending | null, cache: Cache, logged: Logged): Promise<Survey | null> {
  if (!dir || (entry.stage === 'survey' && !pending)) return null
  try {
    if (!(await $.fs.exists(dir))) return null
    const files = await $.fs.list(dir)
    const name = surveyName(files.map((f) => f.name))
    const f = name ? files.find((x) => x.name === name) : undefined
    if (!name || !f) return null
    const path = `${dir}/${name}`
    const stamp = `${f.mtimeMs}:${f.size}`
    let hit = cache.get(path)
    if (!hit || hit.stamp !== stamp) {
      hit = { stamp, value: parseSurvey(String(await $.fs.read(path))) }
      cache.set(path, hit)
    }
    logged.survey = ''
    return surveyNext(hit.value as Survey, Array.isArray(entry.route) ? entry.route.map(String) : [])
  } catch (err) {
    logOnce($, logged, 'survey', `fankeel pane: survey report unreadable, ${String(err)}`)
    return null
  }
}

// design-2 §2: the TODO file the TODO tab opened, from the bucket `<dir>/.fankeel/docs.json` names as todosOf finds
// it, parsed again only when its stamp moved. null where the file is not there (renamed or deleted after the survey).
async function todoFileOf($: EngineInterface, dir: string, id: string, cache: Cache, logged: Logged): Promise<{ id: string; file: TodoFile | null }> {
  try {
    const conf = await readJson($, `${dir}/.fankeel/docs.json`)
    const buckets = conf && Array.isArray(conf.buckets) ? (conf.buckets as unknown[]) : []
    const bucket = buckets.find((b): b is Record<string, unknown> => !!b && typeof b === 'object' && (b as Record<string, unknown>).role === 'todo')
    if (!bucket || typeof bucket.path !== 'string' || !/^[\w.-]+$/.test(id)) return { id, file: null }
    const folder = `${dir}/${bucket.path}`
    const name = `${id}.md`
    const f = (await $.fs.exists(folder)) ? (await $.fs.list(folder)).find((x) => x.name === name) : undefined
    if (!f) return { id, file: null }
    const path = `${folder}/${name}`
    // Its own key: todosOf drops every `${folder}/` key its listing no longer has.
    const key = `todo-file:${path}`
    const stamp = `${f.mtimeMs}:${f.size}`
    let hit = cache.get(key)
    if (!hit || hit.stamp !== stamp) {
      hit = { stamp, value: parseTodoEntry(id, String(await $.fs.read(path))) }
      cache.set(key, hit)
    }
    return { id, file: hit.value as TodoFile }
  } catch (err) {
    logOnce($, logged, 'todo', `fankeel pane: TODO file ${id} unreadable, ${String(err)}`)
    return { id, file: null }
  }
}

// design-2 §2: what a press in the TODO tab does to which TODO is open, which row was opened last (drawn bold back on
// the list), and which verdict group is listed ('ask' | 'wait' | 'keep' | 'other'). A press of the listed group again closes it. Any other press
// changes nothing.
export type TodoNav = { open: string | null; cur: string | null; group: string | null }
export function todoNav(nav: TodoNav, act: Act): TodoNav {
  if (act.press === 'open-todo') return { ...nav, open: act.id, cur: act.id }
  if (act.press === 'back-todo') return { ...nav, open: null }
  if (act.press === 'open-group') return { ...nav, group: nav.group === act.group ? null : act.group }
  return nav
}
```

4. Write the presses. In `hooks/pane.ts`, in `pressed`, directly above `if (act.press === 'tab') state.tab = act.tab` (`:801`), add:

```ts
  // design-2 §2: the TODO tab's presses. An opened TODO is read now, so the press shows it without waiting a tick.
  if (act.press === 'open-todo' || act.press === 'back-todo' || act.press === 'open-group') {
    state.todo = todoNav(state.todo, act)
    if (state.todo.open) state.seen.todoEntry = await todoFileOf($, state.seen.pkey, state.todo.open, state.cache, state.logged)
    $.ui.invalidate('ui.render')
    return
  }
```

In `hooks/pane.ts`, in `State`, after the `spendSel: string | null` line (`:1134`), add:

```ts
  // design-2 §2: the TODO tab's open TODO, its last opened row and its listed group (todoNav). Memory only.
  todo: TodoNav
```

In `hooks/pane.ts`, in `register`'s `state`, replace `spendSel: null, remoteOpening: 0, remoteSeq: 0, swept: false,` (`:1215`) with:

```ts
    spendSel: null, remoteOpening: 0, remoteSeq: 0, swept: false, todo: { open: null, cur: null, group: null },
```

In `hooks/pane.ts`, in the same `state`'s `logged` object (`:1213`), replace `main: '' }` at its end with:

```ts
main: '', survey: '' }
```

5. Write the reads into `look` and `tick`. In `hooks/pane.ts`, in `look`, directly after the closing `}` of the `if (dir && (await $.fs.exists(dir))) {` block (`:1022`), add:

```ts
  // design-2 §2: the survey report the TODO tab draws.
  const survey = await surveyOf($, dir, entry, pending, cache, logged)
```

In `hooks/pane.ts`, in `look`'s last `return` (`:1052`), replace `picks, model,` with:

```ts
picks, survey, model,
```

In `hooks/pane.ts`, in `tick`, directly after `next.shells = next.entry ? await shellsOf($, state, next.id, clock) : []` (`:1181`), add:

```ts
    // design-2 §2: the TODO the TODO tab shows whole, read again each tick so an edit to its file shows.
    next.todoEntry = next.entry && state.todo.open ? await todoFileOf($, next.pkey, state.todo.open, state.cache, state.logged) : undefined
```

In `hooks/pane.ts`, in `tick`'s print key (`:1184`), replace `next.todos, next.picks,` with:

```ts
next.todos, next.picks, next.survey, next.todoEntry ?? null,
```

6. Pass them to the drawing. In `hooks/pane.ts`, in `ui.render`'s `input`, after `remote: seen.remote,` (`:1344`), add:

```ts
      survey: seen.survey,
      todoOpen: state.todo.open ? { id: state.todo.open, entry: seen.todoEntry && seen.todoEntry.id === state.todo.open ? seen.todoEntry.file : undefined } : null,
      todoGroup: state.todo.group,
      todoCur: state.todo.cur,
```

7. Write the render page entry. In `.fankeel/render.json`, add this line after the `"now-error"` page line (`:29`):

```json
    { "name": "pane-todo", "url": "build/pane-todo/index.html", "src": ["hooks/pane-status.ts", "hooks/pane-svg.ts", "hooks/pane-lang.ts", "hooks/pane.ts", "hooks/pane-survey.ts", "tests/pane-todo-press.test.js"],  "ready": "[data-block=\"pane-todo\"] svg" },
```

8. Run them and watch them pass. Then run the group's other tests and the render.json and pane neighbours; every test passes. Put any failing test name in the report.

```
node --test tests/pane-todo-press.test.js tests/pane-todo.test.js tests/pane-todo-svg.test.js tests/pane-survey.test.js
node --test tests/pane.test.js tests/pane-svg.test.js tests/render-json-repo.test.js tests/render-json-portable.test.js tests/render-json-keys.test.js
```

9. Commit `hooks/pane.ts`, `.fankeel/render.json` and `tests/pane-todo-press.test.js`. The message is `feat(pane): TODO tab reads survey-<n>.md and the opened TODO, pane-todo page (design-2 §2)`.

## Coverage

| promise | task |
|---|---|
| §2 TABS 的 'notes' 換成 'todo' | Task 1 |
| §2 清單（do now 為最大塊，每條 id、標題、理由，可按） | Task 1 (rows), Task 2 (hits), Task 3 (press wiring) |
| §2 其他分組計數（可按列出） | Task 1 (`open-group` rows grouped by verdict ask → wait → keep → other, `GROUP_ORDER` / `GROUP_WORD`, as mockup `T_GROUP` and design-2.md:37), Task 2 (hits), Task 3 (`todoNav`) |
| §2 一行結論 · class → 下一站 | Task 1 (rows), Task 3 (`surveyNext` for `route: unchanged`) |
| §2 讀檔折疊 | Task 1 (closed by default), Task 2 (`fold-survey` head) |
| §2 按一條換成全文檢視，「‹ 回到 TODO 清單」或 Esc 返回原處 | Task 1 (`detailBlock`), Task 2 (back hit `key: 'Escape'`), Task 3 (`todoNav`, `todoFileOf`) |
| §2 沒有報告時「survey 讀取中…」 | Task 1 (rows), Task 3 (`surveyOf` returns null) |
| §2 notes 搬到 tasks 分頁最下方 | Task 1 (rows, and `tests/pane-status.test.js` / `tests/pane-svg.test.js` assertions), Task 2 (the notes card opens tasks) |
| §2 `.fankeel/render.json` 登記 `pane-todo` 頁（流程表入口 `new:pane-todo`） | Task 3 |
| F1 你 回答 survey gate 前看這輪要做哪些任務 — 每條 do now 列出 id、標題、挑它的理由；其下一行結論、class、下一站；讀檔清單預設折起，按 `data-action="fold-survey"` 展開看到 8 行與 讀不到／不確定／略過 計數 | Task 1, Task 2, Task 3 |
| F2 你 survey 還在跑時確認不是舊清單 — survey 塊只顯示「survey 讀取中…」，不顯示上一輪清單 | Task 1, Task 3 |
| When survey 剛跑完、等你回答 survey gate，你（guest）wants to 在 Pane 的 tasks 分頁看 survey 挑出這輪要做哪幾條 TODO | Task 1, Task 2, Task 3 (the final direction moved it from the tasks tab to the TODO tab) |
| When survey 還在跑，你 wants to 在同一塊看到它還沒結束 | Task 1, Task 3 |
| When plan lint 擋下流程表入口，你 wants to 從那一行看出是哪條 F | struck — §3, group B |
| proves it done: TODO 分頁畫出三條標題與 `bounded → design`，按第一條後畫出那條 TODO 的標題與完成條件、再按返回回到清單，沒有報告時只畫「survey 讀取中…」 | Task 3 (end-to-end in `tests/pane-todo-press.test.js`), Task 1 (loading) |
| proves it done: tests/pane-survey.test.js 拿一份 do now 三條的 survey-2.md | struck — A1 owns `tests/pane-survey.test.js`; this group's end-to-end test is `tests/pane-todo-press.test.js` |
| budget: survey 塊不得讓一次重畫超過 5 ms; 修改時間加大小快取 | Task 3 (`surveyOf` and `todoFileOf` stamp caches, the budget test) |
