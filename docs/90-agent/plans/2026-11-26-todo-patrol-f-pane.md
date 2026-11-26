---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# TODO 全表盤點 F pane Implementation Plan

**Goal:** the round's picked TODO are listed in one Pane tab at a time — the TODO tab while survey holds its gate, the Tasks tab with done marks after it — the TODO tab keeps every other group and is opened from the overview, and a pick on the TODO tab is one press target instead of two.
**Architecture:** one predicate, `handed(entry, picks)` in `hooks/pane-status.ts`, says whether survey has handed the picks over (the stage moved past survey and the entry names its `todo` ids); `statusRows` draws `picksBlock` and `surveyBlock` by it, the overview's TODO block jumps to the TODO tab when a survey is there, and `tabCounts` in `hooks/pane-svg.ts` moves the count from the TODO pill to the Tasks pill by the same predicate. `surveySvg` joins a pick's title row and reason row into one hit (pane-33).
**Tech Stack:** TypeScript hooks loaded by Claude Code's mod engine and by node's type stripping under `node --test`; node >= 22.13 (`package.json` engines); no dependencies.
**Spec:** [survey.md](../records/task-20261126T144538/survey.md) — `## Needs a decision` "新問題，還沒立條目｜Pane 的本輪 TODO 在兩個分頁重複" and `## Ready` pane-33.
**Planned at:** cf4e5fd27

User's decision, verbatim from the survey gate (`.fankeel/build/task-20261126T144538/survey-answer.md`): 清單歸屬 → **survey 後交給 Tasks**: 「survey 答完 gate 前，清單只在 TODO 分頁；答完後清單搬到 Tasks 分頁、帶完成記號，TODO 分頁只留其餘分組；plan 寫好後 Tasks 換成計畫步驟。」 and the user's own words on the earlier gate: 「TODO 可以查看所有的這樣 從 OVERVIEW 跳轉過去的功能 然後 TASKS 是這次包含進來的 TODO 還有任務」.

## Global Constraints

- Node `>=22.13` (`package.json` `engines`); `package.json` has no `dependencies` — add none.
- Tests are `node:test` + `node:assert/strict`, CommonJS, `'use strict';` first, 4-space indent, loading a hook with `import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href)` and setting `globalThis.h` first (`tests/pane-todo.test.js:9-12`).
- Hooks `.ts` files: 2-space indent, no semicolons, single quotes (`hooks/pane-status.ts`). The mod cannot read `lib/` (`hooks/pane.ts:935`); every helper here stays in `hooks/`.
- A Pane row fits 41 cells: `tests/pane-picks.test.js:134` asserts `m.width(line(r)) <= 41` for the picks; new words go through `wrap()` or `cut()` like their neighbours.
- `say()` throws on a key `hooks/pane-lang.ts` lacks (`hooks/pane-svg.ts:279`) and `hooks/pane-lang.ts` is group H's; the new words go into `PICK_ZH`/`PICK_EN` (`hooks/pane-status.ts:151-179`), whose `PickWord` type is `keyof typeof PICK_ZH`, so the English table must carry every new key.
- A pane row is `ROW_PX` = 16 px tall (`hooks/pane-svg.ts:189`); the a11y tap floor is 44x44 (`lib/probes/a11y.js:12`).
- Run only the task's own test file plus the pane tests named in its steps; the parent runs `node scripts/suite.js --fast` before committing a group.
- A TODO entry's `--description` must read `現在：… 缺什麼：… 不補會怎樣：…`, each once and in that order (`scripts/todo.js:25-37`), and may not hold a bare repository path (`scripts/todo.js:40-58`); `new` takes only an absolute `--root` (`scripts/todo.js:69-74`) — in a worktree, the worktree's root, not the main checkout's.
- Entries close through `record.js write` at land, not by editing the entry files (index, line 51).
- Group H fixes strict warnings in `hooks/pane-status.ts` and `hooks/pane-svg.ts` only after this group lands (index `## 共用介面`).

