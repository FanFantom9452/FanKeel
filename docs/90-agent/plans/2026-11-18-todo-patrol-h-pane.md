---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 H：Pane 圓環版 Implementation Plan

**Goal:** Draw the Pane's TODO and spend blocks as sweeping donuts, give the foot short labels on two rows, list every agent on the Agents tab under three folds with a Workflow's row reading its children's total, as the approved mockup shows — each task leaving the pane tests green.
**Architecture:** `hooks/pane-status.ts` keeps producing the rows (the terminal's text and the Desktop drawing's alt): the TODO block is made with or without a station and counts in 條 (Task 1); the overview keeps it and the Agents tab splits its tree into three fold heads (Task 3). `hooks/pane-svg.ts` turns rows into Svg: a shared donut (gateSvg's ring technique — one dash a part on one circle) for `todoSvg` and `spendSvg`, a spend list a press on a category opens (Task 2), and a two-row `footSvg` (Task 3). `hooks/pane.ts` reads TODO entries whatever the station and keeps the picked spend category (Task 2). Each task rewrites the old assertions its own change contradicts in `tests/pane-status.test.js`, `tests/pane-svg.test.js`, `tests/pane.test.js` and `tests/overview-parity.test.js`.
**Tech Stack:** Node >= 22.13 running `.ts` by type stripping (no compiler, no dependencies), `node:test`; the Claude Code engine's Svg + Client hit layers (`hooks/pane-tabs.ts`).
**Spec:** [../../../.fankeel/build/task-20261117T232931/design.md](../../../.fankeel/build/task-20261117T232931/design.md)
**Planned at:** f537ba8e8

Approved look: `.fankeel/build/2026-11-18-pane-foot-todo/mockup.html`; its generator `.fankeel/build/task-20261117T232931/scratch/gen-pane-foot-todo.js` (donut: lines 21-56, TODO block 58-117, spend 119-182, spend list 430-523) and `gen-pane-foot-todo.v2-bar.js` lines 128-227 (foot) hold the geometry ported below.

## Global Constraints

- `package.json` has no `dependencies` and no `devDependencies`: add none. `engines.node` is `>=22.13`.
- Hooks are TypeScript run by node's type stripping (tests `import()` the `.ts` file directly, `tests/pane-svg.test.js:7`): erasable syntax only — no `enum`, no `namespace`, no parameter properties. Nothing type-checks the files, so a type named in one task and used in another is kept equal by hand.
- `hooks/*.ts` style: two-space indent, no semicolons, single quotes, a comment above each function saying what it draws. Tests: `'use strict'`, four-space indent, semicolons, `node:test` + `node:assert/strict`.
- The mod cannot read `lib/` (`hooks/pane-status.ts:114`): nothing under `hooks/` imports from `lib/`.
- `OVERVIEW` (`hooks/pane-status.ts:116`) is mirrored by `lib/overview-fields.json` and `tests/overview-parity.test.js`: do not change the array; the TODO block is placed by the sort instead, and Task 3 rewrites the parity test's block lists to read past `todo`.
- `SVG_MAX = 131072` (`hooks/pane-svg.ts:16`); `CELL_PX = 8`, `ROW_PX = 16`: a drawing that carries hits is a whole number of 16px rows tall (`rowsOf`, `whole`). An over-long Svg falls back to rows (`draw`, `hooks/pane-svg.ts:850`).
- `tests/pane-lang.test.js:17-23`: ZH and EN carry the same keys and `{vars}`, and no EN string but `foot.lang` holds CJK.
- Every word the Pane draws comes from `hooks/pane-lang.ts`; `JOINED = /^(tab|fold|todo)\./` joins `both` as `中文(English)`, so new TODO words use the prefix `todos.`.
- Run the test files the task names; the parent runs `node scripts/suite.js --fast` before committing.
- Not edited by this group: `hooks/gate.js`, `scripts/sessions.js`, `tests/sessions-intercepts.test.js`, `lib/handoff.js` (a neighbour session), `docs/02-architecture/users.md` (group F).

## Risks

- `tests/pane.test.js`'s edits were read off the file at f537ba8e8, not run — Tasks 1, 2 and 3 — its terminal draws pass no tab (`hooks/pane.ts:1110`), so Task 1's `empty` head never reaches them, but Task 3's empty TODO ring and always-drawn boxes could move a Desktop overview assertion there that reading found none of (`:1391`/`:1395` are tab-less). Each task runs the whole file and reports a failure outside its listed edits with its line rather than bending the design to it.
- Whether Claude Desktop's Pane runs the CSS animation inside an Svg source is untested — Task 2 — the arcs carry `stroke-dashoffset` 0 at rest and the sweep lives only in the `<style>` (`DN_CSS`), so an Svg drawn without animation shows the static ring `gateSvg` already draws. `SWEEP` is the one switch; verify sets it `false` if the ring flickers.
- An Agents tab Svg runs about 400 characters an agent row (measured on `tests/pane-svg.test.js:896`'s tree at HEAD: 74 rows, 29,567 characters) — Task 3 — 362 rows would pass `SVG_MAX` and fall back to text, so `AGENT_LEVEL` is 20, not 40: the mockup's 17 agents all show and that tree draws 222 rows (about 89k).
- The Desktop overview of `tests/pane-svg.test.js:875` is 30 rows at HEAD (measured); the approved design adds the foot's second row (+2), the TODO ring and its blank row (+7) and a second row of boxes (+4 at most) — Task 3 — the bound becomes 44; Task 3 runs that test first after its change and reads the printed heights if it fails.
- The spend list closes on Esc through a hit's `key: 'Escape'`, matched against the engine's `e.key` (`hooks/pane-tabs.ts:45`) — Task 2 — unverified key name; the × and a second press close it whatever Esc does.
- The legend rows are 18px on a 16px hit grid (`hitAt` takes the cell centre) — Task 2 — the test presses each state's row at its first whole cell.

## Task 1: TODO rows in 條 whatever the station; who spent what; the new words

**Flows:** F1

**Files:**
- Modify: `hooks/pane-status.ts` — `todoCount`, `todoBlock` with or without a station and an `empty` head
- Modify: `hooks/pane-lang.ts` — the words Tasks 2 and 3 draw, ZH and EN
- Modify: `hooks/pane-agents.ts` — `SpendWho`, `spendWho`, `spendCats` takes the agents' titles and adds `who`
- Read: `tests/pane-lang.test.js` — `:17-23`, the key, `{vars}` and no-CJK checks the new words must pass
- Test: `tests/pane-todo-donut.test.js`
- Test: `tests/pane-status.test.js` — rewrites `:575-605`, `:614`, `:643`
- Test: `tests/pane.test.js` — rewrites `:1439`, `:1444-1445`, `:1452`, `:1465`, `:1482`, `:1500`, `:1529`, `:1550-1553` (the terminal labels gain ` 條`)

**Interfaces:**
- Consumes: none
- Produces: `SpendWho = Record<'main' | 'foreground' | 'background' | 'workflow', { title: string; usd: number }[]>`, `spendWho(main: Spend | null, agents: { id: string; spend: Spend | null; workflow: boolean }[], calls: Calls, titles: Map<string, string>): SpendWho` and `spendCats(main, agents, calls, titles?: Map<string, string>): SpendCats` with `SpendCats.who?: SpendWho`, in `hooks/pane-agents.ts`; `todoCount(n: number, lang?: Lang): string` in `hooks/pane-status.ts` (`8 條`, English `8`); `todoBlock(todos, pkey, inner, folded, lang, station: boolean, empty: boolean)`, called with `empty = tab === 'overview'`; Word keys `todos.word`, `todos.aside`, `todos.none`, `todos.hint`, `todos.open`, `fold.agRun`, `fold.agDone`, `fold.agWf`, `agents.total`, `spend.aside`, `spend.pick`, `spend.close`, `spend.nobody`, `foot.model`, `foot.think`, `foot.short`, `foot.stationSay`, `foot.idleLong`, `foot.idleShort`, `foot.langShort`, `foot.langSay`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/pane-todo-donut.test.js`, write:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);

test('todoCount carries 條 in Chinese and none in English', async () => {
    const { todoCount } = await load('pane-status');
    assert.equal(todoCount(56), '56 條');
    assert.equal(todoCount(1422, 'zh'), '1,422 條');
    assert.equal(todoCount(8, 'en'), '8');
});

test('the new words exist in Chinese and English, and both keeps todos.* Chinese', async () => {
    const { say, STRINGS } = await load('pane-lang');
    for (const k of ['todos.word', 'todos.aside', 'todos.none', 'todos.hint', 'todos.open', 'fold.agRun', 'fold.agDone', 'fold.agWf', 'agents.total', 'spend.aside', 'spend.pick', 'spend.close', 'spend.nobody', 'foot.model', 'foot.think', 'foot.short', 'foot.stationSay', 'foot.idleLong', 'foot.idleShort', 'foot.langShort', 'foot.langSay']) {
        assert.equal(typeof STRINGS.zh[k], 'string', k);
        assert.equal(typeof STRINGS.en[k], 'string', k);
    }
    assert.equal(say('both', 'todos.word'), '條');
    assert.equal(say('zh', 'foot.langShort'), 'EN');
    assert.equal(say('both', 'fold.agWf'), 'Workflow 步驟(Workflow steps)');
    assert.equal(say('zh', 'agents.total', { v: '1.16' }), '共 $1.16');
    assert.equal(say('en', 'agents.total', { v: '1.16' }), 'total $1.16');
});

test('spendWho files each priced agent as spendCats does, largest first, and leaves the unpriced out; spendCats carries it only with titles', async () => {
    const { spendWho, spendCats } = await load('pane-agents');
    const calls = { async: new Map([['b1', true], ['f1', false]]), reports: { agent: 0, workflow: 0 } };
    const s = (usd) => ({ peak: 0, usd, written: 0 });
    const who = spendWho(s(4), [{ id: 'b1', spend: s(1), workflow: false }, { id: 'f1', spend: s(2), workflow: false }, { id: 'w1', spend: s(3), workflow: true }, { id: 'w2', spend: s(5), workflow: true }, { id: 'x', spend: s(null), workflow: true }], calls, new Map([['b1', 'reader']]));
    assert.deepEqual(who, { main: [{ title: '', usd: 4 }], foreground: [{ title: 'f1', usd: 2 }], background: [{ title: 'reader', usd: 1 }], workflow: [{ title: 'w2', usd: 5 }, { title: 'w1', usd: 3 }] });
    assert.equal(spendCats(s(4), [], calls).who, undefined);
    assert.deepEqual(spendCats(s(4), [], calls, new Map()).who.main, [{ title: '', usd: 4 }]);
});
```

Rewrite the old TODO assertions at HEAD to the new design. In `tests/pane-status.test.js`, replace the whole test at `:575-605` (`'the TODO block is a fold head counting the open entries, then a Button …'`) with:

```js
test('the TODO block is a fold head counting the open entries in 條, then each state that has entries: with a station a Button opening the station on that state, with none grey words and one hint row; no title is listed', async () => {
    const m = await load();
    const url = 'http://127.0.0.1:28888/';
    const pkey = 'F:/ws/app';
    const todos = [...Array.from({ length: 8 }, (_, i) => ({ id: 'r-' + (i + 1), title: 'ready ' + (i + 1), state: 'ready' })),
        { id: 'b-1', title: 'blocked 1', state: 'blocked' }, { id: 'w-1', title: 'watch 1', state: 'watch' }];
    const at = '#/p/F%3A%2Fws%2Fapp/todo/';
    const sp = { text: ' ' };
    const keys = [
        { text: '可做 8 條', press: 'todo', to: at + 'state%3Aready' },
        { text: '卡住 1 條', press: 'todo', to: at + 'state%3Ablocked' },
        { text: '觀察 1 條', press: 'todo', to: at + 'state%3Awatch' },
    ];
    const head = { text: '▾ 待辦 10 條', color: SECOND, bold: true, press: 'fold', fold: 'todo' };
    // Wide: the three counts share one row, and `Needs a decision 0` is not drawn. Narrow: rows of two.
    assert.deepEqual(body(status(m, { station: url, todos, pkey, cols: 100 }), 'todo'), [[head], [keys[0], sp, keys[1], sp, keys[2]]]);
    assert.deepEqual(body(status(m, { station: url, todos, pkey, cols: 30 }), 'todo'), [[head], [keys[0], sp, keys[1]], [keys[2]]]);
    assert.ok(!text(status(m, { station: url, todos, pkey, cols: 100 }), 'todo').join('\n').includes('待決定'));
    for (const cols of [20, 30, 41, 60, 100]) {
        const rows = status(m, { station: url, todos, pkey, cols });
        assert.ok(drawn(rows, 'todo').length <= 3, cols + ': ' + text(rows, 'todo').join(' | '));
        assert.ok(!text(rows, 'todo').join('\n').includes('ready 1'));
        assert.ok(!rows.flatMap((r) => r.segs).some((s) => s.press === 'todoState'));
    }
    // Folded: the head alone. No station: grey counts and one hint row, no count pressed. No entries: no block.
    assert.deepEqual(text(status(m, { station: url, todos, pkey, folded: { todo: true } }), 'todo'), ['▌▸ 待辦 10 條']);
    const off = status(m, { station: null, todos, pkey });
    assert.deepEqual(text(off, 'todo'), ['▌▾ 待辦 10 條', ' 可做 8 條 卡住 1 條 觀察 1 條', ' 開監控站後，點一類看清單']);
    assert.ok(!off.flatMap((r) => r.segs).some((s) => s.press === 'todo'));
    assert.deepEqual(drawn(status(m, { station: url, todos: [], pkey }), 'todo'), []);
    assert.deepEqual(m.TODO_STATES.map((s) => s[0]), ['ready', 'decision', 'blocked', 'watch']);
});
```

In `tests/pane-status.test.js` `:614`, replace `assert.deepEqual(text(rows(full - 1), 'todo'), ['▌▾ 待辦 3 · 列數不夠']);` with:

```js
    assert.deepEqual(text(rows(full - 1), 'todo'), ['▌▾ 待辦 3 條 · 列數不夠']);
```

In `tests/pane-status.test.js` `:643`, replace `assert.deepEqual(text(folded, 'todo'), ['▌▸ 待辦 1']);` with:

```js
    assert.deepEqual(text(folded, 'todo'), ['▌▸ 待辦 1 條']);
```

In `tests/pane.test.js` `:1439`, replace `const counts = ['▾ 待辦 8', '可做 3', '待決定 1', '卡住 2', '觀察 2', '開啟 station', '換語言：中→EN'];` with:

```js
    const counts = ['▾ 待辦 8 條', '可做 3 條', '待決定 1 條', '卡住 2 條', '觀察 2 條', '開啟 station', '換語言：中→EN'];
```

In `tests/pane.test.js` `:1444-1445`, replace `await press('可做 3');` / `await press('卡住 2');` with:

```js
    await press('可做 3 條');
    await press('卡住 2 條');
```

In `tests/pane.test.js` `:1452`, replace `assert.deepEqual(from(await draw()), ['▸ 待辦 8', '開啟 station', '換語言：中→EN']);` with:

```js
    assert.deepEqual(from(await draw()), ['▸ 待辦 8 條', '開啟 station', '換語言：中→EN']);
```

In `tests/pane.test.js` `:1465`, replace `const pressed = (await draw()).find((b) => b.props.label === '可做 1').props.onPress({ surface: 'terminal' });` with:

```js
    const pressed = (await draw()).find((b) => b.props.label === '可做 1 條').props.onPress({ surface: 'terminal' });
```

In `tests/pane.test.js` `:1482`, replace `await (await draw()).find((b) => b.props.label === '可做 1').props.onPress({ surface: 'terminal' });` with:

```js
    await (await draw()).find((b) => b.props.label === '可做 1 條').props.onPress({ surface: 'terminal' });
```

In `tests/pane.test.js` `:1500`, replace `const ready = labels.find((b) => b.props.label === '可做 1');` with:

```js
    const ready = labels.find((b) => b.props.label === '可做 1 條');
```

In `tests/pane.test.js` `:1529`, replace `assert.ok(after.includes('可做 1') && !after.includes('one, renamed'), after.join(' | '));` with:

```js
    assert.ok(after.includes('可做 1 條') && !after.includes('one, renamed'), after.join(' | '));
```

In `tests/pane.test.js`, replace `:1550-1553` (from `assert.ok(labels.includes('▾ 待辦 ' + open), …` through the `assert.deepEqual(labels.slice(…), want);` line) with:

```js
    const head = '▾ 待辦 ' + open.toLocaleString('en-US') + ' 條';
    assert.ok(labels.includes(head), labels.join(' | '));
    const want = [['ready', '可做'], ['decision', '待決定'], ['blocked', '卡住'], ['watch', '觀察']]
        .map(([s, l]) => [l, all.filter((e) => e.state === s).length]).filter(([, n]) => n > 0).map(([l, n]) => l + ' ' + n.toLocaleString('en-US') + ' 條');
    assert.deepEqual(labels.slice(labels.indexOf(head) + 1, labels.indexOf('開啟 station')), want);
```

2. Run them and watch them fail.

```
node --test tests/pane-todo-donut.test.js tests/pane-status.test.js
```

3. Write the words. In `hooks/pane-lang.ts`, in `ZH` after `'todo.watch': '觀察',` add:

```ts
  // hooks/pane-svg.ts todoSvg and the terminal TODO block (.fankeel/build/2026-11-18-pane-foot-todo/mockup.html):
  // the unit after a count, the block's aside, its empty line, its hint with no station and a state's press name
  'todos.word': '條',
  'todos.aside': '這個專案的待辦',
  'todos.none': '沒有待處理的項目',
  'todos.hint': '開監控站後，點一類看清單',
  'todos.open': '{w} {n}，在監控站打開',
  // the Agents tab's three folds, and a Workflow row's total of its steps (its script runs no model)
  'fold.agRun': '在跑',
  'fold.agDone': '完成',
  'fold.agWf': 'Workflow 步驟',
  'agents.total': '共 ${v}',
  // hooks/pane-svg.ts spendSvg: the aside, the hint under the ring on the spend tab, the list's × and an empty list
  'spend.aside': '這個任務',
  'spend.pick': '點一類，列出是誰花的；再點一次或按 Esc 收起',
  'spend.close': '收起{w}的明細',
  'spend.nobody': '這一類還沒有花費',
  // hooks/pane-svg.ts footSvg's short labels and what its two buttons say to a reader
  'foot.model': '模型',
  'foot.think': '思考',
  'foot.short': '監控站',
  'foot.stationSay': '打開監控站，看所有對話',
  'foot.idleLong': '監控站沒開 · 輸入 /fankeel',
  'foot.idleShort': '監控站沒開 · /fankeel',
  'foot.langShort': 'EN',
  'foot.langSay': '介面改成英文',
```

In `hooks/pane-lang.ts`, in `EN` after `'todo.watch': 'Watch',` add (no CJK: `tests/pane-lang.test.js:21`):

```ts
    'todos.word': '',
    'todos.aside': "this project's TODO",
    'todos.none': 'nothing open',
    'todos.hint': 'open the station to list a state',
    'todos.open': '{w} {n}, open in the station',
    'fold.agRun': 'Running',
    'fold.agDone': 'Done',
    'fold.agWf': 'Workflow steps',
    'agents.total': 'total ${v}',
    'spend.aside': 'this task',
    'spend.pick': 'Press a category to list who spent it; again or Esc closes',
    'spend.close': 'Close the {w} list',
    'spend.nobody': 'Nothing spent here yet',
    'foot.model': 'model',
    'foot.think': 'effort',
    'foot.short': 'Station',
    'foot.stationSay': 'Open the station to see every session',
    'foot.idleLong': 'No station · type /fankeel',
    'foot.idleShort': 'No station · /fankeel',
    'foot.langShort': 'Both',
    'foot.langSay': 'Show both languages',
```

In `hooks/pane-lang.ts`, in `BOTH_OWN` after `'spend.none': '尚無資料(No data)',` add:

```ts
  'foot.langShort': '中',
  'foot.langSay': '介面改回中文(Chinese)',
```

4. Write the rows. In `hooks/pane-status.ts`, replace the comment above `todoBlock` and the whole function (`:507-531`) with:

```ts
// A count of TODO entries with its unit: `8 條`, in English `8`.
export function todoCount(n: number, lang?: Lang): string {
  const w = say(lang, 'todos.word')
  return `${n.toLocaleString('en-US')}${w ? ` ${w}` : ''}`
}

// The project's open TODO entries under a fold head that counts them in 條, then each state that has entries with
// its count: with a station up a Button opening the station's TODO panel on that state's group
// (`todo/state:<state>`, the id assets/station/station.js gives the group's heading), with none grey words and one
// grey row saying the station opens them. A state with none is not drawn. The counts share one row when they fit
// `inner` and fall to rows of two when they do not. No entries, no block — but where `empty` (the overview, whose
// Desktop drawing is the empty ring) the head alone.
function todoBlock(todos: TodoEntry[], pkey: string, inner: number, folded: boolean, lang: Lang | undefined, station: boolean, empty: boolean): Row[] {
  if (!todos.length && !empty) return []
  const at = `#/p/${encodeURIComponent(pkey)}/todo`
  const rows = [row('todo', head('todo', folded, `${say(lang, 'fold.todo')} ${todoCount(todos.length, lang)}`))]
  if (folded || !todos.length) return rows
  const keys = TODO_STATES.flatMap(([state, word]): Seg[] => {
    const n = todos.filter((t) => t.state === state).length
    const text = `${say(lang, word)} ${todoCount(n, lang)}`
    return n ? [station ? { text, press: 'todo', to: `${at}/${encodeURIComponent(`state:${state}`)}` } : dim(text)] : []
  })
  const gap: Seg = { text: ' ' }
  const spread = (ks: Seg[]): Seg[] => ks.flatMap((k, i) => (i ? [gap, k] : [k]))
  // The terminal draws a Button four cells wider than its label.
  const cells = keys.reduce((sum, k) => sum + width(k.text) + (k.press ? 4 : 0), 0) + keys.length - 1
  if (cells <= inner) rows.push(row('todo', ...spread(keys)))
  else for (let i = 0; i < keys.length; i += 2) rows.push(row('todo', ...spread(keys.slice(i, i + 2))))
  if (!station) rows.push(row('todo', dim(cut(say(lang, 'todos.hint'), inner))))
  return rows
}
```

In `hooks/pane-status.ts` `statusRows`, replace the two lines under `// With no station up nothing opens a TODO` (`:774-775`) with:

```ts
  // The TODO block whatever the station: with none up its counts are words. The overview (Task 3 keeps it) makes it at 0.
  const todo = todoBlock(input.todos ?? [], input.pkey ?? '', inner, !!folded.todo, lang, !!input.station, tab === 'overview')
```

5. Write who spent what. In `hooks/pane-agents.ts`, right above the comment over `spendCats`, add:

```ts
// Who each category's dollars went to, split as spendCats splits them: the main session titled '', each priced agent
// by its title in `titles` (else its id), largest first. An unpriced agent is left out: it has no dollars to list.
export type SpendWho = Record<'main' | 'foreground' | 'background' | 'workflow', { title: string; usd: number }[]>
export function spendWho(main: Spend | null, agents: { id: string; spend: Spend | null; workflow: boolean }[], calls: Calls, titles: Map<string, string>): SpendWho {
  const who: SpendWho = { main: [], foreground: [], background: [], workflow: [] }
  if (main && typeof main.usd === 'number') who.main.push({ title: '', usd: main.usd })
  for (const a of agents) {
    if (!a.spend || typeof a.spend.usd !== 'number') continue
    const k = a.workflow ? 'workflow' : calls.async.get(a.id) === true ? 'background' : 'foreground'
    who[k].push({ title: titles.get(a.id) ?? a.id, usd: a.spend.usd })
  }
  for (const k of Object.keys(who) as (keyof SpendWho)[]) who[k].sort((x, y) => y.usd - x.usd)
  return who
}
```

In `hooks/pane-agents.ts`, replace the `SpendCats` type line with:

```ts
// who: spendWho's split, present only when spendCats was given the agents' titles (hooks/pane.ts gives them).
export type SpendCats = { main: SpendCat | null; foreground: SpendCat | null; background: SpendCat | null; workflow: SpendCat | null; total: number; who?: SpendWho }
```

and in `hooks/pane-agents.ts`, change `spendCats`'s signature to `export function spendCats(main: Spend | null, agents: { id: string; spend: Spend | null; workflow: boolean }[], calls: Calls, titles?: Map<string, string>): SpendCats {` and replace its last line (the `return { main: cat('main', 0), …`) with:

```ts
  const out: SpendCats = { main: cat('main', 0), foreground: cat('foreground', 1), background: cat('background', 2), workflow: cat('workflow', 3), total: Math.round(total * 1e6) / 1e6 }
  return titles ? { ...out, who: spendWho(main, agents, calls, titles) } : out
```

6. Run them and watch them pass, then the pane tests this change can reach.

```
node --test tests/pane-todo-donut.test.js tests/pane-status.test.js tests/pane-lang.test.js tests/pane-agents.test.js tests/pane-svg.test.js tests/pane.test.js
```

All must pass. A `tests/pane.test.js` failure outside the step-1 edits is reported with its line, not patched past the design.

7. Commit: `feat(pane): TODO rows in 條 with or without a station; who spent what`.

## Task 2: The donuts — TODO and spend — and the spend list

**Flows:** F1

**Files:**
- Modify: `hooks/pane-svg.ts` — donut helpers, `todoSvg`, `spendSvg` as a donut with picks and a list, `Act` `spend`, the `todo` and spend branches of `paneParts`
- Modify: `hooks/pane.ts:641-1150` — `todosOf` whatever the station, the agents' titles to `spendCats`, `spendSel` in `State`, the `spend` press
- Read: `hooks/pane-agents.ts` — `SpendCats.who`, `SpendWho` (Task 1)
- Read: `hooks/pane-status.ts` — `todoCount`, `TODO_STATES`, `TodoEntry`, `DONE`, `GUARD`, `FLAG` (Task 1)
- Read: `hooks/pane-lang.ts` — the `todos.*` and `spend.*` words (Task 1)
- Read: `hooks/pane-tabs.ts` — how a hit's `key` is matched (`:45`)
- Test: `tests/pane-spend-donut.test.js`
- Test: `tests/pane-svg.test.js` — rewrites `:647-655`
- Test: `tests/pane.test.js` — rewrites `:1474`, `:1486` (with no station the TODO block is grey counts under its `fold-todo` head)

**Interfaces:**
- Consumes: `todoCount(n: number, lang?: Lang): string`; `spendCats(main, agents, calls, titles?)` and `SpendCats.who?: SpendWho`; Word keys `todos.word`, `todos.aside`, `todos.none`, `todos.hint`, `todos.open`, `spend.aside`, `spend.pick`, `spend.close`, `spend.nobody` (Task 1)
- Produces: `todoSvg(todos: TodoEntry[], pkey: string, station: boolean, cols: number, lang?: Lang, mark?: Mark): { source: string; alt: string; hits: Hit[] }`; `spendSvg(cats: SpendCats, cols: number, lang?: Lang, o?: { pick?: boolean; sel?: string | null; mark?: Mark }): { source: string; alt: string; head: string; hits: Hit[] }`, its list read from `cats.who`; `Act` adds `{ press: 'spend'; cat: string | null }`; `paneParts` `more` adds `spendSel?: string | null`; a `todo` block drawn by a Client is the `todoSvg` part (id `todo` when it has hits); `SWEEP` in `hooks/pane-svg.ts`

**Dispatch:** implementer, opus — the arc lengths, sweep timing and 18px rows on a 16px hit grid have to be reasoned against the mockup's geometry, not transcribed.

1. Write the failing test. In `tests/pane-spend-donut.test.js`, write:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const NOW = Date.parse('2026-11-18T06:00:00.000Z');
const entry = { task: 'TODO 全表盤點', stage: 'plan', active: true, route: ['survey', 'design', 'plan'], updated: new Date(NOW).toISOString() };
const todos = (r, d, b, w) => [['ready', r], ['decision', d], ['blocked', b], ['watch', w]]
    .flatMap(([state, n]) => Array.from({ length: n }, (_, i) => ({ id: state + i, title: state + ' ' + i, state })));
// No tab: the rows as the terminal makes them, drawn by a Client (Task 3 puts the block on the overview).
const base = { id: 'f0a58f35-0000-4000-8000-000000000000', entry, others: [], plan: null, cols: 41, room: 400, now: NOW, pkey: 'F:/ws' };
const arcs = (src) => [...src.matchAll(/class="dn-arc" stroke-dasharray="([\d.]+) /g)].map((m) => Number(m[1]));
const cat = (usd) => ({ usd, share: null, reports: 0 });

const drawnParts = async (over) => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = { ...base, ...over };
    return paneParts(input, statusRows(input), { client: true });
};

test('station off: the TODO block is a drawing, four arcs and 56 條, no hits', async () => {
    const parts = await drawnParts({ station: null, todos: todos(8, 10, 7, 31) });
    const todo = parts.find((p) => 'source' in p && p.source.includes('TODO 56 條'));
    assert.ok(todo, 'a todo drawing');
    assert.equal(arcs(todo.source).length, 4);
    assert.ok(todo.source.includes('開監控站後'));
    assert.equal(todo.hits, undefined);
});

test('station up: each state with entries is a station press on its group, and its first cell hits it', async () => {
    const { hitAt } = await load('pane-svg');
    const parts = await drawnParts({ station: 'http://127.0.0.1:28888/', todos: todos(8, 10, 0, 31) });
    const todo = parts.find((p) => p.id === 'todo');
    assert.deepEqual(todo.hits.map((h) => h.act.to), ['#/p/F%3A%2Fws/todo/state%3Aready', '#/p/F%3A%2Fws/todo/state%3Adecision', '#/p/F%3A%2Fws/todo/state%3Awatch']);
    assert.equal(arcs(todo.source).length, 3);
    for (const h of todo.hits) assert.equal(hitAt(todo.hits, 13, Math.ceil(h.y / 16)), h);
});

test('spendSvg: three categories, three arcs whose lengths go as their dollars', async () => {
    const { spendSvg } = await load('pane-svg');
    const s = spendSvg({ main: cat(6), foreground: null, background: cat(3), workflow: cat(1), total: 10 }, 41, 'zh');
    const ls = arcs(s.source);
    assert.equal(ls.length, 3);
    assert.ok(Math.abs(ls[0] / ls[1] - 2) < 0.02, ls.join());
    assert.ok(Math.abs(ls[0] / ls[2] - 6) < 0.1, ls.join());
    assert.equal(s.head, '已知 $10.00');
    assert.ok(s.source.includes('尚無資料'));
    assert.ok(s.source.includes('@keyframes dn-sweep') && s.source.includes('prefers-reduced-motion'));
});

test('spend tab: a known category is a spend press; picked, the others dim and its list opens largest first with a × on Escape', async () => {
    const { spendSvg } = await load('pane-svg');
    const who = { main: [{ title: '', usd: 6 }], foreground: [], background: [{ title: 'reader b', usd: 1 }, { title: 'reader a', usd: 2 }], workflow: [{ title: 'step', usd: 1 }] };
    const cats = { main: cat(6), foreground: null, background: cat(3), workflow: cat(1), total: 10, who };
    const rest = spendSvg(cats, 41, 'zh', { pick: true });
    assert.deepEqual(rest.hits.map((h) => h.act), [{ press: 'spend', cat: 'main' }, { press: 'spend', cat: 'background' }, { press: 'spend', cat: 'workflow' }]);
    assert.ok(rest.source.includes('點一類，列出是誰花的'));
    const open = spendSvg(cats, 41, 'zh', { pick: true, sel: 'background' });
    assert.equal(open.source.split('opacity="0.35"').length - 1, 3);
    assert.ok(open.source.indexOf('reader a') < open.source.indexOf('reader b'));
    const close = open.hits[open.hits.length - 1];
    assert.deepEqual([close.act, close.key], [{ press: 'spend', cat: null }, 'Escape']);
    assert.ok(!open.source.includes('點一類，列出是誰花的'));
});
```

Rewrite the old empty-card assertions at HEAD. In `tests/pane-svg.test.js`, in the test `'borders are 3:1 and grey words 4.5:1 …'`, replace lines `:647-652` (the comment `// The empty ("No data") spend card: …` through `assert.match(empty, /fill="#878787" font-size="20" font-weight="700">/);`) with:

```js
    // The empty ("No data") spend row: a LINE dashed square, and its #878787 words 4.63:1 on dark, 3.41:1 on light,
    // so the style darkens them to #616161 (5.88:1) there.
    const empty = spendSvg({ main: { usd: 0.5, share: 100, reports: 0 }, foreground: null, background: null, workflow: null, total: 0.5 }, 41).source;
    assert.match(empty, /fill="none" stroke="#7a7a7a" stroke-width="1" stroke-dasharray="2 2"\/>/);
    assert.match(empty, /fill="#878787"[^>]*>尚無資料</);
```

The three `contrast` lines and the `[fill="#878787"]` line after it (`:653-655`) stay. The alt tests (`:664`, `:704`) stay: `spendSvg` keeps the old alt words `<name> <share> <dollars>`.

In `tests/pane.test.js`, replace the title line at `:1474` (`test('the TODO entries are the entry\'s project\'s, keyed root/project, and with no station there is no TODO block', async () => {`) with:

```js
test('the TODO entries are the entry\'s project\'s, keyed root/project, and with no station the TODO block is grey counts with no Button', async () => {
```

In `tests/pane.test.js` `:1486`, replace `assert.deepEqual((await draw()).map((b) => b.props.key), ['fold-task', 'fold-route', 'lang']);` with:

```js
    assert.deepEqual((await draw()).map((b) => b.props.key), ['fold-task', 'fold-route', 'fold-todo', 'lang']);
```

2. Run them and watch them fail.

```
node --test tests/pane-spend-donut.test.js tests/pane-svg.test.js
```

3. Write the donut. In `hooks/pane-svg.ts`, change the imports: add `todoCount, TODO_STATES` to the value import from hooks/pane-status.ts, `TodoEntry` to the type import from it, and `SpendWho` to the type import from hooks/pane-agents.ts. In `ICON` add the Lucide x:

```ts
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
```

In `hooks/pane-svg.ts`, replace the `Act` type (`:189`) with:

```ts
export type Act = { press: 'fold'; fold: Fold } | { press: 'lang' } | { press: 'station'; to: string } | { press: 'tab'; tab: Tab } | { press: 'agent'; id: string } | { press: 'spend'; cat: string | null }
```

In `hooks/pane-svg.ts`, replace the block from `// The four spend categories hooks/pane-agents.ts spendCats counts` through the end of `spendSvg` (`:553-616`) with:

```ts
// The donut (gen-pane-foot-todo.js DN_*, the approved mockup): gateSvg's ring — a DIM track, then each part one dash
// (stroke-dasharray "length circumference") on the same circle, turned to its start with rotate(-90 + start), 2px of
// track between parts, none shorter than 3px. Each part sweeps in after the one before, its start and end read off
// an ease-out curve, DN_MS in all. The sweep is only the <style>: at rest every arc is drawn whole, so an Svg that
// does not animate, or drops the style, shows the static ring, and prefers-reduced-motion draws it at rest.
// SWEEP false leaves the style out (verify sets it if Claude Desktop's Pane draws the sweep badly).
export const SWEEP = true
const DN_R = 34, DN_SW = 11, DN_CX = 40, DN_CY = 48, DN_MS = 800, DN_X0 = 96, DN_TOP = 24, DN_ROW = 18, DN_H = 96
const DN_CSS = '<style>.dn-arc { stroke-dashoffset: 0; animation: dn-sweep var(--t) linear var(--d) both; } @keyframes dn-sweep { from { stroke-dashoffset: var(--len); } to { stroke-dashoffset: 0; } } @media (prefers-reduced-motion: reduce) { .dn-arc { animation: none; } }</style>'
const dnT = (p: number): number => 1 - Math.cbrt(1 - Math.min(1, Math.max(0, p)))
const dnTrack = (): string => `<circle cx="${DN_CX}" cy="${DN_CY}" r="${DN_R}" stroke-width="${DN_SW}" fill="none" stroke="${DIM}"/>`
// The arcs of `parts` ([key, value > 0, ink]) by key.
function dnArcs(parts: [string, number, string][]): Record<string, string> {
  const C = 2 * Math.PI * DN_R
  const total = parts.reduce((s, [, v]) => s + v, 0)
  const gap = parts.length > 1 ? 2 : 0
  const avail = C - gap * parts.length
  const ls = parts.map(([, v]) => Math.max(3, (avail * v) / total))
  ls[ls.indexOf(Math.max(...ls))] -= ls.reduce((s, v) => s + v, 0) - avail
  const out: Record<string, string> = {}
  let at = gap / 2
  parts.forEach(([k, , ink], i) => {
    const L = r1(ls[i])
    const t0 = Math.round(DN_MS * dnT(at / C))
    const t1 = Math.round(DN_MS * dnT((at + ls[i]) / C))
    out[k] = `<circle cx="${DN_CX}" cy="${DN_CY}" r="${DN_R}" stroke-width="${DN_SW}" fill="none" stroke="${ink}" class="dn-arc" stroke-dasharray="${L} ${r1(C)}" transform="rotate(${r1(-90 + (360 * at) / C)} ${DN_CX} ${DN_CY})" style="--len: ${L}; --d: ${t0}ms; --t: ${Math.max(60, t1 - t0)}ms"/>`
    at += ls[i] + gap
  })
  return out
}
// The ring's centre, titled `say`: one figure with a small word under it, or (`over`) the word over a smaller figure.
function dnCentre(big: string, small: string, say: string, over = false): string {
  const fig = (y: number, size: number): string => `<text x="${DN_CX}" y="${y}" fill="${LIT}" font-size="${size}" font-weight="700" text-anchor="middle">${esc(big)}</text>`
  const inner = over ? text(DN_CX, DN_CY - 6, small, { anchor: 'middle' }) + fig(DN_CY + 11, 13) : fig(DN_CY + 3, 16) + (small ? text(DN_CX, DN_CY + 19, small, { anchor: 'middle' }) : '')
  return `<g><title>${esc(say)}</title>${inner}</g>`
}
// A legend row's colour square, or a dashed one where it has nothing.
const dnSq = (y: number, ink: string): string => sq(DN_X0, y + 5, ink)
const dnNone = (y: number): string => `<rect x="${DN_X0 + 0.5}" y="${y + 5.5}" width="7" height="7" rx="1.5" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="2 2"/>`
// A legend row's tint where it is pressed or picked.
const dnTint = (y: number, W: number, op: number): string => `<rect x="${DN_X0 - 4}" y="${y}" width="${W - DN_X0 + 4}" height="${DN_ROW}" rx="4" fill="${WHERE}" fill-opacity="${op}"/>`
// The block's head: its name bold at DN_X0 and its aside at the right end where both fit.
function dnHead(name: string, aside: string, W: number): string {
  return text(DN_X0, 14, name, { fill: LIT, bold: true }) + (DN_X0 + px(name) + 16 + px(aside) <= W ? text(W, 14, aside, { anchor: 'end' }) : '')
}
const dnDoc = (W: number, h: number, b: string): string => svgDoc(W, rowsOf(h) * ROW_PX, (SWEEP ? DN_CSS : '') + b)

// The four TODO states' inks: ready DONE, decision GUARD, blocked FLAG, watch a blue apart from all three.
const TODO_INK: Record<string, string> = { ready: DONE, decision: GUARD, blocked: FLAG, watch: '#5f87af' }
// The TODO block (F1): a donut of the four states' counts, the total and 條 in its centre, a legend row a state — its
// colour, its name, its count in 條. Station up, a state with entries is a press opening that state's group in the
// station's TODO panel, a › at its row's end; station off, the same rows and one grey line under them. A state with
// none is a dashed square and no arc. No entries: the grey track, 0 in the centre and one line beside it.
export function todoSvg(todos: TodoEntry[], pkey: string, station: boolean, cols: number, lang?: Lang, mark?: Mark): { source: string; alt: string; hits: Hit[] } {
  const W = paneW(cols)
  const n = (k: string): number => todos.filter((t) => t.state === k).length
  const total = TODO_STATES.reduce((s, [k]) => s + n(k), 0)
  const word = say(lang, 'todos.word')
  const hits: Hit[] = []
  let b = dnTrack() + dnHead('TODO', say(lang, 'todos.aside'), W)
  if (!total) {
    const none = `${todoCount(0, lang)} · ${say(lang, 'todos.none')}`
    b += dnCentre('0', word, `TODO ${none}`) + text(DN_X0, DN_TOP + 13, fitPx(none, W - DN_X0))
    return { source: dnDoc(W, DN_H, b), alt: `TODO ${none}`, hits }
  }
  const arcs = dnArcs(TODO_STATES.filter(([k]) => n(k) > 0).map(([k]): [string, number, string] => [k, n(k), TODO_INK[k]]))
  b += dnCentre(total.toLocaleString('en-US'), word, `TODO ${todoCount(total, lang)}`)
  const said: string[] = []
  TODO_STATES.forEach(([k, w], i) => {
    const y = DN_TOP + i * DN_ROW
    const v = n(k)
    const press = station && v > 0
    const state = press ? stateOf(mark, 'todo', hits.length) : null
    const name = say(lang, w)
    const count = todoCount(v, lang)
    let c = (arcs[k] ?? '') + (state ? dnTint(y, W, tintOf(state, 0)) : '')
    c += v ? dnSq(y, TODO_INK[k]) : dnNone(y)
    c += text(DN_X0 + 14, y + 13, name, { fill: v ? LIT : WHERE })
    c += `<text x="${r1(press ? W - 16 : W)}" y="${y + 13}" text-anchor="end"><tspan fill="${v ? LIT : WHERE}" font-weight="700" font-size="13">${v.toLocaleString('en-US')}</tspan><tspan fill="${WHERE}">${word ? ` ${esc(word)}` : ''}</tspan></text>`
    if (press) c += icon('go', W - 12, y + 3, state ? LIT : WHERE, 12)
    b += `<g><title>${esc(`${name} ${count}`)}</title>${c}</g>`
    said.push(`${name} ${count}`)
    if (press) hits.push({ x: DN_X0 - 4, y, w: W - DN_X0 + 4, h: DN_ROW, act: { press: 'station', to: `#/p/${encodeURIComponent(pkey)}/todo/${encodeURIComponent(`state:${k}`)}` }, name: say(lang, 'todos.open', { w: name, n: count }) })
  })
  let h = DN_H
  if (!station) {
    b += text(DN_X0, h + 14, fitPx(say(lang, 'todos.hint'), W - DN_X0))
    h += 20
  }
  return { source: dnDoc(W, h, b), alt: `TODO ${todoCount(total, lang)}：${said.join('、')}`, hits }
}

