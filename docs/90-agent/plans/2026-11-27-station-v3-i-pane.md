---
status: design-intent
task: task-20261127T011637
---

# Station v3 group I — Pane overview Implementation Plan

**Goal:** the Pane overview opens with one of three first rows — the gate countdown with ›, the terminal wait 已等 N 分 › keyed on `gateAt`, or 不需要你 — and below it the task, 現在在做, spend, the TODO counts and the foot, whole at 41×32 (328×512) as `mockup-F6.html` draws it.
**Architecture:** `hooks/pane-status.ts` gains `askState` (which of the three, from the pending file and `gateAt`) and `askRows` (the rows under the first row), switched on by a new `StatusInput.pending` that only `hooks/pane.ts`'s draw passes, so every caller that does not pass it draws what it drew before. `hooks/pane-svg.ts` draws the three first rows in `askSvg` and, on that same switch, draws 現在在做, the spend and the TODO as short rows instead of the two donuts, which is what makes 32 rows hold.
**Tech Stack:** Node >=22.13 type stripping of `.ts` (imports carry the `.ts` extension, hooks/pane-svg.ts:6-8); `node:test` CommonJS tests; no new dependency.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md) §7
**Planned at:** cb1e47a67

## Global Constraints

- The Pane mod cannot require `lib/`; lib rules are copied into `hooks/` and pinned by a test (hooks/pane-gate.ts:1-3, hooks/pane-status.ts:922-923).
- `hooks/pane-svg.ts` keeps no word list of its own: `tests/pane-lang.test.js:66-72` refuses `ZH_W`, `EN_W` or `BOTH_W` in it. New words that are not in `hooks/pane-lang.ts` sit in `hooks/pane-status.ts` the way F4's did (`PICK_ZH`/`PICK_EN`/`pickSay`, hooks/pane-status.ts:149-187); `hooks/pane-lang.ts` is not this group's file.
- Every English word carries no CJK (`tests/pane-lang.test.js:22` holds that rule for the shared table; this group's table follows it and its own test checks it).
- `OVERVIEW` (hooks/pane-status.ts:124) stays `['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot']`: `tests/overview-parity.test.js` keeps it equal to `lib/overview-fields.json`, which no group of this index owns. Block names do not change; only what the overview draws for them does.
- Geometry: one cell `CELL_PX = 8` px, one row `ROW_PX = 16` px, 41 columns = 328 px (hooks/pane-svg.ts:21, :189); an Svg source stays under `SVG_MAX = 131072` characters (hooks/pane-svg.ts:19); a hit layer is whole rows tall (`whole`, hooks/pane-svg.ts:1005).
- `gateAt` is stamped by `gateOpen` and deleted by `gateClose` (lib/registry.js:780-802); the Pane reads the entry each tick and the pending file through `parsePending`, which drops a file whose `until` has passed (hooks/pane-gate.ts:36-46).
- `.ts` files: two-space indent, no semicolons, single quotes. Tests: `'use strict'`, four-space indent, semicolons, `node:test` + `node:assert/strict`, hooks loaded with `import(pathToFileURL(...))` (tests/pane-svg-ask.test.js:1-7).
- Run only your own test file: `node --test tests/pane-v3-overview.test.js`. The fast suite is the parent's (`npm run test:fast`, package.json:12).
- A landed feature bumps the minor version with `scripts/version.js` from the source repo, at land, not in a task.

## Risks

- The terminal wait has no question text: with `gate.station` off hooks/gate.js writes no pending file (hooks/gate.js:147-156), and the entry keeps only `gateAsked: { stage, hash }`. The mockup's terminal frame shows the question; this plan draws the head row and 在 terminal 回答 only — Task 1 — its test pins `question: null` for that case so the gap is visible, not guessed.
- Overview tests that pass `tab: 'overview'` without `pending` must keep passing untouched (tests/pane-status.test.js has 31 overview mentions, tests/pane-svg.test.js 32) — Tasks 1 and 2 — each change is behind `input.pending !== undefined`; run `node --test tests/pane-status.test.js tests/pane-svg.test.js tests/pane-svg-ask.test.js tests/pane-svg-fit.test.js` once after the change, before committing.
- The task block's height (name on two rows plus `routeSvg`) was not measured; if the 41×32 fit test in Task 2 fails, the excess is there — Task 2 — print each part's height in the failing assertion message and trim the task block's name to one row in the v3 path only.
- `statusRows` drops spend and TODO rows when its row count passes `room` (`DROP`, hooks/pane-status.ts:918), and the Desktop room comes from the engine (hooks/pane.ts:1460), not from 32 — Task 2 — the fit test uses room 400 so the px budget is what is measured; the review checks the live Pane keeps the spend and TODO rows, and if it does not, the v3 path skips that drop.
- The mockup's first row has no Remote Control chip; the spec does not cut it, so the chip stays at the right end of the row — Task 2 — none to check; say it at the review.

## Task 1: the ask state and the rows under it

**Files:**
- Modify: `hooks/pane-status.ts` — `AskState`, `askState`, `askRows`, `askSay` and their words; `StatusInput.pending`; `statusRows` draws `askRows` on the overview when `pending` is given, and a 現在在做-less summary row when nothing runs
- Modify: `hooks/pane.ts:1472-1504` — the draw's `StatusInput` passes `pending: seen.pending`
- Read: `hooks/pane-gate.ts` — the `Pending` and `Question` types
- Read: `hooks/pane-bar.ts` — `secondsLeft` (:185), `cut`, `width`, `WIDE`
- Read: `lib/registry.js` — `gateOpen`/`gateClose` (:780-816), the stamp and the delete the terminal wait keys on
- Read: `.fankeel/build/2026-11-27-station-redesign/mockup-F6.html` — the three frames' words
- Test: `tests/pane-v3-overview.test.js`

**Interfaces:**
- Consumes: `Pending` = `{ questions: Question[]; until: number; at: number | null }` from `hooks/pane-gate.ts`
- Produces: `export type AskState = { kind: 'count'; secs: number; whole: number | null; question: string | null; meta: string | null } | { kind: 'terminal'; mins: number; question: string | null; meta: string | null } | { kind: 'clear' }`; `export function askState(input: { now: number; gateAt?: number | null; pending?: Pending | null; entry: Entry | null; lang?: Lang }): AskState`; `export function askRows(st: AskState, inner: number, lang?: Lang): Row[]`; `export type AskWord = keyof typeof ASK_ZH`; `export function askSay(lang: Lang | null | undefined, key: AskWord, vars?: Record<string, string | number>): string`; `StatusInput.pending?: Pending | null`

**Flows:** F6

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/pane-v3-overview.test.js`:

```js
'use strict';
// covers: pane#pane-ask
// station-v3 §7 (.fankeel/build/2026-11-27-station-redesign/mockup-F6.html): the overview's first row is the gate
// countdown, the terminal wait keyed on gateAt, or 不需要你; the rows under it fit 41×32.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const NOW = Date.parse('2026-11-27T04:40:13.000Z');
const M = 60000;
const CJK = /[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]/;
const entry = {
    task: 'Station 前端重新設計：先談使用定義、使用者場景、每個功能做什麼，分清 overview 與點進去看的 detail',
    stage: 'design', active: true,
    route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'],
    clock: { survey: [NOW - 173 * M, NOW - 161 * M], design: [NOW - 161 * M, null] },
    updated: new Date(NOW - M).toISOString(),
};
const Q = { question: '額度長條和近 30 天花費圖照這樣，接著畫回顧・花費和 Pane 嗎？', header: 'design', options: [{ label: '照這樣，畫其餘 (Recommended)' }, { label: '改圖' }, { label: '暫停' }] };
// gate.station 300 s, asked 47 s ago: 253 s left (the mockup's first frame).
const PENDING = { questions: [Q], at: NOW - 47000, until: NOW + 253000 };
const base = { id: '20e8a5f8-8952-46ed-9fc3-d05ac8782b31', entry, others: [], plan: null, cols: 41, room: 400, now: NOW, tab: 'overview', lang: 'zh' };
const texts = (rows, block) => rows.filter((r) => r.block === block && r.segs.length).map((r) => r.segs.slice(1).map((s) => s.text).join(''));

test('askState: a pending file not yet past its until is the countdown, with its question, stage, option count and recommendation', async () => {
    const { askState } = await load('pane-status');
    const st = askState({ now: NOW, gateAt: PENDING.at, pending: PENDING, entry });
    assert.deepEqual(st, { kind: 'count', secs: 253, whole: 300, question: Q.question, meta: 'design 站 · 3 個選項 · 建議：照這樣，畫其餘' });
});

test('askState: no pending file and the entry\'s gateAt is the terminal wait in whole minutes; the question is not known there', async () => {
    const { askState } = await load('pane-status');
    assert.deepEqual(askState({ now: NOW, gateAt: NOW - 16 * M - 59000, pending: null, entry }), { kind: 'terminal', mins: 16, question: null, meta: null });
    // A countdown run out is the terminal wait too: hooks/gate.js asks in the terminal after it.
    const over = Object.assign({}, PENDING, { until: NOW - 1 });
    assert.equal(askState({ now: NOW, gateAt: NOW - 6 * M, pending: over, entry }).kind, 'terminal');
});

test('askState: gateClose deletes gateAt (lib/registry.js:802), so the row goes back to clear', async () => {
    const { askState } = await load('pane-status');
    const open = Object.assign({}, entry, { gateAt: NOW - 3 * M });
    assert.equal(askState({ now: NOW, gateAt: open.gateAt, pending: null, entry: open }).kind, 'terminal');
    const closed = Object.assign({}, open);
    delete closed.gateAt;
    assert.deepEqual(askState({ now: NOW, gateAt: closed.gateAt, pending: null, entry: closed }), { kind: 'clear' });
    assert.deepEqual(askState({ now: NOW, gateAt: Number.NaN, pending: null, entry: closed }), { kind: 'clear' });
});

test('statusRows: with pending given the overview gate block is the head, the question on two rows at most, the meta and where to answer', async () => {
    const { statusRows } = await load('pane-status');
    const count = texts(statusRows(Object.assign({}, base, { gateAt: PENDING.at, pending: PENDING })), 'gate');
    assert.equal(count[0], 'gate 在等 · 還 253 秒');
    assert.ok(count.length >= 4 && count.length <= 5, count.join(' | '));
    assert.ok(count.slice(1, -2).join('').startsWith('額度長條'), count.join(' | '));
    assert.equal(count[count.length - 2], 'design 站 · 3 個選項 · 建議：照這樣，畫其餘');
    assert.equal(count[count.length - 1], '在監控站回答；倒數完改在 terminal 問');
    const wait = texts(statusRows(Object.assign({}, base, { gateAt: NOW - 16 * M, pending: null })), 'gate');
    assert.deepEqual(wait, ['等你回答 · 已等 16 分', '在 terminal 回答；這台沒開監控站倒數']);
    assert.deepEqual(texts(statusRows(Object.assign({}, base, { pending: null })), 'gate'), []);
});

test('statusRows: without pending the overview keeps F12\'s gate row, and the terminal keeps it whatever pending says', async () => {
    const { statusRows } = await load('pane-status');
    assert.deepEqual(texts(statusRows(Object.assign({}, base, { gateAt: NOW - 240000 })), 'gate'), ['gate 在等 · 已等 240 秒']);
    assert.deepEqual(texts(statusRows(Object.assign({}, base, { tab: undefined, gateAt: NOW - 240000, pending: PENDING })), 'gate'), ['gate 在等 · 已等 240 秒']);
});

test('statusRows: with pending given and nothing running, the summary row says so instead of being left out', async () => {
    const { statusRows, askSay } = await load('pane-status');
    assert.deepEqual(texts(statusRows(Object.assign({}, base, { pending: null })), 'summary'), [askSay('zh', 'nowNone')]);
    assert.deepEqual(texts(statusRows(base), 'summary'), []);
});

test('askSay: every word in both languages with the same {vars}, the English with no CJK; en askRows has no Chinese', async () => {
    const { askSay, askRows, ASK_KEYS } = await load('pane-status');
    const vars = (s) => (s.match(/\{\w+\}/g) || []).sort();
    for (const k of ASK_KEYS) {
        assert.doesNotMatch(askSay('en', k), CJK, k);
        assert.deepEqual(vars(askSay('en', k)), vars(askSay('zh', k)), k);
    }
    const rows = askRows({ kind: 'terminal', mins: 3, question: null, meta: null }, 40, 'en');
    assert.doesNotMatch(rows.map((r) => r.segs.map((s) => s.text).join('')).join('\n'), CJK);
});

test('hooks/pane.ts passes the pending file it read into the draw\'s StatusInput', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'hooks', 'pane.ts'), 'utf8');
    assert.match(src, /todoCur: state\.todo\.cur,\s*pending: seen\.pending,/);
});
```

2. Run it and watch it fail:

```
node --test tests/pane-v3-overview.test.js
```

Expected: every test fails on `askState is not a function` or the missing `pending:` line.

3. In `hooks/pane-status.ts`, change the pane-bar import at line 6 to take `secondsLeft` too, and add the pending type import under line 18:

```ts
import { str, list, width, cut, WIDE, DIM, minutes, bar, pct, fivePaint, weekPaint, secondsLeft } from './pane-bar.ts'
import type { Pending } from './pane-gate.ts'
```

4. In `hooks/pane-status.ts`, right after `pickSay` (line 187), add the words and the state:

```ts
// station-v3 §7 (.fankeel/build/2026-11-27-station-redesign/mockup-F6.html): the overview's first row and the rows
// under it. hooks/pane-lang.ts is not this change's file, so the words sit here as F4's did; `both` draws the Chinese.
const ASK_ZH = {
  count: 'gate 在等',
  left: '還 {n} 秒',
  terminal: '等你回答',
  waited: '已等 {n} 分',
  clear: '不需要你',
  clearWhy: '沒有關卡在等，也沒有撞檔、卡住或離開中',
  meta: '{s} 站 · {n} 個選項 · 建議：{r}',
  metaNone: '{s} 站 · {n} 個選項',
  atStation: '在監控站回答；倒數完改在 terminal 問',
  atTerminal: '在 terminal 回答；這台沒開監控站倒數',
  now: '現在在做',
  nowRun: '{r} 在跑 · {d} 完成',
  nowIdle: '等你，沒有代理在跑',
  nowNone: '沒有代理或背景指令在跑',
  shellMin: 'Shell · {n} 分',
  spendSplit: '主對話 {m} · 代理 {a}',
  todo: 'TODO',
}
export type AskWord = keyof typeof ASK_ZH
const ASK_EN: Record<AskWord, string> = {
  count: 'gate waiting',
  left: '{n}s left',
  terminal: 'waiting for your answer',
  waited: '{n} min so far',
  clear: 'Nothing needs you',
  clearWhy: 'no gate waiting, no shared files, nothing stuck, not away',
  meta: '{s} · {n} options · recommended: {r}',
  metaNone: '{s} · {n} options',
  atStation: 'answer in the station; after the countdown the terminal asks',
  atTerminal: 'answer in the terminal; no station countdown here',
  now: 'Now',
  nowRun: '{r} running · {d} done',
  nowIdle: 'waiting for you, no agent running',
  nowNone: 'no agent or background command running',
  shellMin: 'Shell · {n} min',
  spendSplit: 'main {m} · agents {a}',
  todo: 'TODO',
}
export const ASK_KEYS = Object.keys(ASK_ZH) as AskWord[]
export function askSay(lang: Lang | null | undefined, key: AskWord, vars: Record<string, string | number> = {}): string {
  return (lang === 'en' ? ASK_EN : ASK_ZH)[key].replace(/\{(\w+)\}/g, (m: string, k: string) => (Object.hasOwn(vars, k) ? String(vars[k]) : m))
}