## Risks

- Another pane test draws the tasks tab at `stage: 'survey'` with `todo` ids and expects `本輪 TODO` there (`tests/pane-status.test.js` and `tests/pane.test.js` hold both words) — Task 1 — step 5 runs every `tests/pane*.test.js`; a test that asserts the old double listing is the behaviour the user ruled out, and its fixture moves to a stage past survey, named in the commit.
- The overview's TODO block becomes one jump drawing on a Client once it carries `jump`, so its per-state station presses (`hooks/pane-status.ts:773`) go there (`hooks/pane-svg.ts:1149-1166`) — Task 1 — the jump is set only when `input.survey` is not null; with no survey the block keeps its station presses as now.
- `entry.todo` (what the task closes, set at `task.js start --todo`) can differ from `survey.picks` (this round's patrol has 25 ids against 18 picks) — Task 1 — the TODO tab's moved row counts `ids.length`, the number the Tasks block heads with, never `survey.picks.length`.
- `tests/pane-svg-groups.test.js:34` expects `{}` from `tabCounts` with no plan — Task 2 — its `base` has no `picks`, so `handed()` is false there; step 4 runs that file.
- pane-33's completion condition (render reviewer ship) also needs the page writer `tests/pane-todo-press.test.js` and an a11y exemption in `.fankeel/render.json` / `lib/probes/a11y.js`, none of them this group's — Task 2 — it lands the part inside `hooks/pane-svg.ts` and leaves pane-33 open; the rest is in the notes file beside this plan.

## Task 1: picks belong to one tab at a time, and the overview opens the TODO tab

**Files:**
- Modify: `hooks/pane-status.ts` — `PICK_ZH`/`PICK_EN` gain `others` and `moved`; new export `handed`; `surveyBlock` takes `moved`; `statusRows` gates `picksBlock` and the overview `JUMP` by it
- Modify: `docs/90-agent/todo/pane-36.md` — the new entry `todo.js new` writes for the picks question (the id it prints; `pane-36` unless that id exists by build time)
- Read: `hooks/pane-lang.ts` — `survey.head`, `survey.n` (`{n} 條`) that the TODO tab head uses, unchanged
- Read: `hooks/pane.ts` — `surveyOf` (`:839-867`) keeps the survey in every stage after survey; unchanged, the groups need it
- Read: `scripts/todo.js` — the `new` flags and the description rule
- Test: `tests/pane-picks-tab.test.js`
- Test: `tests/pane-status.test.js` — only where a fixture draws the tasks tab at `stage: 'survey'` and asserts picks there; the fixture moves past survey (step 5)
- Test: `tests/pane.test.js` — same, only such fixtures

**Interfaces:**
- Consumes: `list(v: unknown): string[]` (already imported in `hooks/pane-status.ts`), `TodoPick`, `Entry` (`hooks/pane-status.ts:107,134`)
- Produces: `export function handed(entry: Entry | null | undefined, picks: TodoPick[] | null | undefined): boolean` in `hooks/pane-status.ts`; `PickWord` gains `'others' | 'moved'`

**Flows:** none — the Pane is drawn inside Claude Code; `design.md` has no flow table for this spec.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. File the entry for the question. Run, from the checkout the build runs in (its absolute root as `--root`):

```sh
node scripts/todo.js new --root F:/ymlab/fankeel --label pane --state ready \
  --title 'Pane 本輪 TODO｜兩個分頁重複' \
  --description '現在：survey 挑的本輪 TODO 從 survey gate 到 plan 寫好之間，同時列在 Tasks 分頁的「本輪 TODO k/n」和 TODO 分頁的「survey 挑的這輪任務」，名稱不同。缺什麼：使用者在 11-26 的 gate 定了歸屬：gate 答完前只在 TODO 分頁；答完後搬到 Tasks 分頁、帶完成記號，TODO 分頁只留其餘分組、從總覽跳過去；plan 有步驟後 Tasks 換成計畫步驟。程式還沒照做。不補會怎樣：同一批條目出現兩次，看的人分不清哪一份是這輪要做的。' \
  --body '來源：task-20261126T144538 survey 的 Needs a decision；使用者原話「TODO 可以查看所有的這樣 從 OVERVIEW 跳轉過去的功能 然後 TASKS 是這次包含進來的 TODO 還有任務」
要做成：`hooks/pane-status.ts` 的 picksBlock 只在 survey 之後畫；surveyBlock 在 survey 之後不列 picks，改列其餘分組與一列「本輪 n 條在 Tasks 分頁」；總覽的 TODO 區塊在有 survey 時按下開 TODO 分頁；`hooks/pane-svg.ts` 的分頁計數跟著搬
完成條件：`tests/pane-picks-tab.test.js` 綠：survey 站時 Tasks 分頁沒有本輪 TODO、TODO 分頁有；survey 之後 TODO 分頁不列 picks、Tasks 分頁列出帶 ● ○；總覽 TODO 區塊的 jump 是 todo'
```

Note the id it prints (`pane-36` unless that id exists by then); every `pane-36` below is that id.

2. Write the failing test.

In `tests/pane-picks-tab.test.js`, write:

```js
'use strict';
// pane-36 (docs/90-agent/plans/2026-11-26-todo-patrol-f-pane.md Task 1): survey's picks are the TODO tab's while survey
// holds its gate and the tasks tab's after it, with done marks, until the plan has tasks; the TODO tab keeps every
// other group and is the press of the overview's TODO block.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
const NOW = Date.parse('2026-11-26T09:00:00.000Z');
const T = (id, title, why, verdict) => ({ id, title, why, verdict });
const SURVEY = {
    picks: [T('todo-12', '盤點｜已做完未關', '12 條 done 未關', 'now'), T('docs-23', '合併 docs-23 與 ask-5', '跟 ask-5 講同一件事', 'now'), T('ask-5', '關掉 ask-5', '跟 docs-23 重複', 'now')],
    groups: [
        { name: 'Ready', rows: [T('todo-9', '舊的 do now', '已在別輪挑過', 'now'), T('flow-3', '等 B 組落地再接', 'B 還沒合', 'wait')] },
        { name: 'Needs a decision', rows: [T('pane-30', 'chip 修好還是拿掉', '要你選', 'ask'), T('stall-2', '三個原因先處理哪一個', '要你排', 'ask')] },
        { name: 'Watch', rows: [T('keep-1', '留著看', '還沒到時候', 'keep')] },
    ],
    conclusion: '47 條 TODO 裡 12 條已做完未關',
    cls: 'bounded',
    next: 'plan',
    reads: [{ path: 'lib/todo.js', why: 'STATES 與 done 的寫法' }],
    counts: { notFound: 0, unknown: 0, skipped: 0 },
};
const IDS = ['todo-12', 'docs-23', 'ask-5'];
const PICKS = [
    { id: 'todo-12', title: '盤點｜已做完未關', done: true, missing: false },
    { id: 'docs-23', title: '合併 docs-23 與 ask-5', done: false, missing: false },
    { id: 'ask-5', title: '關掉 ask-5', done: false, missing: false },
];
const at = (stage, over) => Object.assign({ task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'plan', 'build'], stage, active: true, todo: IDS }, over);
const PLAN = { name: 'p.md', done: [], tasks: [{ n: 1, name: '一', user: false }, { n: 2, name: '二', user: false }] };
const line = (row) => row.segs.map((seg) => seg.text).join('');
const status = (m, over) => m.statusRows(Object.assign({ id: ID, entry: at('survey'), others: [], plan: null, cols: 41, room: 200, now: NOW, picks: PICKS, pkey: 'fankeel', survey: SURVEY, todos: [] }, over));
const words = (rows, name) => rows.filter((r) => r.block === name && r.segs.length).map((r) => line(r).trim());

test('handed: past survey, the bucket read and todo ids named', async () => {
    const m = await hook('pane-status.ts');
    assert.equal(m.handed(at('survey'), PICKS), false, 'survey still holds its gate');
    assert.equal(m.handed(at('plan'), PICKS), true);
    assert.equal(m.handed(at('plan'), null), true, 'picks not read yet are still the tasks tab\'s, drawn as grey bars');
    assert.equal(m.handed(at('plan'), undefined), false, 'the caller did not read the bucket');
    assert.equal(m.handed(at('plan', { todo: [] }), PICKS), false, 'no ids: the TODO tab keeps the list');
    assert.equal(m.handed(null, PICKS), false);
});

test('while survey holds its gate the picks are listed on the TODO tab alone', async () => {
    const m = await hook('pane-status.ts');
    const tasks = status(m, { tab: 'tasks' });
    assert.deepEqual(words(tasks, 'tasks'), [], 'no 本輪 TODO block on the tasks tab');
    assert.match(words(tasks, 'view').join(''), /還沒有本輪 TODO，也還沒有計畫/);
    const todo = words(status(m, { tab: 'todo' }), 'survey');
    assert.equal(todo[0], '▌survey 挑的這輪任務 3 條');
    assert.equal(todo[1], '○ todo-12 盤點｜已做完未關');
});

test('after the gate the tasks tab lists the picks with done marks and the TODO tab keeps every other group', async () => {
    const m = await hook('pane-status.ts');
    const tasks = words(status(m, { tab: 'tasks', entry: at('plan') }), 'tasks');
    assert.equal(tasks[0], '▌▾ 本輪 TODO 1/3');
    assert.equal(tasks[1], '● 盤點｜已做完未關 (todo-12)');
    assert.equal(tasks[2], '○ 合併 docs-23 與 ask-5 (docs-23)');
    const todo = words(status(m, { tab: 'todo', entry: at('plan') }), 'survey');
    assert.equal(todo[0], '▌其餘 TODO 4 條');
    assert.equal(todo[1], '本輪 3 條在 Tasks 分頁，帶完成記號');
    assert.ok(!todo.some((t) => t.startsWith('○ ')), todo.join(' | '));
    const heads = todo.filter((t) => t.startsWith('▸ ') && !t.startsWith('▸ 讀了'));
    assert.deepEqual(heads, ['▸ 要你決定 2', '▸ 等 1', '▸ 保留 1']);
    assert.ok(todo.includes('47 條 TODO 裡 12 條已做完未關'), todo.join(' | '));
    const en = words(status(m, { tab: 'todo', entry: at('plan'), lang: 'en' }), 'survey');
    assert.equal(en[1], "this round's 3 are on the Tasks tab, with done marks");
});

test('once the plan has tasks the tasks tab is the plan and the TODO tab still lists no picks', async () => {
    const m = await hook('pane-status.ts');
    const tasks = words(status(m, { tab: 'tasks', entry: at('build'), plan: PLAN }), 'tasks');
    assert.match(tasks[0], / 0\/2$/);
    assert.ok(!tasks.some((t) => t.includes('本輪 TODO')), tasks.join(' | '));
    const todo = words(status(m, { tab: 'todo', entry: at('build'), plan: PLAN }), 'survey');
    assert.equal(todo[0], '▌其餘 TODO 4 條');
});

test('with no ids to hand over, or the bucket unread, the TODO tab keeps the picks', async () => {
    const m = await hook('pane-status.ts');
    for (const over of [{ entry: at('plan', { todo: [] }) }, { entry: at('plan'), picks: undefined }]) {
        const todo = words(status(m, Object.assign({ tab: 'todo' }, over)), 'survey');
        assert.equal(todo[0], '▌survey 挑的這輪任務 3 條', JSON.stringify(over));
    }
});

test('the terminal, with no tab, still draws the picks at survey', async () => {
    const m = await hook('pane-status.ts');
    const rows = words(status(m, { tab: undefined }), 'tasks');
    assert.equal(rows[0], '▌▾ 本輪 TODO 1/3');
});

test('the overview TODO block opens the TODO tab where a survey is there, and keeps its station presses where none is', async () => {
    const m = await hook('pane-status.ts');
    const todo = status(m, { tab: 'overview', entry: at('plan') }).filter((r) => r.block === 'todo' && r.segs.length);
    assert.ok(todo.length > 0);
    assert.ok(todo.every((r) => r.jump === 'todo'), todo.map((r) => r.jump).join(' | '));
    const none = status(m, { tab: 'overview', entry: at('plan'), survey: null }).filter((r) => r.block === 'todo' && r.segs.length);
    assert.ok(none.every((r) => r.jump === undefined), none.map((r) => r.jump).join(' | '));
});
```

3. Run it and watch it fail:

```sh
node --test tests/pane-picks-tab.test.js
```

Expected: `m.handed is not a function`, and the survey-stage test finds `▌▾ 本輪 TODO 1/3` on the tasks tab.

4. Write the implementation in `hooks/pane-status.ts`.

In `hooks/pane-status.ts`, in `PICK_ZH` after `empty:` (`:163`), add:

```ts
  // pane-36: the TODO tab's head and its one row once the picks have gone to the tasks tab.
  others: '其餘 TODO',
  moved: '本輪 {n} 條在 Tasks 分頁，帶完成記號',
```

In `hooks/pane-status.ts`, in `PICK_EN` after `empty:` (`:178`), add:

```ts
  others: 'other TODO',
  moved: "this round's {n} are on the Tasks tab, with done marks",
```

In `hooks/pane-status.ts`, after `picksLine` (ends `:565`), add:

```ts
// pane-36 (the user's ruling at the 2026-11-26 survey gate): the picks are the TODO tab's while survey holds its gate,
// the stage still survey; after it they are this task's `todo` ids, the tasks tab's until the plan has tasks. Only
// where the caller read the bucket (picks not undefined; null is not read yet, drawn as grey bars) and the entry names
// ids: with none, the TODO tab keeps the list rather than lose it.
export function handed(entry: Entry | null | undefined, picks: TodoPick[] | null | undefined): boolean {
  return !!entry && entry.stage !== 'survey' && picks !== undefined && list(entry.todo).length > 0
}
```

In `hooks/pane-status.ts`, replace the whole of `surveyBlock` (`:593-625`) with:

```ts
// pane-36: `moved` is how many picks the tasks tab holds now (handed), 0 while they are this tab's. Then the picks are
// not listed here: the head counts the other rows, and one row says where the picks went.
function surveyBlock(survey: Survey | null, inner: number, readsOpen: boolean, group: string | null, cur: string | null, moved: number, lang?: Lang): Row[] {
  if (survey === null) return [row('survey', title('survey', say(lang, 'survey.loading')))]
  const pad: Seg = { text: ' ' }
  const indent: Seg = { text: '   ' }
  const rest = survey.groups.flatMap((g) => g.rows).filter((t) => t.verdict !== 'now')
  const rows: Row[] = moved
    ? [row('survey', title('survey', pickSay(lang, 'others')), dim(` ${say(lang, 'survey.n', { n: rest.length })}`))]
    : [row('survey', title('survey', say(lang, 'survey.head')), dim(` ${say(lang, 'survey.n', { n: survey.picks.length })}`))]
  const item = (t: SurveyTodo, mark: string): void => {
    rows.push(...todoRows(t, mark, inner, cur))
  }
  if (moved) for (const t of wrap(pickSay(lang, 'moved', { n: moved }), inner - 1)) rows.push(row('survey', pad, dim(t)))
  else {
    if (!survey.picks.length) for (const t of wrap(say(lang, 'survey.none'), inner - 1)) rows.push(row('survey', pad, dim(t)))
    for (const t of survey.picks.slice(0, SHOW)) item(t, '○')
    if (survey.picks.length > SHOW) rows.push(row('survey', indent, dim(say(lang, 'survey.rest', { n: survey.picks.length - SHOW }))))
  }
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
```

In `hooks/pane-status.ts`, in `statusRows`, replace the two lines at `:1035-1036`:

```ts
  // F4: before a plan has tasks, the tasks block is the picks; the overview has them as its task block's row instead.
  if (!tasks.length && ids.length && tab !== 'overview') blocks.push(picksBlock(input.picks ?? null, ids, input.pkey ?? '', inner, !!folded.picks, lang))
```

with, in `hooks/pane-status.ts`:

```ts
  // F4, pane-36: before a plan has tasks, the tasks block is the picks once survey has handed them over (handed); the
  // terminal, with no tab, draws them at every stage. The overview has them as its task block's row instead.
  const moved = handed(entry, input.picks) ? ids.length : 0
  if (!tasks.length && ids.length && (moved || !tab) && tab !== 'overview') blocks.push(picksBlock(input.picks ?? null, ids, input.pkey ?? '', inner, !!folded.picks, lang))
```

In `hooks/pane-status.ts`, in `statusRows`, change the `surveyBlock` call (`:1054`) to pass `moved`:

```ts
    blocks.push(open ? detailBlock(open, whyOf(input.survey, open.id), inner, lang) : surveyBlock(input.survey, inner, !!folded.survey, input.todoGroup ?? null, input.todoCur ?? null, moved, lang))
```

In `hooks/pane-status.ts`, in the overview branch, replace the `JUMP` line (`:1102`):

```ts
    const JUMP: Record<string, Tab | 'gate'> = { gate: 'gate', task: 'tasks', away: 'tasks', limits: 'spend', spend: 'spend' }
```

with, in `hooks/pane-status.ts`:

```ts
    // pane-36: with a survey to show, the TODO block opens the TODO tab, where every entry of the round is listed; with
    // none it keeps its presses to the station's TODO panel.
    const JUMP: Record<string, Tab | 'gate'> = { gate: 'gate', task: 'tasks', away: 'tasks', limits: 'spend', spend: 'spend', ...(input.survey ? { todo: 'todo' as const } : {}) }
```

5. Run it and watch it pass, then the pane tests that draw the same tabs:

```sh
node --test tests/pane-picks-tab.test.js
node --test tests/pane-picks.test.js tests/pane-todo.test.js tests/pane-todo-svg.test.js tests/pane-todo-press.test.js tests/pane-survey.test.js tests/pane-status.test.js tests/pane.test.js tests/pane-svg.test.js
```

Expected: all pass. A failure that asserts `本輪 TODO` on the tasks tab at `stage: 'survey'` is the double listing the user ruled out — see Risks.

6. Commit `hooks/pane-status.ts`, `tests/pane-picks-tab.test.js` and the new `docs/90-agent/todo/pane-36.md`: `feat(pane): picks move from the TODO tab to Tasks after the survey gate`.

## Task 2: the pills follow the picks, and a pick is one press target

**Files:**
- Modify: `hooks/pane-svg.ts` — `tabCounts` (`:907-923`) moves the picks count by `handed`; `surveySvg` (`:450-472`) joins a pick's title and reason rows into one hit; the import line (`:9`) adds `handed`
- Read: `hooks/pane-status.ts` — `handed` from Task 1, `StatusInput.picks`/`entry`
- Read: `lib/probes/a11y.js` — `TAP` 44, why a 16px target is a finding
- Test: `tests/pane-todo.test.js`

**Interfaces:**
- Consumes: `handed(entry: Entry | null | undefined, picks: TodoPick[] | null | undefined): boolean` from Task 1 (`hooks/pane-status.ts`)
- Produces: none new — `tabCounts(input: StatusInput)` and `surveySvg(rows, cols, mark?, id?)` keep their signatures; an open-todo `Hit` may now be `2 * ROW_PX` tall

**Flows:** none — the Pane is drawn inside Claude Code; `design.md` has no flow table for this spec.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests.

In `tests/pane-todo.test.js`, at the end of the file, add:

```js
test('pane-33: a pick with a reason is one target over both its rows, 32px tall', async () => {
    const m = await hook('pane-status.ts');
    const svg = await hook('pane-svg.ts');
    const input = { id: ID, entry, others: [], plan: null, cols: 41, room: 200, now: NOW, tab: 'todo', survey: SURVEY, desktop: true };
    const list = svg.paneParts(input, m.statusRows(input), { client: true }).find((p) => p.id === 'survey');
    const picks = list.hits.filter((h) => h.act.press === 'open-todo');
    assert.deepEqual(picks.map((h) => h.act.id), ['todo-12', 'docs-23', 'ask-5']);
    for (const h of picks) assert.equal(h.h, 2 * svg.ROW_PX, h.name);
    assert.equal(picks[1].y, picks[0].y + picks[0].h, 'the next pick starts where the last one ends');
});

test('pane-36: the TODO pill counts the picks while survey holds them; handed on, the tasks pill counts them done of all', async () => {
    const svg = await hook('pane-svg.ts');
    const ids = ['todo-12', 'docs-23', 'ask-5'];
    const picks = ids.map((id, i) => ({ id, title: id, done: i === 0, missing: false }));
    const base = { id: ID, others: [], plan: null, cols: 41, room: 200, now: NOW, survey: SURVEY, picks };
    const at = (stage) => Object.assign({}, entry, { stage, todo: ids });
    assert.deepEqual(svg.tabCounts(Object.assign({}, base, { entry: at('survey') })), { todo: '3' });
    assert.deepEqual(svg.tabCounts(Object.assign({}, base, { entry: at('plan') })), { tasks: '1/3' });
    const plan = { name: 'p.md', done: [1], tasks: [{ n: 1, name: '一', user: false }, { n: 2, name: '二', user: false }] };
    assert.deepEqual(svg.tabCounts(Object.assign({}, base, { entry: at('build'), plan })), { tasks: '1/2' });
    assert.deepEqual(svg.tabCounts(Object.assign({}, base, { entry: at('plan'), picks: undefined })), { todo: '3' }, 'bucket unread: the TODO tab keeps them');
});
```

2. Run it and watch it fail:

```sh
node --test tests/pane-todo.test.js
```

Expected: the pane-33 test sees six open-todo hits of 16 px; the pane-36 test gets `{ todo: '3' }` at `plan`.

3. Write the implementation in `hooks/pane-svg.ts`.

In `hooks/pane-svg.ts`, in the import line from the status module (`:9`), add `handed` after `pickSay`:

```ts
import { TODO, GUARD, CONNECTED, FLAG, WHERE, INK, RAMP, stageColor, claimsOf, ago, DONE, OUT, TABS, RAILS, todoCount, TODO_STATES, pickSay, handed } from './pane-status.ts'
```

In `hooks/pane-svg.ts`, in `tabCounts`, replace `:917-921` (from `if (many) {` to the `out.todo` line) with:

```ts
  const moved = handed(input.entry, input.picks)
  if (many) {
    if (total!.total) out.tasks = `${total.done}/${total.total}`
  } else if (plan && plan.tasks.length) {
    out.tasks = `${plan.done.filter((n) => plan.tasks.some((t) => t.n === n)).length}/${plan.tasks.length}`
  } else if (moved && input.picks) {
    // pane-36: before a plan, a round handed to the tasks tab counts its picks there, done of all.
    out.tasks = `${input.picks.filter((p) => p.done).length}/${input.picks.length}`
  }
  // design-2 §2, pane-36: the TODO pill counts the survey's picks while they are the TODO tab's.
  if (input.survey && input.survey.picks.length && !moved) out.todo = String(input.survey.picks.length)
```

In `hooks/pane-svg.ts`, in `surveySvg`, replace the `rows.forEach` body (`:455-467`) with:

```ts
  rows.forEach((r, i) => {
    const s = r.segs.slice(1).find((g) => g.press === 'open-todo' || g.press === 'back-todo' || g.press === 'open-group')
    if (!s) return
    const act: Act = s.press === 'open-todo' ? { press: 'open-todo', id: s.arg ?? '' } : s.press === 'open-group' ? { press: 'open-group', group: s.arg ?? '' } : { press: 'back-todo' }
    // pane-33: a pick's title row and its reason row open the same TODO, so they are one target 32px tall rather than
    // two of 16 stacked; the tint and the pointer state cover both rows as one.
    const last = hits.length ? hits[hits.length - 1] : undefined
    const joins = !!last && act.press === 'open-todo' && last.act.press === 'open-todo' && last.act.id === act.id && last.y + last.h === i * ROW_PX
    const state = stateOf(mark, id, joins ? hits.length - 1 : hits.length)
    if (state) tint += `<rect x="0" y="${i * ROW_PX}" width="${W}" height="${ROW_PX}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}"/>`
    // The mockup's › on a pick's title row: not its reason row, and not a group head, which has its own chevron.
    if (act.press === 'open-todo' && (r.segs[2]?.text === '○' || r.segs[2]?.text === '·')) {
      const y = i * ROW_PX + ROW_PX / 2
      cue += `<polyline points="${W - 10},${r1(y - 4)} ${W - 6},${r1(y)} ${W - 10},${r1(y + 4)}" fill="none" stroke="${state ? LIT : WHERE}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`
    }
    if (joins && last) last.h += ROW_PX
    else hits.push({ x: 0, y: i * ROW_PX, w: W, h: ROW_PX, act, name: altOf([r.segs]), ...(act.press === 'back-todo' ? { key: 'Escape' } : {}) })
  })