// The four spend categories hooks/pane-agents.ts spendCats counts, in their legend's order, each with its colour.
const SPEND_KEYS = [['main'], ['foreground'], ['background'], ['workflow']] as const
const SPEND_INK: Record<string, string> = { main: RAMP.land, foreground: OUT, background: RAMP.audit, workflow: RAMP.design }
const usd = (v: number): string => `$${v.toFixed(2)}`
// A $0 total has no shares (hooks/pane-agents.ts spendCats share: null): a dash, never `null%`.
const pct = (v: SpendCat | null): string => (v && v.share !== null ? `${v.share}%` : '—')

// The spend block: the same donut by category, the total in the centre — 已知 over it while a category has no
// priced source — and a legend row a category: its colour, name, dollars and share (dropped where the row has no
// room for it). A category with nothing priced is a dashed square and 尚無資料, never $0. With `pick` (the spend
// tab, a Client) each known category is a press; picked (`sel`), the other rows dim and a list opens under the ring
// — who that category's dollars went to (`cats.who`, hooks/pane-agents.ts spendWho), largest first, each with its
// share and a bar of it — with a × that Esc presses too. `head` is the spend head's count: the dollars as the rows
// print them, added up. The alt keeps the old words, `<name> <share> <dollars>` a category.
export function spendSvg(cats: SpendCats, cols: number, lang?: Lang, o: { pick?: boolean; sel?: string | null; mark?: Mark } = {}): { source: string; alt: string; head: string; hits: Hit[] } {
  const W = paneW(cols)
  const hits: Hit[] = []
  const known = SPEND_KEYS.filter(([k]) => cats[k] !== null)
  // usd()'s own toFixed gives the cents: Math.round(0.015 * 100) is 2 where the row prints $0.01.
  const shown = known.reduce((n, [k]) => n + Math.round(Number((cats[k] as SpendCat).usd.toFixed(2)) * 100), 0) / 100
  const partial = known.length < SPEND_KEYS.length
  const head = partial ? say(lang, 'spend.known', { t: usd(shown) }) : usd(shown)
  const sel = o.sel && SPEND_KEYS.some(([k]) => k === o.sel && cats[k] !== null) ? (o.sel as keyof SpendWho) : null
  let b = dnTrack() + dnHead(say(lang, 'spend.head'), say(lang, 'spend.aside'), W)
  const live = known.filter(([k]) => (cats[k] as SpendCat).usd > 0)
  const arcs = live.length ? dnArcs(live.map(([k]): [string, number, string] => [k, (cats[k] as SpendCat).usd, SPEND_INK[k]])) : {}
  const money = shown >= 1000 ? `$${Math.round(shown).toLocaleString('en-US')}` : usd(shown)
  b += known.length ? dnCentre(money, partial ? say(lang, 'spend.known', { t: '' }).trim() : '', `${say(lang, 'spend.head')} ${head}`, partial) : dnCentre('—', '', say(lang, 'spend.head'))
  const word = (k: string): string => say(lang, `spend.${k}` as Word)
  const wide = Math.max(...SPEND_KEYS.map(([k]) => 14 + px(word(k)) + 8 + (cats[k] ? px(usd((cats[k] as SpendCat).usd), 13) : px(say(lang, 'spend.none')))))
  const shareCol = wide + 8 + px('100%') <= W - DN_X0
  const said: string[] = []
  SPEND_KEYS.forEach(([k], i) => {
    const y = DN_TOP + i * DN_ROW
    const v = cats[k]
    const line = v ? `${word(k)} ${pct(v)} ${usd(v.usd)}` : `${word(k)}：${say(lang, 'spend.none')}`
    const pick = !!o.pick && !!v
    const state = pick ? stateOf(o.mark, 'spend', hits.length) : null
    let c = (arcs[k] ?? '') + (state || sel === k ? dnTint(y, W, tintOf(state, 0.12)) : '')
    c += v && v.usd > 0 ? dnSq(y, SPEND_INK[k]) : dnNone(y)
    c += text(DN_X0 + 14, y + 13, word(k), { fill: v ? LIT : WHERE })
    if (v) {
      c += `<text x="${r1(shareCol ? W - px('100%') - 8 : W)}" y="${y + 13}" fill="${LIT}" font-size="13" font-weight="700" text-anchor="end">${usd(v.usd)}</text>`
      if (shareCol) c += text(W, y + 13, pct(v), { anchor: 'end' })
    } else c += text(W, y + 13, say(lang, 'spend.none'), { anchor: 'end', fill: TODO })
    b += `<g${sel && sel !== k ? ' opacity="0.35"' : ''}><title>${esc(line)}</title>${c}</g>`
    said.push(line)
    if (pick) hits.push({ x: DN_X0 - 4, y, w: W - DN_X0 + 4, h: DN_ROW, act: { press: 'spend', cat: k }, name: line })
  })
  let h = DN_H
  if (o.pick && known.length && !sel) {
    b += text(0, 112, fitPx(say(lang, 'spend.pick'), W))
    h = 118
  } else if (sel) {
    // The list: a head with the category's dollars and share and a ×, then a 28px row a payer.
    let y = 104
    const rows = (cats.who?.[sel] ?? []).slice().sort((x, z) => z.usd - x.usd)
    const sum = rows.reduce((n, r) => n + r.usd, 0)
    b += text(0, y + 14, word(sel), { fill: LIT, bold: true })
    if (rows.length) b += text(W - 28, y + 14, `${usd(sum)} · ${pct(cats[sel])}`, { anchor: 'end' })
    const xs = stateOf(o.mark, 'spend', hits.length)
    b += `<rect x="${W - 20}" y="${y + 1}" width="18" height="18" rx="4" fill="${WHERE}" fill-opacity="${tintOf(xs, 0)}" stroke="${edgeOf(xs, LINE)}" stroke-width="1"/>` + icon('x', W - 17, y + 4, xs ? LIT : WHERE, 12)
    hits.push({ x: W - 22, y, w: 22, h: 22, act: { press: 'spend', cat: null }, name: say(lang, 'spend.close', { w: word(sel) }), key: 'Escape' })
    y += 28
    if (!rows.length) {
      b += text(0, y + 13, say(lang, 'spend.nobody'))
      y += 24
    }
    const barW = W - 64
    for (const r of rows) {
      const p = sum > 0 ? (r.usd / sum) * 100 : 0
      const title = r.title || say(lang, 'spend.main')
      b += text(0, y + 13, fitPx(title, barW - px('100%') - 8), { fill: LIT, title })
      b += text(barW, y + 13, p < 1 ? '<1%' : `${Math.round(p)}%`, { anchor: 'end' })
      b += `<text x="${W}" y="${y + 13}" fill="${LIT}" font-size="13" font-weight="700" text-anchor="end">${usd(r.usd)}</text>`
      b += `<rect x="0" y="${y + 18}" width="${barW}" height="4" rx="1" fill="${DIM}"/><rect x="0" y="${y + 18}" width="${r1(Math.max(2, (barW * p) / 100))}" height="4" rx="1" fill="${SPEND_INK[sel]}"/>`
      y += 28
    }
    h = y
  }
  return { source: dnDoc(W, h, b), alt: `${say(lang, 'spend.head')} ${head}：${said.join('；')}`, head, hits }
}
```

4. Draw them in `paneParts`. In `hooks/pane-svg.ts`, replace the `paneParts` signature line (`:839`) with:

```ts
export function paneParts(input: StatusInput, rows: Row[], more: { client?: boolean; spend?: SpendCats | null; mark?: Mark; gate?: { until: number; at: number | null } | null; context?: Context | null; limits?: Limit[]; spendSel?: string | null } = {}): Part[] {
```

In `hooks/pane-svg.ts` `paneParts`, in the spend-tab branch (`if (name === 'spend' && entry)`), replace its last three lines `const s = spendSvg(cats, cols, lang)` / `if (open === body) spendTop(s.head)` / `parts.push({ source: s.source, alt: s.alt })` with:

```ts
      const s = spendSvg(cats, cols, lang, { pick: client, sel: more.spendSel ?? null, mark: more.mark })
      if (open === body) spendTop(s.head)
      parts.push(s.hits.length ? { source: s.source, alt: s.alt, id: 'spend', cells: tall(s.source), hits: s.hits } : { source: s.source, alt: s.alt })
```

In `hooks/pane-svg.ts` `paneParts`, right before `const rest = head(body[0], true) ? body.slice(1) : body` (`:945`), add:

```ts
    // F1: the TODO block is the donut whole, its fold head included; its states carry their own presses.
    if (name === 'todo' && client) {
      const t = todoSvg(input.todos ?? [], input.pkey ?? '', !!input.station, cols, lang, more.mark)
      draw(t.source, body, t.hits.length ? { id: 'todo', cells: tall(t.source), hits: t.hits } : {})
      continue
    }
```

5. Wire `hooks/pane.ts`. Replace `const todos = station ? await todosOf($, pkey, cache, logged) : []` (`:826`) with:

```ts
  // F1: the Pane counts the TODO entries whether or not a station is up; with none their counts are words.
  const todos = await todosOf($, pkey, cache, logged)
```

In `hooks/pane.ts`, replace `const spend = calls ? spendCats(main, spent, calls) : null` (`:822`) with:

```ts
  // The agents' titles by id, so the spend tab's list can name who spent what (hooks/pane-agents.ts spendWho).
  const titles = new Map<string, string>()
  const titleAll = (list: AgentNode[]): void => list.forEach((a) => { titles.set(a.id, a.title || a.type || a.id); titleAll(a.kids) })
  titleAll(agents)
  const spend = calls ? spendCats(main, spent, calls, titles) : null
```

In `hooks/pane.ts`, in `State` (`:886`) add `spendSel: string | null` under the comment `// The spend category whose list is open on the spend tab (hooks/pane-svg.ts spendSvg sel); null is none.`, and `spendSel: null,` in the `state` literal (`:985`). In `pressed` (`:641`), before the final `else state.folded[act.fold] = …`, add:

```ts
  else if (act.press === 'spend') state.spendSel = act.cat === null || act.cat === state.spendSel ? null : act.cat
```

In `hooks/pane.ts`, in the `paneParts(...)` call (`:1150`), add `spendSel: state.spendSel` to its `more` object.

6. Run them and watch them pass, then the pane tests this change can reach.

```
node --test tests/pane-spend-donut.test.js tests/pane-svg.test.js tests/pane-status.test.js tests/pane-agents.test.js tests/pane.test.js
```

All must pass. A `tests/pane.test.js` failure outside the step-1 edits is reported with its line.

7. Commit: `feat(pane): TODO and spend donuts, the spend list by category`.

## Task 3: The overview keeps the TODO; the foot on two rows; the boxes at 0; the Agents folds and the Workflow total

**Flows:** F1, F2

**Files:**
- Modify: `hooks/pane-status.ts:116-816` — `Fold` gains three values, `AgentRow.group`, `AGENT_LEVEL` 20, `agentsBlock` folds and the Workflow total, the overview keeps the TODO block after the summary
- Modify: `hooks/pane-svg.ts:375-1100` — `midPx`, `footSvg` two rows, `cardsOf`/`cardsSvg` at 0, `agentsSvg` id and the Workflow total, the agents branch of `paneParts` (line numbers after Task 2, which grows the file by about 115 lines above `footSvg`)
- Read: `hooks/pane-lang.ts` — the `foot.*`, `fold.ag*` and `agents.total` words (Task 1)
- Test: `tests/pane-foot-labels.test.js`
- Test: `tests/pane-status.test.js` — rewrites `:752-756`, `:764-777`, `:817`, `:970-976`, `:987-1007`, `:1020`
- Test: `tests/overview-parity.test.js` — rewrites `:60`, `:68-69` (the overview's blocks now hold `todo` after `summary`)
- Test: `tests/pane-svg.test.js` — rewrites `:875-879`, `:892-908`, `:932-952`

**Interfaces:**
- Consumes: Word keys `foot.model`, `foot.think`, `foot.short`, `foot.stationSay`, `foot.idleLong`, `foot.idleShort`, `foot.langShort`, `foot.langSay`, `fold.agRun`, `fold.agDone`, `fold.agWf`, `agents.total`; `todoBlock`'s `empty` head on the overview (Task 1); `todoSvg` as the Client's `todo` drawing (Task 2)
- Produces: `Fold` adds `'agRun' | 'agDone' | 'agWf'`; `AgentRow.group?: boolean`; `AGENT_LEVEL = 20`; `agentsSvg(rows: Row[], cols: number, mark?: Mark, id?: string)`; the foot drawing 64px (four rows) tall with hits at y 32; Desktop part ids `fold-agRun`, `fold-agDone`, `fold-agWf`

**Dispatch:** implementer, opus — the foot's drop order and two-row hit geometry have to be reasoned against the mockup at 232px and 328px, not transcribed.

1. Write the failing test. In `tests/pane-foot-labels.test.js`, write:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const NOW = Date.parse('2026-11-18T06:00:00.000Z');
const M = 60000;
const entry = { task: 'TODO 全表盤點', stage: 'plan', active: true, route: ['survey', 'design', 'plan'], updated: new Date(NOW).toISOString() };
const base = { id: 'f0a58f35-0000-4000-8000-000000000000', entry, others: [], plan: null, cols: 41, room: 400, now: NOW, station: 'http://127.0.0.1:28888/', version: '0.240.0', main: { model: 'opus 5.5', effort: 'medium', spend: null }, remote: true, pkey: 'F:/ws' };
const words = (source) => [...source.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const parts = async (over) => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = Object.assign({}, base, over);
    return paneParts(input, statusRows(input), { client: true });
};
const foot = async (over) => (await parts(over)).find((p) => p.id === 'foot');
const node = (i, end, extra) => Object.assign({ id: 'a' + i, title: 'agent ' + i, type: 'fankeel-reader', model: 'sonnet', effort: 'medium', at: NOW - 30 * M, end, tokens: null, kids: [], stalled: false }, extra);

test('the foot is two rows: 模型 思考 遠端 and the version, then 監控站 and EN, its hits on the second row', async () => {
    const f = await foot({});
    assert.match(f.source, /^<svg [^>]*height="64"/);
    assert.equal(f.cells, 4);
    for (const w of ['模型', 'opus 5.5', '思考', '遠端', 'v0.240.0', '監控站', 'EN']) assert.ok(words(f.source).includes(w), w);
    assert.deepEqual(f.hits.map((h) => [h.key, h.y, h.h]), [['s', 32, 32], ['l', 32, 32]]);
    assert.equal(f.source.split('class="lv on"').length - 1, 2);
    assert.ok(f.source.includes('<title>遠端 ✓</title>'));
});

test('not connected is a hollow ring; unknown a dashed one; no station a dashed slot that says /fankeel', async () => {
    assert.match((await foot({ remote: false })).source, /<circle [^>]*r="3" fill="none" stroke="#8a8a8a" stroke-width="1.5"\/>/);
    assert.match((await foot({ remote: null })).source, /stroke-dasharray="1.5 1.5"/);
    const off = await foot({ station: null });
    assert.deepEqual(off.hits.map((h) => h.key), ['l']);
    assert.ok(words(off.source).includes('/fankeel'));
});

test('at 232px a long model name keeps all five effort steps and EN', async () => {
    const f = await foot({ cols: 29, main: { model: 'claude-opus-5-5[1m]', effort: 'xhigh', spend: null } });
    assert.equal(f.source.split('class="lv').length - 1, 5);
    assert.equal(f.source.split('class="lv on"').length - 1, 4);
    assert.ok(words(f.source).includes('EN'));
    assert.ok(!/width="-/.test(f.source));
});

test('at 232px a long model name is cut in its middle before 思考 drops: 模型 and 思考 stay, the name keeps both ends', async () => {
    const long = { model: 'claude-opus-5-5[1m]', effort: 'xhigh', spend: null };
    const w = words((await foot({ cols: 29, main: long })).source);
    assert.ok(w.includes('模型') && w.includes('思考'), w.join(' | '));
    const name = w.find((t) => t.includes('…'));
    assert.ok(name && name.startsWith('cl') && name.endsWith('[1m]'), w.join(' | '));
    // With room the name is whole.
    assert.ok(words((await foot({ cols: 60, main: long })).source).includes('claude-opus-5-5[1m]'));
});

test('the overview draws the Agents and Shell boxes even with no shells, 0 在跑 on the empty one', async () => {
    const cards = (await parts({ tab: 'overview', agents: [node(1, null)], shells: [] })).find((p) => p.id === 'cards');
    assert.deepEqual(cards.hits.map((h) => h.act.tab), ['agents', 'shell']);
    assert.ok(words(cards.source).includes('0 在跑'));
});

test('the overview keeps the TODO block, 0 條 when empty, after the summary; empty it is the grey ring, no arc and no hit', async () => {
    const { statusRows } = await load('pane-status');
    const rows = statusRows(Object.assign({}, base, { tab: 'overview', todos: [], station: null, agents: [node(1, null)] }));
    const at = (b) => rows.findIndex((r) => r.block === b);
    assert.deepEqual(rows.filter((r) => r.block === 'todo' && r.segs.length).map((r) => r.segs.map((s) => s.text).join('')), ['▌▾ 待辦 0 條']);
    assert.ok(at('summary') < at('todo') && at('todo') < at('foot'));
    const todo = (await parts({ tab: 'overview', todos: [], station: null })).find((p) => 'source' in p && p.source.includes('沒有待處理的項目'));
    assert.ok(todo && !todo.source.includes('class="dn-arc"') && todo.hits === undefined);
});

test('the Agents tab draws every agent under three fold heads, each its own press; a folded one hides its agents', async () => {
    const wf = node(99, NOW - M, { title: 'Workflow wf_1', group: true, kids: [node(20, NOW - M), node(21, NOW - M), node(22, NOW - M)] });
    const agents = [node(1, null), node(2, null), ...Array.from({ length: 12 }, (_, i) => node(3 + i, NOW - M)), wf];
    const open = await parts({ tab: 'agents', agents });
    assert.deepEqual(open.filter((p) => /^fold-ag[A-Z]/.test(p.id ?? '')).map((p) => p.id), ['fold-agRun', 'fold-agDone', 'fold-agWf']);
    const drawn = open.filter((p) => /^agents/.test(p.id ?? '') || ('alt' in p && /agent \d/.test(p.alt))).map((p) => p.alt).join('\n');
    for (let i = 1; i <= 14; i++) assert.ok(drawn.includes('agent ' + i), 'agent ' + i);
    for (const i of [20, 21, 22]) assert.ok(drawn.includes('agent ' + i));
    const shut = await parts({ tab: 'agents', agents, folded: { agDone: true } });
    assert.ok(!shut.map((p) => p.alt ?? '').join('\n').includes('agent 7'));
});

test('a Workflow row reads its steps\' total, 共 $1.16 in grey, its steps their own dollars, and the head counts no row twice', async () => {
    const { statusRows } = await load('pane-status');
    const spend = (usd) => ({ spend: { peak: 1000, usd, written: 0 } });
    const steps = [0.30, 0.16, 0.11, 0.29, 0.19, 0.11].map((usd, i) => node(30 + i, NOW - M, spend(usd)));
    const wf = node(98, NOW - M, { title: 'Workflow wf_2', group: true, spend: null, kids: steps });
    const input = Object.assign({}, base, { tab: 'agents', agents: [wf] });
    const rows = statusRows(input).filter((r) => r.block === 'agents' && r.agent);
    assert.ok(rows[0].segs.map((s) => s.text).join('').includes('共 $1.16'));
    assert.equal(rows[0].agent.group, true);
    const svg = (await parts({ tab: 'agents', agents: [wf] })).find((p) => p.id === 'agents').source;
    assert.ok(svg.includes('fill="#8a8a8a" text-anchor="end">共 $1.16</text>'), 'the total is grey');
    for (const v of ['$0.30', '$0.16', '$0.29']) assert.ok(words(svg).includes(v), v);
    assert.ok(statusRows(input).some((r) => r.segs.map((s) => s.text).join('').includes('6 完成')), 'the head counts the six steps, not the Workflow');
});
```

Rewrite the old overview and Agents assertions at HEAD. In `tests/pane-status.test.js`, replace the title line and `:756` of the test at `:752` (`'the overview swaps agents, shells and notes for a count row each, nothing at 0, and counts no TODO'` and `for (const gone of ['agents', 'shells', 'notes', 'todo']) …`) with:

```js
test('the overview swaps agents, shells and notes for a count row each, nothing at 0, and keeps the TODO block, 0 條 when empty', async () => {
```

Then, in `tests/pane-status.test.js`:

```js
    for (const gone of ['agents', 'shells', 'notes']) assert.ok(!rows.some((r) => r.block === gone), gone);
    assert.deepEqual(text(rows, 'todo'), ['▌▾ 待辦 0 條']);
```

In `tests/pane-status.test.js`, in the test at `:764`, replace its title line, `:768-769` (`assert.equal(names('agents').length, 8);` and the ` 還有 1 個` line) and `:777` (`for (const tab of m.TABS) assert.equal(…'todo').length, 0, tab);`) with, in order:

```js
test('each tab keeps its own block: Agents the tree under its 在跑 fold, twenty a level; Shell the shells; the overview none; the TODO the overview alone', async () => {
```

Then, in `tests/pane-status.test.js`:

```js
    assert.equal(names('agents').length, 9);
    assert.ok(text(status(m, { tab: 'agents', agents, room: 5 }), 'agents').includes(' ▾ 在跑 9'));
```

Then, in `tests/pane-status.test.js`:

```js
    for (const tab of m.TABS) assert.equal(text(status(m, { tab, todos, station: 'http://127.0.0.1:28888/', pkey: 'F:/ws' }), 'todo').length > 0, tab === 'overview', tab);
```

In `tests/pane-status.test.js`, in the test at `:970`, replace its title line and `:976` (`assert.deepEqual(blocksOf(rows), ['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot']);`) with:

```js
test('F12: the overview is gate, clash, away, task, limits, summary, todo, spend, foot — the plan steps a count, the away one brief row, the spend one row', async () => {
```

Then, in `tests/pane-status.test.js`:

```js
    assert.deepEqual(blocksOf(rows), ['gate', 'clash', 'away', 'task', 'limits', 'summary', 'todo', 'spend', 'foot']);
```

In `tests/pane-status.test.js`, replace the comment at `:987` and the title and `:998-1002` of the test at `:991`, then `:1007` (`assert.equal(m.AGENT_LEVEL, 8);`), with, in order:

```js
// design §3: the Agents tab's tree — every level, twenty to a level under three folds, a fold per agent, its spend and Σ, stalled apart.
```

Then, in `tests/pane-status.test.js`:

```js
test('362 agents: the Agents tab lists at most twenty a level under the 在跑 fold, the 21st row 還有 N 個 with no agent, every row its own spend', async () => {
```

Then, in `tests/pane-status.test.js`:

```js
    assert.deepEqual([at(0), at(1), at(2)], [20, 20, 20]);
    const more = drawn(rows, 'agents').filter((r) => !r.agent && /還有/.test(line(r)));
    assert.deepEqual(more.map((r) => line(r).trim()), ['└ 還有 302 個']);
    assert.equal(drawn(rows, 'agents').length, 1 + 1 + 60 + 1);
    assert.deepEqual(text(rows, 'agents').slice(0, 2), ['▌▾ 代理  362 在跑 · 0 完成', ' ▾ 在跑 362']);
```

Then, in `tests/pane-status.test.js`:

```js
    assert.equal(m.AGENT_LEVEL, 20);
```

In `tests/pane-svg.test.js`, in the test at `:875`, replace its title line and `:879` (`assert.ok(kids(tree).reduce((n, c) => n + tallOf(c), 0) <= 32, …);`) with:

```js
test('F5-F8 on the engine: a press on a jumping block opens the tab it names; the overview with the clash and a plan fits 44 rows unscrolled', async () => {
```

Then, in `tests/pane-svg.test.js`:

```js
    // 30 rows before the approved mockup, which adds the foot's second row (2), the TODO ring and its blank row (7) and a second row of boxes (4).
    assert.ok(kids(tree).reduce((n, c) => n + tallOf(c), 0) <= 44, kids(tree).map(tallOf).join(','));
```

In `tests/pane-svg.test.js`, in the test at `:892`, replace its title line and `:908` (`assert.ok(level[r.agent.depth] <= 8, …);`) with:

```js
test('362 agents: at most 20 rows a level, a spend on every agent row, and a folded second level draws no rows under it and Σ its subtree', async () => {
```

Then, in `tests/pane-svg.test.js`:

```js
        assert.ok(level[r.agent.depth] <= 20, `more than 20 rows under one parent at depth ${r.agent.depth}`);
```

In `tests/pane-svg.test.js`, in the test at `:932`, replace its title line, `:941` (`height="32"`) and `:950-952` (the three `class="solid"` matches at y 1, 3 and 2) with, in order:

```js
test('§4 foot: two rows — the model chip with a five-step effort bar, the remote chip and the version, then the two buttons', async () => {
```

Then, in `tests/pane-svg.test.js`:

```js
    assert.match(rest.source, /^<svg [^>]*height="64"/);
```

Then, in `tests/pane-svg.test.js`:

```js
    assert.match(foot({}, { hover: { id: 'foot', at: 0 }, down: null }).source, /class="solid" x="[\d.]+" y="33" [^>]*fill="#a8a8a8"/);
    assert.match(foot({}, { hover: null, down: { id: 'foot', at: 0 } }).source, /class="solid" x="[\d.]+" y="35" [^>]*fill="#767676"/);
    assert.match(foot({ opening: true }, { hover: { id: 'foot', at: 0 }, down: null }).source, /class="solid" x="[\d.]+" y="34" [^>]*fill="#767676"/);
```

In `tests/pane-status.test.js` `:817` (the test at `:809`; the overview now carries the TODO head at 0 條, sorted after the summary), replace `assert.deepEqual(order, tab === 'overview' ? ['clash', 'away', 'task', 'limits', 'spend'] : ['ask', 'clash', ...lists[tab]], tab);` with:

```js
        assert.deepEqual(order, tab === 'overview' ? ['clash', 'away', 'task', 'limits', 'todo', 'spend'] : ['ask', 'clash', ...lists[tab]], tab);
```

In `tests/pane-status.test.js` `:1020`, replace `assert.deepEqual(a.agent, { id: 'a', depth: 0, kids: 2, spend: 0.25, sum: 1, folded: true, stalled: false });` with:

```js
    assert.deepEqual(a.agent, { id: 'a', depth: 0, kids: 2, spend: 0.25, sum: 1, folded: true, stalled: false, group: false });
```

In `tests/overview-parity.test.js` `:60`, replace `assert.deepEqual([...new Set(rows.map((r) => r.block))], FIELDS.fields);` with:

```js
    // The TODO block is no overview field (OVERVIEW stays the mirror): the rest equal the fields, it right after the summary.
    const blocks = [...new Set(rows.map((r) => r.block))];
    assert.deepEqual(blocks.filter((b) => b !== 'todo'), FIELDS.fields);
    assert.equal(blocks.indexOf('todo'), blocks.indexOf('summary') + 1);
```

In `tests/overview-parity.test.js`, replace `:68-69` (`assert.deepEqual(seen, FIELDS.fields.filter((f) => seen.includes(f)));` and `assert.deepEqual(seen, ['away', 'task', 'summary', 'foot']);`) with:

```js
    const fields = seen.filter((b) => b !== 'todo');
    assert.deepEqual(fields, FIELDS.fields.filter((f) => fields.includes(f)));
    assert.deepEqual(seen, ['away', 'task', 'summary', 'todo', 'foot']);
```

2. Run them and watch them fail.

```
node --test tests/pane-foot-labels.test.js tests/pane-status.test.js tests/pane-svg.test.js tests/overview-parity.test.js
```

3. Write the rows. In `hooks/pane-status.ts`, replace the `Fold` line (`:119`) with:

```ts
// agRun, agDone, agWf: the Agents tab's three folds (running, done, workflow steps), .fankeel/build/2026-11-18-pane-foot-todo/mockup.html.
export type Fold = 'task' | 'route' | 'tasks' | 'todo' | 'agents' | 'shells' | 'agRun' | 'agDone' | 'agWf'
```

In `hooks/pane-status.ts`, replace the `AgentRow` line (`:125`) with:

```ts
// group: a Workflow's row, whose own dollars are always $0 (its script runs no model): it reads its steps' total.
export type AgentRow = { id: string; depth: number; kids: number; spend: number; sum: number; folded: boolean; stalled: boolean; group?: boolean }
```

In `hooks/pane-status.ts`, replace the comment and line at `:551-552` (`export const AGENT_LEVEL = 8`) with:

```ts
// design §3: on the Agents tab each level lists at most this many, the rest one 還有 N 個 row. The approved mockup
// lists all 17 of a task's agents; an agent row is about 400 characters of Svg, so 20 keeps a 222-row tree under SVG_MAX.
export const AGENT_LEVEL = 20
```

In `hooks/pane-status.ts` `agentsBlock`, replace the signature line (`:568`) with:

```ts
function agentsBlock(nodes: AgentNode[], inner: number, now: number, folded: boolean, lang?: Lang, whole = false, collapsed: string[] = [], sections: Partial<Record<Fold, boolean>> = {}): Row[] {
```

In `hooks/pane-status.ts` `agentsBlock`'s `one`, replace the `const after = …` line (`:581`) and the `return { ...r, agent: … }` line (`:585`) with, in order:

```ts
    // A Workflow's row: its steps' total in place of its own $0, the subtotal the head and the spend never add again.
    const after = ` · ${n.model} · ${n.effort} · ${say(lang, 'status.min', { n: mins((n.end ?? now) - n.at) })}${n.group ? ` · ${say(lang, 'agents.total', { v: sum.toFixed(2) })}` : spent}${quiet ? say(lang, 'status.stalled') : ''}${fold ? say(lang, 'status.sum', { v: sum.toFixed(2) }) : ''}`
```

Then, in `hooks/pane-status.ts`:

```ts
    return { ...r, agent: { id: n.id, depth, kids: n.kids.length, spend: usdOf(n), sum, folded: fold, stalled: quiet, group: !!n.group } }
```

In `hooks/pane-status.ts` `agentsBlock`, replace its last two lines `walk(nodes, 0)` / `return rows` (`:602-603`) with:

```ts
  // The Agents tab: three folds, running, done and the workflows with their steps, each counting every agent under it.
  if (whole) {
    const sec = (fold: Fold, list: AgentNode[]): void => {
      if (!list.length) return
      rows.push(row('agents', head(fold, !!sections[fold], `${say(lang, `fold.${fold}` as Word)} ${all(list).filter((n) => !n.group).length}`)))
      if (!sections[fold]) walk(list, 0)
    }
    sec('agRun', nodes.filter((n) => !n.group && n.end === null))
    sec('agDone', nodes.filter((n) => !n.group && n.end !== null))
    sec('agWf', nodes.filter((n) => n.group))
    return rows
  }
  walk(nodes, 0)
  return rows
```

In `hooks/pane-status.ts` `statusRows`, replace the `agentsBlock(...)` call line (`:764`) with:

```ts
  const agents = agentsBlock(input.agents ?? [], inner, now, !!folded.agents, lang, input.tab === 'agents', input.collapsed ?? [], folded)
```

In `hooks/pane-status.ts`, replace the `VIEW` line (`:782`) with:

```ts
    const VIEW: Record<Tab, string[]> = { ...OWN, overview: ['task', 'away', 'limits', 'todo'], tasks: ['task', ...OWN.tasks] }
```

In `hooks/pane-status.ts`, in the overview sort, replace the `at` line (`:814`) with:

```ts
    // The TODO block is not in OVERVIEW (lib/overview-fields.json mirrors it): it sits after the summary cards.
    const at = (block: Row[]): number => (block[0].block === 'todo' ? (OVERVIEW as readonly string[]).indexOf('summary') + 0.5 : (OVERVIEW as readonly string[]).indexOf(block[0].block))
```

4. Write the foot. In `hooks/pane-svg.ts`, right above the `// Effort as five steps of a strength bar` comment over `footSvg`, add:

```ts
// `s` cut in its middle to fit `room` px, an ellipsis between its two ends: a model name is told apart by both.
function midPx(s: string, room: number): string {
  if (px(s) <= room) return s
  const cs = [...s]
  let a = ''
  let z = ''
  let i = 0
  let j = cs.length - 1
  let left = true
  while (i <= j) {
    const next = left ? a + cs[i] + '…' + z : a + '…' + cs[j] + z
    if (px(next) > room) break
    if (left) a += cs[i++]
    else z = cs[j--] + z
    left = !left
  }
  return a + '…' + z
}
```

In `hooks/pane-svg.ts`, replace the comment above `footSvg` and the whole function (`:618-677` before Task 2's change, wherever it now sits) with:

```ts
// The foot (F2, gen-pane-foot-todo.v2-bar.js footBody): two 32px rows. The first the chips — 模型 and the main
// session's model, 思考 and its effort as a five-step bar; 遠端 with a CONNECTED dot connected, a hollow ring not,
// a dashed ring unread (StatusInput.remote null) — and the version at the right end. The second the two buttons at
// the right end: Open station, the Pane's one solid fill, its globe and 監控站 (開啟中… with a still bar while it
// opens, `opening`, and no hover), or with no station a dashed slot saying /fankeel opens it; then the language, a
// LINE outline with its icon and EN. Under the pointer a button is lit and 1px higher, held down darker and 1px lower.
// Short of room, names drop in this order: the version to the second row (or into the titles), the remote icon;
// then the model name is cut in its middle (to NAME_MIN px at the least) before 思考 drops, and again before 模型
// does (mockup-review: `思考 <effort>` stays whole); then EN and the slot's 輸入. The effort steps never drop.
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']
type FootIn = { model: string | null; effort: string | null; remote: boolean | null | undefined; version: string | null | undefined }
function footSvg(info: FootIn, station: Seg | null, next: Seg | null, idle: string, cols: number, lang?: Lang, mark?: Mark, opening = false): { source: string; hits: Hit[] } {
  const W = paneW(cols)
  const hits: Hit[] = []
  const model = info.model ?? ''
  const lv = EFFORTS.indexOf(info.effort ?? '') + 1
  const ver = info.version === undefined ? '' : `v${info.version ?? '?'}`
  const wM = say(lang, 'foot.model')
  const wT = say(lang, 'foot.think')
  const wR = say(lang, 'band.remote')
  type Keep = { ver: boolean; ricon: boolean; think: boolean; model: boolean }
  const chipW = (f: Keep, name: string): number => (model ? 8 + (f.model ? px(wM) + 6 : 0) + px(name) + 8 + (f.think ? px(wT) + 4 : 0) + 19 + 8 : 0)
  const remoteW = (f: Keep): number => (info.remote === undefined ? 0 : 8 + (f.ricon ? 16 : 0) + px(wR) + 6 + 6 + 8)
  const line1 = (f: Keep, name: string): number => chipW(f, name) + (model ? 8 : 0) + remoteW(f) + (f.ver && ver ? 8 + px(ver) : 0)
  const steps: Keep[] = [
    { ver: true, ricon: true, think: true, model: true },
    { ver: false, ricon: true, think: true, model: true },
    { ver: false, ricon: false, think: true, model: true },
    { ver: false, ricon: false, think: false, model: true },
    { ver: false, ricon: false, think: false, model: false },
  ]
  // A step fits with the whole name, or (`cut`) with it cut to no less than NAME_MIN px: the name is cut before a
  // word drops. line1(s, '') is the row without the name.
  const NAME_MIN = 48
  const fits = (s: Keep, cut: boolean): boolean => line1(s, '') + (cut ? Math.min(px(model), NAME_MIN) : px(model)) <= W
  const order: [Keep, boolean][] = [[steps[0], false], [steps[1], false], [steps[2], false], [steps[2], true], [steps[3], false], [steps[3], true], [steps[4], false]]
  const f = (order.find(([s, cut]) => fits(s, cut)) ?? [steps[4], true])[0]
  const name = line1(f, model) > W ? midPx(model, Math.max(12, W - line1(f, ''))) : model
  // Row 2's widths: the station button or its slot, then the language button.
  const live = !!station && station.to !== undefined
  const stWord = say(lang, opening ? 'foot.opening' : 'foot.short')
  const btnW = 2 + 7 + 14 + 4 + px(stWord) + 8 + 2
  const hintW = (full: boolean): number => 2 + 7 + 14 + 6 + px(say(lang, full ? 'foot.idleLong' : 'foot.idleShort')) + 8 + 2
  const langW = (en: boolean): number => (en ? 2 + 7 + 14 + 4 + px(say(lang, 'foot.langShort')) + 7 + 2 : 32)
  const opts = live ? [{ en: true, full: true }, { en: false, full: true }] : [{ en: true, full: true }, { en: false, full: true }, { en: false, full: false }]
  const leftW = (g: { full: boolean }): number => (live ? btnW : idle ? hintW(g.full) : 0)
  const rightW = (g: { en: boolean }): number => (next ? langW(g.en) : 0)
  const g = opts.find((o) => leftW(o) + 4 + rightW(o) <= W) ?? opts[opts.length - 1]
  const chipBox = (x: number, w: number): string => `<rect x="${r1(x + 0.5)}" y="6.5" width="${r1(w - 1)}" height="19" rx="3.5" fill="none" stroke="${LINE}" stroke-width="1"/>`
  let b = ''
  let x = 0
  if (model) {
    const cw = chipW(f, name)
    let cx = 8
    let c = chipBox(0, cw)
    if (f.model) {
      c += text(cx, 20, wM)
      cx += px(wM) + 6
    }
    c += text(cx, 20, name, { fill: LIT })
    cx += px(name) + 8
    if (f.think) {
      c += text(cx, 20, wT)
      cx += px(wT) + 4
    }
    c += EFFORTS.map((_, i) => `<rect class="lv${i < lv ? ' on' : ''}" x="${r1(cx + i * 4)}" y="${20 - (i + 1) * 2}" width="3" height="${(i + 1) * 2}" rx="0.5" fill="${i < lv ? LIT : DIM}"/>`).join('')
    b += `<g><title>${esc(`${say(lang, 'status.main')} · ${model}${info.effort ? ` · ${info.effort}` : ''}`)}</title>${c}</g>`
    x = cw + 8
  }
  if (info.remote !== undefined) {
    const on = info.remote
    const rw = remoteW(f)
    let cx = x + 8
    let c = chipBox(x, rw)
    if (f.ricon) {
      c += icon('remote', cx, 10, WHERE, 12)
      cx += 16
    }
    c += text(cx, 20, wR)
    cx += px(wR) + 6
    c += on === null
      ? `<circle cx="${r1(cx + 3)}" cy="16" r="3" fill="none" stroke="${WHERE}" stroke-width="1" stroke-dasharray="1.5 1.5"/>`
      : on ? `<circle cx="${r1(cx + 3)}" cy="16" r="3" fill="${CONNECTED}"/>` : `<circle cx="${r1(cx + 3)}" cy="16" r="3" fill="none" stroke="${WHERE}" stroke-width="1.5"/>`
    b += `<g><title>${esc(`${wR} ${on === null ? '?' : on ? '✓' : '✗'}`)}</title>${c}</g>`
  }
  const lw = rightW(g)
  const lx = W - lw
  const sx = lx - (next ? 4 : 0) - leftW(g)
  if (ver && f.ver) b += text(W, 20, ver, { anchor: 'end' })
  else if (ver && px(ver) + 8 <= sx) b += text(0, 52, ver)
  if (live && station) {
    const state = opening ? null : stateOf(mark, 'foot', hits.length)
    const dy = lift(state)
    const fill = opening || state === 'down' ? WHERE_LO : state === 'hover' ? WHERE_HI : WHERE
    b += `<rect class="solid" x="${r1(sx + 2)}" y="${34 + dy}" width="${r1(btnW - 4)}" height="28" rx="5" fill="${fill}"><title>${esc(station.text)}</title></rect>`
    b += icon('globe', sx + 9, 41 + dy, INK) + text(sx + 27, 52 + dy, stWord, { fill: INK, bold: true })
    if (opening) b += `<rect x="${r1(sx + 6)}" y="58" width="${r1((btnW - 12) * 0.4)}" height="2" fill="${INK}" opacity="0.6"/>`
    hits.push({ x: sx, y: 32, w: btnW, h: 32, act: { press: 'station', to: station.to as string }, name: `${say(lang, 'foot.stationSay')}（s）`, key: 's' })
  } else if (idle) {
    const t = say(lang, g.full ? 'foot.idleLong' : 'foot.idleShort')
    const at = t.indexOf('/fankeel')
    b += `<g><title>${esc(idle)}</title><rect x="${r1(sx + 2.5)}" y="34.5" width="${r1(hintW(g.full) - 5)}" height="27" rx="4.5" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="3 3"/>`
      + icon('globe', sx + 9, 41, DIM) + text(sx + 29, 52, t.slice(0, at)) + text(sx + 29 + px(t.slice(0, at)), 52, t.slice(at), { fill: LIT }) + '</g>'
  }
  if (next) {
    const state = stateOf(mark, 'foot', hits.length)
    const dy = lift(state)
    const ink = state ? LIT : WHERE
    b += `<rect x="${r1(lx + 2.5)}" y="${34.5 + dy}" width="${r1(lw - 5)}" height="27" rx="4.5" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}" stroke="${edgeOf(state, LINE)}" stroke-width="1"><title>${esc(next.text)}</title></rect>` + icon('lang', lx + 9, 41 + dy, ink)
    if (g.en) b += text(lx + 27, 52 + dy, say(lang, 'foot.langShort'), { fill: ink, bold: true })
    hits.push({ x: lx, y: 32, w: lw, h: 32, act: { press: 'lang' }, name: `${say(lang, 'foot.langSay')}（l）`, key: 'l' })
  }
  return { source: svgDoc(W, 4 * ROW_PX, b), hits }
}
```

5. Write the boxes at 0. In `hooks/pane-svg.ts` `cardsOf`, replace `if (agents.length) {` with `{` and `if (shells.length) {` with `{`, and change the comment above it to say: `// The overview's counts as cards, each opening its tab (design §2, the approved mockup's two boxes): Agents and Shell always, 0 a grey bar; the notes with the newest.` In `hooks/pane-svg.ts` `cardsSvg`, in the `laid` loop replace `if (!v) continue` with:

```ts
      // All at 0: each state's 0 stays, so the box reads 0 在跑 rather than nothing.
      if (!v && (c.parts ?? []).some(([n]) => n)) continue
```

and in the same function, in `hooks/pane-svg.ts`, right after `const live = c.parts.filter(([v]) => v)`, add:

```ts
        if (!live.length) b += `<rect x="${r1(bx)}" y="${by}" width="${r1(bw)}" height="5" rx="1" fill="${DIM}"/>`
```

6. Draw the Agents folds and the Workflow total. In `hooks/pane-svg.ts`, change `agentsSvg`'s signature to `function agentsSvg(rows: Row[], cols: number, mark?: Mark, id = 'agents', lang?: Lang): { source: string; hits: Hit[] }`, its `stateOf(mark, 'agents', hits.length)` to `stateOf(mark, id, hits.length)`, and in its `const meta = …` line (`:412`) replace `.replace(/ · \$[\d,.]+$/, '')` with `.replace(a.group ? / · [^·]*\$[\d,.]+$/ : / · \$[\d,.]+$/, '')`, so a Workflow row's `共 $1.16` is not drawn twice. Replace its spend line `b += text(W - 4, y + 15, folded ? `Σ ${usd(a.sum)}` : usd(a.spend), { anchor: 'end', fill: LIT })` (`:414`) with:

```ts
    // A Workflow's row reads its steps' total in grey, a subtotal rather than one more charge.
    b += text(W - 4, y + 15, a.group ? say(lang, 'agents.total', { v: a.sum.toFixed(2) }) : folded ? `Σ ${usd(a.sum)}` : usd(a.spend), { anchor: 'end', fill: a.group ? WHERE : LIT })
```

In `hooks/pane-svg.ts` `paneParts`, replace the agents branch (`else if (name === 'agents' && client) { … }`, `:958-961`) with:

```ts
    else if (name === 'agents' && client) {
      // The Agents tab's fold heads (agRun, agDone, agWf) are heads of their own; the agents between two are one tree drawing.
      let run: Row[] = []
      let n = 0
      const flush = (): void => {
        if (!run.length) return
        const id = n ? `agents-${n}` : 'agents'
        n++
        const a = agentsSvg(run, cols, more.mark, id, lang)
        draw(a.source, run, a.hits.length ? { id, cells: tall(a.source), hits: a.hits } : {})
        run = []
      }
      for (const r of rest) {
        if (r.segs[1]?.press === 'fold' && r.segs[1]?.fold) {
          flush()
          if (!head(r, false)) keep([r])
        } else run.push(r)
      }
      flush()
    }
```

7. Run them and watch them pass, then the pane tests this change can reach.

```
node --test tests/pane-foot-labels.test.js tests/pane-status.test.js tests/pane-svg.test.js tests/pane-lang.test.js tests/overview-parity.test.js tests/pane.test.js
```

The first line must pass whole. If `tests/pane-svg.test.js:879` fails, its message prints each part's rows: compare them with the comment's 30 + 2 + 7 + 4 and report the measured sum rather than raising the bound past the design. A `tests/pane.test.js` failure (a Desktop overview reading the new ring or boxes, see Risks) is reported with its line and the measured value.

8. Commit: `feat(pane): overview keeps the TODO; two-row foot; boxes at 0; Agents folds; a Workflow reads its steps' total`.

## Coverage

| promise | task |
|---|---|
| `hooks/pane.ts` reads TODO entries whether or not the station is up; `hooks/pane-status.ts` draws the todo block whenever there is an entry. | Task 1 (rows), Task 2 (`todosOf`) |
| With the station up each state's count is a button opening the station's TODO group; with it off the counts are plain text plus one dim line saying the station opens them. | Task 1 (rows), Task 2 (`todoSvg` hits) |
| The foot rows read: `模型 opus 5.5 · 思考 medium` with `遠端控制 ✓ 已連線`; … | Task 3 for the Desktop foot (模型／思考／遠端／監控站／EN, two rows); struck for the terminal text rows — the Approach (approved later at the design gate) keeps `footSvg` and adds short labels only; the text-row foot was the rejected v1 (`mockup.v1-text.html`) |
| The English strings in `hooks/pane-lang.ts` change to match. | Task 1 |
| `station-ui/src/lib/spend.ts:75` names an unnamed account `週<wd> <hm> 重置的帳號` | struck — group I owns `station-ui/src/lib/spend.ts` |
| `todoSvg`（分狀態圓環 + 圖例，station 開時可按）；`spendSvg` 改成分類圓環 + 圖例；800ms 依序掃出、`prefers-reduced-motion` | Task 2 |
| `footSvg` 加 模型／思考／遠端／監控站／EN 標籤、兩列高、未連線空心圈 | Task 3 |
| 總覽的 Agents／Shell 兩格改回 v2 方框；Agents 分頁 17 個全部展開、三個可收合的折疊 | Task 3 (boxes, fold rows and drawing, `AGENT_LEVEL` 20) |
| Workflow 列顯示子項加總（`共 $1.16`，灰字），不是自己的 $0.00；總數不重算 (coordinator, 2026-11-18) | Task 3 (`agents.total` word in Task 1) |
| 花費圓環點一段時下方列出那一類的 agent，各自 $ 與占比、由大到小，再點或 Esc 收起 | Task 2 (list), Task 1 (`spendWho`) |
| token 條照 `pane-bar.ts` 的配色依數值上色 | already so: `limitsSvg` paints with `ctxWindowPaint`/`fivePaint`/`weekPaint` (`hooks/pane-svg.ts:154-174`); no task |
| `:775` `todoBlock` 一律產生（終端機文字版加「條」）；0 條畫空圓環 | Task 1 (rows), Task 3 (overview keeps it, empty ring) |
| polish：focus 框、232px 時保住 EN 字樣。按鈕維持 28px。 | Task 3 (EN at 232px, 28px buttons; a long model name cut in its middle before `思考` drops, test 4); focus ring struck — the Client draws keyboard focus (`hooks/pane-tabs.ts`), not the Svg |
| proves (1) `paneParts` with `station: null` and four states has a `todo` part with four arcs and `56 條` | Task 2 test 1 |
| proves (2) `spendSvg` three categories, three arcs, lengths as their dollars | Task 2 test 3 |
| proves (3) `accountsOf` `{hm:'12:00', wd:4}` → `週四 12:00 重置的帳號` | struck — group I |
| proves (4) 232px long model name keeps 5 effort steps and `EN` | Task 3 test 3 |
| unverified: Claude Desktop 的 Pane 能不能跑 SVG 的 CSS／SMIL 動畫 | Task 2 (`SWEEP`, static at rest); Risks |