// station-v3 §7: which first row the overview draws. A pending file whose until is still ahead is the countdown; else
// a gateAt on the entry (lib/registry.js gateOpen stamps it, gateClose deletes it) is the terminal wait; else nothing
// needs the user. The question is the pending file's first; with gate.station off there is no file, so none.
export type AskState =
  | { kind: 'count'; secs: number; whole: number | null; question: string | null; meta: string | null }
  | { kind: 'terminal'; mins: number; question: string | null; meta: string | null }
  | { kind: 'clear' }
export function askState(input: { now: number; gateAt?: number | null; pending?: Pending | null; entry: Entry | null; lang?: Lang }): AskState {
  const { now, pending, lang } = input
  const q = pending && Array.isArray(pending.questions) ? pending.questions[0] : undefined
  const question = q && typeof q.question === 'string' && q.question ? q.question : null
  const own = input.entry && typeof input.entry.stage === 'string' ? input.entry.stage : ''
  const stage = own || (q && typeof q.header === 'string' ? q.header : '')
  const opts = q && Array.isArray(q.options) ? q.options : []
  const REC = /\s*\(Recommended\)\s*$/
  const rec = opts.find((o) => o && typeof o.label === 'string' && REC.test(o.label))
  const meta = q ? askSay(lang, rec ? 'meta' : 'metaNone', { s: stage, n: opts.length, r: rec ? rec.label.replace(REC, '') : '' }) : null
  if (pending && pending.until > now) {
    const whole = pending.at !== null && pending.until > pending.at ? Math.round((pending.until - pending.at) / 1000) : null
    return { kind: 'count', secs: secondsLeft(pending.until, now), whole, question, meta }
  }
  const at = input.gateAt
  if (typeof at === 'number' && Number.isFinite(at)) return { kind: 'terminal', mins: Math.max(0, Math.floor((now - at) / 60000)), question: null, meta: null }
  return { kind: 'clear' }
}