```

4. Run it and watch it pass, then the files that read the same hits and counts:

```sh
node --test tests/pane-todo.test.js
node --test tests/pane-todo-svg.test.js tests/pane-todo-press.test.js tests/pane-svg-groups.test.js tests/pane-svg.test.js tests/pane-picks.test.js tests/pane-picks-tab.test.js tests/mockup-match.test.js
```

Expected: all pass; `tests/pane-todo-press.test.js:240` still finds the first button on `todo-12`, now one button a pick.

5. Commit `hooks/pane-svg.ts` and `tests/pane-todo.test.js`: `fix(pane): one press target a pick, pills follow the picks (pane-33, pane-36)`. pane-33 stays open: its completion condition needs the page writer and an a11y exemption outside this group (notes file).

## Coverage

| spec | task |
|---|---|
| 新問題，還沒立條目｜Pane 的本輪 TODO 在兩個分頁重複 — plan 先立條目 | Task 1 step 1 |
| hooks/pane-status.ts:1036 在計畫還沒有步驟時，於 Tasks 分頁畫「本輪 TODO k/n」— survey gate 答完前只在 TODO 分頁 | Task 1 |
| 答完後清單搬到 Tasks 分頁、帶完成記號，TODO 分頁只留其餘分組 | Task 1 (rows), Task 2 (pills) |
| TODO 分頁是看全部條目的地方，從總覽跳過去 | Task 1 (overview `JUMP` todo → todo) |
| plan 寫好後 Tasks 換成計畫步驟 | Task 1 (test: plan with tasks; existing `tasks.length` gate kept) |
| hooks/pane.ts:857 讓它在之後每一站都還在 | kept — the groups the TODO tab keeps need the survey after survey; `hooks/pane.ts` unchanged |
| pane-33 Pane TODO｜其餘畫面沒畫 — render 審查回 fix，原因是 328 寬的固定 SVG | Task 2 (one 32px target a pick, in `hooks/pane-svg.ts`); the page writer's fixed-px buttons and the 44px exemption are outside this group — notes file |