// The overview's gate block from an AskState: the head (its words and the seconds left or the minutes waited), the
// question on two rows at most, cut on the second with the whole in `title`, the meta, and where to answer. Clear
// has no rows: hooks/pane-svg.ts draws 不需要你 in the ask row itself.
export function askRows(st: AskState, inner: number, lang?: Lang): Row[] {
  if (st.kind === 'clear') return []
  const head = st.kind === 'count' ? `${askSay(lang, 'count')} · ${askSay(lang, 'left', { n: st.secs })}` : `${askSay(lang, 'terminal')} · ${askSay(lang, 'waited', { n: st.mins })}`
  const rows: Row[] = [row('gate', title('gate', cut(head, inner)))]
  if (st.question) {
    const lines = wrap(st.question, inner)
    const rest = lines.slice(1).join(WIDE.test(lines[1] ?? '') ? '' : ' ')
    const two = lines.length > 2 ? [lines[0], cut(rest, inner)] : lines
    for (const t of two) rows.push(row('gate', { text: t, bold: true, title: st.question }))
  }
  if (st.meta) rows.push(row('gate', { ...dim(cut(st.meta, inner)), title: st.meta }))
  const where = askSay(lang, st.kind === 'count' ? 'atStation' : 'atTerminal')
  rows.push(row('gate', { ...dim(cut(where, inner)), title: where }))
  return rows
}
```

Note: `row`, `title`, `dim` and `wrap` are declared at lines 287-309, below this point; they are `const`s used only inside function bodies, so the order is fine at run time. If `tsc` reports them as used before declaration, move this block below `wrap` (after line 330).

5. In `hooks/pane-status.ts`, in `StatusInput` (after `gateAt?: number | null`, line 216), add:

```ts
  // station-v3 §7: the pending file hooks/gate.js writes, as hooks/pane-gate.ts parsePending read it, null with none.
  // Given, the overview's gate block is askRows and its summary says when nothing runs; absent keeps F12's rows, so a
  // caller that does not read the file draws what it drew before.
  pending?: Pending | null
```

6. In `hooks/pane-status.ts` `statusRows`, replace line 1042:

```ts
  const gate = gateBlock(input.gateAt, inner, now, lang)
```

with, in `hooks/pane-status.ts`:

```ts
  const gate = tab === 'overview' && input.pending !== undefined ? askRows(askState(input), inner, lang) : gateBlock(input.gateAt, inner, now, lang)
```

and in the overview summary of `hooks/pane-status.ts` (line 1110) replace:

```ts
      if (parts.length) blocks.push(parts.map(([t, to]): Row => ({ ...row('summary', dim(cut(t, inner))), jump: to })))
```

with, in `hooks/pane-status.ts`:

```ts
      if (parts.length) blocks.push(parts.map(([t, to]): Row => ({ ...row('summary', dim(cut(t, inner))), jump: to })))
      else if (input.pending !== undefined) blocks.push([{ ...row('summary', dim(cut(askSay(lang, 'nowNone'), inner))), jump: 'agents' }])
```

7. In `hooks/pane.ts`, in the draw's `StatusInput` literal, after `todoCur: state.todo.cur,` (line 1503), add:

```ts
      pending: seen.pending,
```

8. Run it and watch it pass:

```
node --test tests/pane-v3-overview.test.js
node --test tests/pane-status.test.js tests/pane-lang.test.js tests/overview-parity.test.js
```

9. Commit: `feat(pane): overview first row keyed on the pending file and gateAt (station-v3 §7)`.

## Task 2: the three first rows drawn, and the overview at 41×32

**Files:**
- Modify: `hooks/pane-svg.ts` — `askSvg` draws the terminal wait and the clear word; `paneParts` on the v3 overview draws the rows under the first row, 現在在做, the spend rows and the TODO counts in place of the cards and the donuts
- Read: `hooks/pane-status.ts` — `askState`, `askSay`, `AskState`, `TODO_STATES`, `StatusInput.pending` (Task 1)
- Read: `hooks/pane-shell.ts` — `shellLabel` (:64)
- Read: `hooks/pane-agents.ts` — `AgentNode` (:16), `SpendCats` (:320)
- Read: `.fankeel/build/2026-11-27-station-redesign/mockup-review-F6.md` — the fixed sizes: the countdown 16px bold, $ 16px bold, 16px between a cut name and its meta
- Test: `tests/pane-v3-overview.test.js`

**Interfaces:**
- Consumes: `askState(input): AskState`, `askSay(lang, key, vars): string`, `StatusInput.pending` from Task 1
- Produces: `AskIn.gate.waited?: string`, `AskIn.clear?: string`; part ids `jump-gate`, `jump-now`, `jump-spend`, `jump-todo` on the v3 overview (generic Client hit layers, as the other `jump-*` ids)

**Flows:** F6

**Dispatch:** implementer, opus — the 41×32 fit depends on part heights the plan could not measure, and trimming the task block if it does not fit is a layout judgement.

1. Write the failing test. Add at the end of `tests/pane-v3-overview.test.js`:

```js
// The mockup's three frames as paneParts input: the agents and shell of session 20e8a5f8, its spend and TODO.
const words = (source) => [...source.matchAll(/<text [^>]*>(?:<title>[^<]*<\/title>)?([^<]*)<\/text>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
const node = (i, end, usd) => ({ id: 'a' + i, title: i < 3 ? ['mockup F6 Pane', 'mockup F5 review overview', 'mockup F4 review spend'][i] : 'agent ' + i, type: 'fankeel-mockup', model: 'opus 5.5', effort: 'medium', at: NOW - 30 * M, end, tokens: null, kids: [], stalled: false, spend: { peak: 1000, usd, written: 0 } });
const RUNNING = [node(0, null, 0.49), node(1, null, 0.31), node(2, null, 0.65)];
const DONE = Array.from({ length: 39 }, (_, i) => node(3 + i, NOW - M, 0.1));
const SHELL = { id: 'b1', command: 'node scripts/serve.js', description: 'Serve project root on a free port', at: NOW - 138 * M, end: null, code: null };
const cat = (usd, share) => ({ usd, share, reports: 1 });
const SPEND = { main: cat(10.87, 29), foreground: null, background: cat(26.70, 71), workflow: null, total: 37.57 };
const TODOS = [['ready', 16], ['decision', 6], ['blocked', 12], ['watch', 44]].flatMap(([state, n]) => Array.from({ length: n }, (_, i) => ({ id: `${state}-${i}`, title: state + i, state })));
const frame = (over) => Object.assign({}, base, { room: 400, station: 'http://127.0.0.1:28888/', remote: true, version: '0.263.0', desktop: true, main: { model: 'opus 5.5', effort: 'high', spend: { usd: 10.87 } }, shells: [SHELL], todos: TODOS, pkey: 'F:/ymlab/fankeel', limits: { ctx: 19, five: null, seven: 10 } }, over);
const FRAMES = {
    count: frame({ gateAt: PENDING.at, pending: PENDING, agents: DONE }),
    terminal: frame({ gateAt: NOW - 16 * M, pending: null, agents: DONE }),
    clear: frame({ pending: null, agents: [...RUNNING, ...DONE] }),
};
const draw = async (input, more = {}) => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    return paneParts(input, statusRows(input), Object.assign({ client: true, spend: SPEND, gate: input.pending && input.pending.until > NOW ? input.pending : null }, more));
};
const heightOf = (p) => ('rows' in p ? p.rows.length * 16 : Number(/height="([\d.]+)"/.exec(p.source)[1]));

test('askSvg: the terminal wait reads 等你回答 and 已等 16 分 with a full ring; clear reads the word it is given', async () => {
    const { askSvg } = await load('pane-svg');
    const wait = askSvg({ gate: { label: '等你回答', secs: -1, waited: '已等 16 分' }, remote: 'on' }, 328);
    assert.deepEqual(words(wait), ['等你回答', '已等 16 分', '遠端', '已連']);
    assert.match(wait, /stroke-dasharray="40\.8 40\.8"/);
    assert.deepEqual(words(askSvg({ gate: null, remote: 'on', clear: '不需要你' }, 328)).slice(0, 1), ['不需要你']);
    // Without `clear` the word is F10's, as before.
    assert.deepEqual(words(askSvg({ gate: null, remote: 'on' }, 328)).slice(0, 1), ['沒有要你處理的']);
});

test('paneParts v3: row one is the countdown, then the question block opening the gate page', async () => {
    const ps = await draw(FRAMES.count);
    assert.equal(ps[0].id, 'remote');
    assert.deepEqual(words(ps[0].source).slice(0, 2), ['gate 在等', '還 253 秒']);
    const q = ps.find((p) => p.id === 'jump-gate');
    assert.ok(q, ps.map((p) => p.id).join(','));
    assert.ok(words(q.source).some((w) => w.startsWith('額度長條')));
    assert.ok(words(q.source).includes('在監控站回答；倒數完改在 terminal 問'));
    assert.deepEqual(q.hits[0].act, { press: 'station', to: '#/s/20e8a5f8-8952-46ed-9fc3-d05ac8782b31/gate' });
});

test('paneParts v3: the terminal wait is 等你回答 · 已等 16 分 and clears when gateAt goes; clear says 不需要你 and why', async () => {
    const wait = await draw(FRAMES.terminal);
    assert.deepEqual(words(wait[0].source).slice(0, 2), ['等你回答', '已等 16 分']);
    assert.deepEqual(wait[0].hits[1].act, { press: 'station', to: '#/s/20e8a5f8-8952-46ed-9fc3-d05ac8782b31/gate' });
    const gone = await draw(Object.assign({}, FRAMES.terminal, { gateAt: undefined }));
    assert.equal(words(gone[0].source)[0], '不需要你');
    assert.equal(gone[0].hits.length, 1);
    const clear = await draw(FRAMES.clear);
    assert.equal(words(clear[0].source)[0], '不需要你');
    assert.ok(words(clear[1].source).includes('沒有關卡在等，也沒有撞檔、卡住或離開中'));
    assert.ok(!clear.some((p) => p.id === 'jump-gate'));
});

test('paneParts v3: 現在在做, the spend rows and the TODO counts replace the cards and both donuts', async () => {
    const ps = await draw(FRAMES.clear);
    const now = ps.find((p) => p.id === 'jump-now');
    assert.ok(now, ps.map((p) => p.id).join(','));
    assert.ok(words(now.source).includes('現在在做'));
    assert.ok(words(now.source).includes('3 在跑 · 39 完成'));
    assert.ok(words(now.source).includes('mockup F6 Pane'));
    assert.ok(words(now.source).includes('Shell · 138 分'));
    const idle = (await draw(FRAMES.terminal)).find((p) => p.id === 'jump-now');
    assert.ok(words(idle.source).includes('等你，沒有代理在跑'));
    const spend = ps.find((p) => p.id === 'jump-spend');
    assert.ok(words(spend.source).includes('$37.57'));
    assert.ok(words(spend.source).includes('主對話 $10.87 · 代理 $26.70'));
    assert.ok(words(spend.source).includes('ctx 19%'));
    assert.ok(words(spend.source).includes('7d 10%'));
    const todo = ps.find((p) => p.id === 'jump-todo');
    assert.deepEqual(words(todo.source), ['TODO', '78', '可做', '16', '待決定', '6', '卡住', '12', '觀察', '44']);
    assert.ok(!ps.some((p) => p.source && p.source.includes('dn-sweep')), 'no donut on the v3 overview');
    assert.ok(!ps.some((p) => p.id === 'cards'));
    assert.ok(!ps.some((p) => p.source && /<text [^>]*>5h</.test(p.source)));
});

test('paneParts v3: each of the three frames fits 41×32 (328×512) under the tab bar with no scroll', async () => {
    const { tabsSvg, tabCounts } = await load('pane-svg');
    for (const [name, input] of Object.entries(FRAMES)) {
        const ps = await draw(input);
        const tabs = tabsSvg('overview', 41, 'zh', undefined, tabCounts(input)).rows * 16;
        const sum = ps.reduce((n, p) => n + heightOf(p), 0);
        assert.ok(tabs + sum <= 512, `${name}: tabs ${tabs} + parts ${sum} > 512 — ${ps.map((p) => `${p.id ?? 'rows'}:${heightOf(p)}`).join(' ')}`);
        for (const p of ps) if (p.source) assert.ok(p.source.length < 131072, `${name}: ${p.id} over SVG_MAX`);
    }
});

test('paneParts without pending keeps F12\'s overview: the donuts and the cards are drawn as before', async () => {
    const input = Object.assign({}, FRAMES.clear);
    delete input.pending;
    const ps = await draw(Object.assign(input, { room: 400 }));
    assert.ok(ps.some((p) => p.source && p.source.includes('dn-sweep')));
    assert.ok(!ps.some((p) => p.id === 'jump-now'));
});
```

2. Run it and watch it fail:

```
node --test tests/pane-v3-overview.test.js
```

Expected: Task 1's tests pass; the new ones fail on the missing `waited`/`clear` words and the missing `jump-now`, `jump-spend`, `jump-todo` parts.

3. In `hooks/pane-svg.ts`, extend the imports at lines 9 and 13:

```ts
import { TODO, GUARD, CONNECTED, FLAG, WHERE, INK, RAMP, stageColor, claimsOf, ago, DONE, OUT, TABS, RAILS, todoCount, TODO_STATES, pickSay, handed, askState, askSay } from './pane-status.ts'
import { KEEP_MS, shellLabel } from './pane-shell.ts'
```

4. In `hooks/pane-svg.ts`, change `AskIn` (line 798) and the two lines of `askSvg` that draw the seconds and the clear word. `AskIn`:

```ts
export type AskIn = { gate: { label: string; secs: number; whole?: number; waited?: string } | null; remote: 'on' | 'off' | 'unknown' | 'opening' | 'refused'; why?: string; clear?: string }
```

In `hooks/pane-svg.ts` `askSvg`, replace the `share` line (824) with:

```ts
    const share = g.waited !== undefined ? 1 : g.whole !== undefined && g.whole > 0 && g.secs >= 0 ? Math.min(1, g.secs / g.whole) : 1
```

and in `hooks/pane-svg.ts` the `secs` line (831) with:

```ts
    const secs = g.waited ?? (g.secs >= 0 ? say(lang, 'band.left', { n: g.secs }) : '')
```

and in `hooks/pane-svg.ts` the clear word (line 836):

```ts
  } else b += text(10, 20.5, fitPx(a.clear ?? say(lang, 'pend.none'), Math.max(12, room - 10)), a.clear ? { fill: LIT, bold: true } : {})
```

5. In `hooks/pane-svg.ts`, above `paneParts` (before line 1071), add the three v3 drawings:

```ts
// station-v3 §7 (mockup-F6.html pane-now): 現在在做 and, right, N 在跑 · N 完成; then up to three running agents, each
// its title and `model · $`; with none running, 等你 while a gate waits, else nothing runs; then the newest running
// shell with Shell · N 分. 16px between a cut name and its meta (mockup-review-F6.md).
function nowSvg(input: StatusInput, waiting: boolean, cols: number, lang?: Lang): string {
  const W = paneW(cols) - GO_PX
  const all = (l: AgentNode[]): AgentNode[] => l.flatMap((a) => [a, ...all(a.kids)])
  const agents = all(input.agents ?? []).filter((a) => !a.group)
  const run = agents.filter((a) => a.end === null)
  const shell = (input.shells ?? []).filter((s) => s.end === null).sort((a, b) => b.at - a.at)[0]
  let b = text(10, 12, askSay(lang, 'now'), { fill: LIT, bold: true })
  if (run.length) {
    const n = askSay(lang, 'nowRun', { r: run.length, d: agents.length - run.length })
    b += text(W - px(n), 12, n)
  }
  let y = ROW_PX
  const line = (name: string, meta: string): void => {
    b += text(10, y + 12, fitPx(name, Math.max(12, W - 10 - px(meta) - 16)), { fill: LIT, title: name })
    b += text(W - px(meta), y + 12, meta)
    y += ROW_PX
  }
  for (const a of run.slice(0, 3)) line(a.title, `${a.model}${a.spend && Number.isFinite(a.spend.usd) ? ` · $${a.spend.usd.toFixed(2)}` : ''}`)
  if (!run.length) {
    b += text(10, y + 12, fitPx(askSay(lang, waiting ? 'nowIdle' : 'nowNone'), W - 10))
    y += ROW_PX
  }
  if (shell) line(shellLabel(shell.command, shell.description), askSay(lang, 'shellMin', { n: Math.max(0, Math.floor((input.now - shell.at) / 60000)) }))
  return svgDoc(paneW(cols), y, b)
}

// pane-spend: 花費 grey at the left and the total 16px bold at the right, two rows tall; then 主對話 $ · 代理 $; then
// ctx and 7d, each a short well and its percent, side by side. No spend read, the meters alone; neither, ''.
function spendV3Svg(cats: SpendCats | null, limits: StatusInput['limits'], cols: number, lang?: Lang): string {
  const W = paneW(cols) - GO_PX
  const usd = (n: number): string => `$${n.toFixed(2)}`
  let b = ''
  let y = 0
  if (cats) {
    b += text(10, 20, say(lang, 'spend.head'))
    b += `<text x="${r1(W)}" y="21" fill="${LIT}" font-size="16" font-weight="700" text-anchor="end">${esc(usd(cats.total))}</text>`
    const theirs = (['foreground', 'background', 'workflow'] as const).reduce((n, k) => n + (cats[k]?.usd ?? 0), 0)
    const split = askSay(lang, 'spendSplit', { m: usd(cats.main?.usd ?? 0), a: usd(theirs) })
    b += text(10, 2 * ROW_PX + 12, fitPx(split, W - 10), { title: split })
    y = 3 * ROW_PX
  }
  const meters: [string, number | null | undefined, string][] = [
    ['ctx', limits?.ctx, typeof limits?.ctx === 'number' ? fivePaint(limits.ctx).color : DIM],
    ['7d', limits?.seven, typeof limits?.seven === 'number' ? weekPaint(limits.seven, null).color : DIM],
  ]
  const half = (W - 10) / 2
  let drawn = 0
  for (const [label, v, color] of meters) {
    if (typeof v !== 'number' || !Number.isFinite(v)) continue
    const x0 = 10 + drawn * half
    const said = `${label} ${Math.round(v)}%`
    b += text(x0, y + 15, said)
    b += well(x0 + px(said) + 8, y, Math.max(24, half - px(said) - 16), v / 100, color)
    drawn++
  }
  if (drawn) y += LIMIT_ROW
  return y ? svgDoc(paneW(cols), y, b) : ''
}

// pane-todo-sum: TODO, the open count 16px bold, then each state's word and count on one row; a pair that does not
// fit is left off (the alt has them all). None open, todos.none.
function todoSumSvg(todos: TodoEntry[], cols: number, lang?: Lang): string {
  const W = paneW(cols) - GO_PX
  const head = askSay(lang, 'todo')
  let b = text(10, 20, head, { fill: LIT, bold: true })
  let x = 10 + px(head) + 8
  const n = String(todos.length)
  b += `<text x="${r1(x)}" y="21" fill="${LIT}" font-size="16" font-weight="700">${n}</text>`
  x += px(n, 16) + 12
  if (!todos.length) b += text(x, 20, fitPx(say(lang, 'todos.none'), Math.max(12, W - x)))
  for (const [state, word] of todos.length ? TODO_STATES : []) {
    const w = say(lang, word)
    const c = String(todos.filter((t) => t.state === state).length)
    if (x + px(w) + 4 + px(c) > W) break
    b += text(x, 20, w)
    x += px(w) + 4
    b += text(x, 20, c, { fill: LIT, bold: true })
    x += px(c) + 10
  }
  return svgDoc(paneW(cols), 2 * ROW_PX, b)
}
```

6. In `hooks/pane-svg.ts` `paneParts`, change the overview's ask row (lines 1124-1138) to read the ask state when the caller passed `pending`, and to draw the rows under it:

```ts
  const overview = client && !!entry && input.tab === 'overview'
  // station-v3 §7: the caller that reads the pending file (hooks/pane.ts) passes `pending`; then the first row is the
  // countdown, the terminal wait or 不需要你, and the overview below it is the short one that fits 41×32.
  const v3 = overview && input.pending !== undefined
  const st = v3 ? askState(input) : null
  if (overview) {
    const gateRows = rows.filter((r) => r.block === 'gate' && r.segs.length)
    const g = st
      ? st.kind === 'count'
        ? { label: askSay(lang, 'count'), secs: st.secs, ...(st.whole ? { whole: st.whole } : {}) }
        : st.kind === 'terminal' ? { label: askSay(lang, 'terminal'), secs: -1, waited: askSay(lang, 'waited', { n: st.mins }) } : null
      : more.gate
        ? { label: say(lang, 'svg.gate'), secs: secondsLeft(more.gate.until, now), ...(more.gate.at !== null && more.gate.until > more.gate.at ? { whole: Math.round((more.gate.until - more.gate.at) / 1000) } : {}) }
        : gateRows.length ? { label: say(lang, 'svg.gate'), secs: -1 } : null
    const clear = st && st.kind === 'clear' ? { clear: askSay(lang, 'clear') } : {}
    const a: AskIn = more.remoteOpening ? { gate: g, remote: 'opening', ...clear } : more.remoteRefused ? { gate: g, remote: 'refused', why: more.remoteRefused } : { gate: g, remote: input.remote === true ? 'on' : input.remote === false ? 'off' : 'unknown', ...clear }
    const W = paneW(cols)
    const box = askBox(a, W, lang)
    const chip: Hit = { x: box.chipX, y: 0, w: box.chipW, h: ASK_H, act: { press: 'remote' }, name: say(lang, 'pend.remoteSay', { s: box.word }) }
    const hits: Hit[] = [chip]
    const gateName = g ? (g.waited ? `${g.label}，${g.waited}` : g.secs >= 0 ? say(lang, 'pend.gateSay', { w: g.label, n: g.secs }) : g.label) : ''
    if (g && a.remote !== 'refused') hits.push({ x: 0, y: 0, w: box.chipX - 8, h: ASK_H, act: jumpAct('gate', input.id), name: gateName })
    const said = st && st.kind === 'clear' ? askSay(lang, 'clear') : gateRows.length ? altOf(gateRows.map((r) => r.segs)) : say(lang, 'pend.none')
    parts.push({ source: askSvg(a, W, { lang, mark: more.mark }), alt: `${said}\n${chip.name}`, id: 'remote', cells: ASK_H / ROW_PX, hits })
    if (st && st.kind === 'clear') {
      const why: Row[] = [{ block: 'gate', segs: [{ text: ' ' }, { text: askSay(lang, 'clearWhy'), color: WHERE }] }]
      parts.push({ source: linesSvg(why, cols), alt: askSay(lang, 'clearWhy') })
    } else if (st && gateRows.length > 1) {
      const under = gateRows.slice(1)
      const src = whole(linesSvg(under, cols, GO_PX))
      const cells = tall(src)
      draw(goOver(src, cols, stateOf(more.mark, 'jump-gate', 0)), under, { id: 'jump-gate', cells, hits: [{ x: 0, y: 0, w: W, h: cells * ROW_PX, act: jumpAct('gate', input.id), name: `${gateName}。${say(lang, 'svg.gate')}` }] })
    }
  }
  const spendBefore = !cats || !entry ? [] : input.tab === 'overview' ? ['foot'] : []
  // The v3 overview draws its spend from its spend or limits block, never the donut above the foot.
  let spent = v3 || !spendBefore.length
  // The v3 overview's spend rows carry ctx and 7d, so the limits block is not drawn on its own while a spend block is.
  const hasSpend = rows.some((r) => r.block === 'spend' && r.segs.length)
```

Delete the two original lines this replaces: `const spendBefore = …` and `let spent = !spendBefore.length` (lines 1139-1140) are now inside the block above.

7. In `hooks/pane-svg.ts` `paneParts`, in the block loop, right after `if (!first) continue` (line 1150), add:

```ts
    if (v3 && hasSpend && block.some((r) => r.block === 'limits')) continue
```

and in `hooks/pane-svg.ts`, right after `if (name === 'spend') spent = true` (line 1158), add:

```ts
    // station-v3 §7: on the v3 overview the counts are 現在在做, the spend is three rows with ctx and 7d, the TODO
    // one row of counts; each a drawing with its › and one press to its tab, as the other jumping blocks.
    if (v3 && entry && (name === 'summary' || name === 'spend' || name === 'limits' || name === 'todo')) {
      const tab: Tab = name === 'summary' ? 'agents' : name === 'todo' ? 'todo' : 'spend'
      const src = name === 'summary' ? nowSvg(input, !!st && st.kind !== 'clear', cols, lang) : name === 'todo' ? todoSumSvg(input.todos ?? [], cols, lang) : spendV3Svg(cats, input.limits, cols, lang)
      if (!src) continue
      const id = `jump-${name === 'summary' ? 'now' : name === 'limits' ? 'spend' : name}`
      const s = whole(src)
      const cells = tall(s)
      draw(goOver(s, cols, stateOf(more.mark, id, 0)), body, { id, cells, hits: [{ x: 0, y: 0, w: paneW(cols), h: cells * ROW_PX, act: { press: 'tab', tab }, name: `${altOf([top.segs])}。${say(lang, 'card.go', { w: say(lang, `tab.${tab}` as Word) })}` }] })
      continue
    }
```

`cats` is declared at line 1121, above the ask row, so it is in scope here.

8. Run it and watch it pass:

```
node --test tests/pane-v3-overview.test.js
node --test tests/pane-svg-ask.test.js tests/pane-svg.test.js tests/pane-svg-fit.test.js tests/pane-donut-once.test.js tests/pane-todo-svg.test.js tests/pane-spend-donut.test.js
```

If the fit test fails, its message lists each part's height; the task block (`jump-task`) is the one to shorten, in the v3 path only: draw `plain.slice(0, from)` cut to one row there.

9. Commit: `feat(pane): v3 overview — three first rows, now, spend and TODO rows at 41x32 (station-v3 §7)`.

## Coverage

| promise | task |
|---|---|
| The overview's first row is one of three: the gate countdown with ›, the terminal wait 已等 N 分 ›, or 不需要你. | Task 1 (`askState`, `askRows`), Task 2 (`askSvg`, the ask row in `paneParts`) |
| The terminal wait is keyed on `gateAt`. gateClose deletes it (lib/registry.js:802), so the row clears. | Task 1 (`askState` terminal branch and its gateClose test), Task 2 (the cleared frame test) |
| The rows below it show the task, the stage dots, what it is doing now, spend, the TODO summary and the foot, at 328×512 with no scroll. This matches `mockup-F6.html`. | Task 2 (`nowSvg`, `spendV3Svg`, `todoSumSvg`, the 41×32 fit test); the task block and the foot are today's drawings |
