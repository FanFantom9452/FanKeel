---
status: design-intent
last_verified: 2026-11-17
---

# P1 pane-overview：Pane 總覽吸收 Band 的欄位 Implementation Plan

**Goal:** the Pane's overview tab draws the eight fields of mockup-F12 — gate, clash, away, task, limits, summary (the counts), spend, foot — in that order, the list written once in `lib/overview-fields.json`, and the names the band shared with the Pane defined in `hooks/pane-status.ts`.
**Architecture:** `statusRows` (`hooks/pane-status.ts:524`) gains a gate row, a limits block (ctx/5h/7d), a spend row, a one-row away brief and a 遠端 mark on the main row, joins the plan steps to the overview's `summary` count row (the block keeps its name, so `hooks/pane-svg.ts:1004` still draws the count cards), and sorts the overview's blocks by an exported `OVERVIEW` list. The mod cannot read `lib/` (`hooks/pane-status.ts:492`), so `OVERVIEW` is written in the hook and `tests/overview-parity.test.js` holds it equal to `lib/overview-fields.json`. The band's shared names are copied into `pane-status.ts`; `hooks/pane-band.ts` stays untouched for P2 to delete.
**Tech Stack:** TypeScript mod files loaded by node's type stripping (`tests/pane-status.test.js:9`), `node:test`, Node `>=22.13`, no dependencies.
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

Spec sections: Flows F12; Files 表 `hooks/pane-status.ts` 與 `lib/overview-fields.json` 列; proves it done 第三條的 Pane 半. Index row: `P1 pane-overview` in [2026-11-17-station-react-index.md](2026-11-17-station-react-index.md).

## Global Constraints

- Node `>=22.13` (`package.json` `engines.node`); `package.json` has no `dependencies` — none is added (CONTRIBUTING.md, Issue first, Maintenance: "no new dependency").
- Tests are `node --test`; an implementer runs only `node --test tests/<file>` for its own files. `npm test` is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js` and is the parent's to run.
- A new file has to be staged (`git add`) before `tests/source.test.js` can see it (CONTRIBUTING.md, Tests row). Its exported-name check reads only `module.exports = {…}` (`tests/source.test.js:121`), so the `.ts` exports here are not counted, but every new one still gets a test that reads it.
- `hooks/pane-status.ts` makes no engine call, so its tests run it under plain node (`hooks/pane-status.ts:1-3`); the mod cannot require `lib/` (`hooks/pane-status.ts:492-493`). Only erasable TypeScript: type annotations, `import type`, `as`, `as const` — no `enum`, `namespace` or parameter properties.
- Every word in `hooks/pane-lang.ts` exists in both `ZH` and `EN` with the same `{vars}`, and the English carries no CJK (`tests/pane-lang.test.js:15-19`); `summary.*` stays Chinese under `both` (`hooks/pane-lang.ts:208-211`).
- The Desktop Pane is 41 columns by 32 rows (`hooks/pane.ts:1097`); a drawn row never passes `cols` (`fit`, `hooks/pane-status.ts:413`).
- `hooks/pane-band.ts`, `hooks/pane-svg.ts`, `hooks/pane.ts` and their tests are P2's (index row `P2 band`): read, never changed here.
- Version numbers move only through `scripts/version.js` (CONTRIBUTING.md, Version numbers) — at land, not in this group.
- Plans live in `docs/90-agent/plans` (`.fankeel/map.md` filing); commits use the repository's `type: subject` prefix (`git log`: `docs:`, `chore:`).

## Risks

- Accepted until P2: `hooks/pane-svg.ts:956` puts the spend Svg before `foot` on the overview, so with the new `spend` text row Claude Desktop shows the spend twice until P2 keys the Svg on the `spend` block — Task 2 — nothing in P1 fixes it (pane-svg.ts is P2's); the step-4 run of `tests/pane-svg.test.js` only confirms it stays green.
- Accepted until P2: the clash turns to GUARD in the text rows, but `hooks/pane-svg.ts:432` and `clashSvg` draw it with pane-band's `FLAG`, so Desktop's clash stays red until P2 repoints its imports — Task 1 — nothing in P1 fixes it; `tests/pane-svg.test.js` asserts the Svg's colour, not the rows', and stays green.
- 共用介面 fixes `limits` as integer percents 0 to 100 (ctx the share of the context window used, five and seven `percentUsed`); `limitsBlock` draws whatever number it gets, so a P2 that passes tokens or a fraction draws a wrong bar — Task 2 — the unit is written into `StatusInput`'s comment and the tests feed integers only.
- `StatusInput` has `gateAt` and no `until` or question text, so the gate row counts seconds since the gate went out, not seconds left, and carries no question (the mockup's `left`/`whole`/`said`) — Task 2 — a seconds-left form needs a `gateUntil` row in 共用介面; said in the return, not invented.

## Task 1: Shared names defined in pane-status.ts; the clash as a warning

**Flows:** F12

**Files:**
- Modify: `hooks/pane-status.ts` — drop the `./pane-band.ts` import (line 6); define `RAMP, TODO, GUARD, FLAG, WHERE, CLASH, INK, CONNECTED, stageColor, claimsOf, clashes, since, lastStopped, awaySince, awaySegs` (copied from `hooks/pane-band.ts:39-140`); widen `Seg` with `backgroundColor` and `gap`; the clash rows and rail in GUARD
- Read: `hooks/pane-band.ts` — the definitions copied, lines 13-140; left untouched
- Read: `hooks/pane-bar.ts` — `minutes` (:181), `list`
- Read: `hooks/pane-lang.ts` — `band.away`, `band.passed`, `band.stopped`, which `awaySegs` says
- Test: `tests/pane-status.test.js`

**Interfaces:**
- Consumes: none
- Produces: from `hooks/pane-status.ts`, with the signatures `hooks/pane-band.ts:13-142` has now: `RAMP: Record<string, string>`, `TODO`, `GUARD`, `FLAG`, `WHERE`, `CLASH`, `INK`, `CONNECTED` (hex strings), `stageColor(stage: string): string`, `claimsOf(entry: Entry): string[]`, `clashes(entry: Entry, others: { entry: Entry }[]): number`, `since(entry: Entry, stage: string): number | null`, `lastStopped(v: unknown): { kind?: unknown; command?: unknown; more: number } | null`, `awaySince(entry: Entry): number | undefined`, `awaySegs(entry: Entry, now: number, lang?: Lang): Seg[]`; `Seg` is now `{ text: string; color?: string; backgroundColor?: string; bold?: boolean; gap?: number; press?: 'station' | 'fold' | 'todo' | 'lang'; fold?: Fold; to?: string; title?: string }`, a superset of pane-band's `Seg`; `RAILS.clash === GUARD`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `tests/pane-status.test.js`, replace line 30 (`const RAIL = …`) with:

```js
const RAIL = { clash: '#d7af5f', away: '#d7af5f', view: SECOND, tasks: SECOND, agents: SECOND, shells: SECOND, notes: SECOND, todo: SECOND, foot: '#585858' };
```

   In `tests/pane-status.test.js`, replace lines 118-120 (the three expected clash rows) with:

```js
        { block: 'clash', segs: [{ text: '▌', color: '#d7af5f' }, { text: '⚑ 撞檔', color: '#d7af5f', bold: true }] },
        { block: 'clash', segs: [{ text: '▌', color: '#d7af5f' }, { text: '⚑ hooks/mod.ts', color: '#d7af5f', bold: true }] },
        { block: 'clash', segs: [{ text: '▌', color: '#d7af5f' }, { text: '  站頁看得到對話全文' }, { text: ' @ build · 2h', color: SECOND }], who: other.id },
```

   In `tests/pane-status.test.js`, line 432, the clash rail check becomes:

```js
    for (const row of drawn(rows, 'clash')) assert.deepEqual(row.segs[0], { text: '▌', color: '#d7af5f' }, line(row));
```

   In `tests/pane-status.test.js`, append at the end of the file:

```js
test('F12: the names the band and the Pane shared are defined in pane-status.ts with the band\'s values, and it imports nothing from pane-band.ts', async () => {
    const m = await load();
    const src = require('node:fs').readFileSync(path.join(__dirname, '..', 'hooks', 'pane-status.ts'), 'utf8');
    assert.doesNotMatch(src, /from '\.\/pane-band\.ts'/);
    assert.deepEqual(m.RAMP, { survey: '#5f5f87', design: '#5f5fd7', plan: '#5f87af', build: '#5f87d7', verify: '#5fafff', audit: '#5fd787', land: '#5fd7ff' });
    assert.deepEqual([m.TODO, m.GUARD, m.FLAG, m.WHERE, m.CLASH, m.INK, m.CONNECTED], ['#878787', '#d7af5f', '#ff5f5f', '#8a8a8a', '#ff0000', '#000000', '#87af5f']);
    assert.equal(m.stageColor('plan'), '#5f87af');
    assert.equal(m.stageColor('init'), '#8a8a8a');
    assert.deepEqual(m.claimsOf({ claims: ['b'], scope: ['a'] }), ['b']);
    assert.deepEqual(m.claimsOf({ scope: ['a'] }), ['a']);
    assert.equal(m.clashes(entry, [other, apart]), 1);
    assert.equal(m.since(entry, 'design'), NOW - 38 * 60000 - 5000);
    assert.equal(m.since({ clock: { plan: [5, null] } }, 'plan'), 5);
    assert.equal(m.since({}, 'build'), null);
    assert.deepEqual(m.lastStopped([{ kind: 'a' }, { kind: 'b', command: 'c' }]), { kind: 'b', command: 'c', more: 1 });
    assert.deepEqual(m.lastStopped({ kind: 'x' }), { kind: 'x', more: 0 });
    assert.equal(m.lastStopped(null), null);
    assert.equal(m.awaySince({ leavingAt: 5, handoverAt: '2026-10-11T00:00:00.000Z' }), 5);
    assert.equal(m.awaySince({ handoverAt: '2026-10-11T00:00:00.000Z' }), NOW);
    assert.equal(m.awaySince({}), undefined);
    const left = { ...entry, leavingAt: NOW - 7 * 60000, preanswered: { verify: 1 }, stopped: [{ kind: 'merge', command: 'git merge main' }, { kind: 'push', command: 'git push' }] };
    assert.deepEqual(m.awaySegs(left, NOW), [
        { text: ' 離開中 7 分 ', backgroundColor: '#d7af5f', color: '#000000', bold: true, gap: 2 },
        { text: '代答 verify', color: '#d7af5f', gap: 1 },
        { text: '停在 push：git push +1', color: '#ff5f5f', bold: true, gap: 1 },
    ]);
    assert.deepEqual(m.awaySegs(entry, NOW), []);
});

test('F12: the clash is a warning, GUARD on every row, not the error red', async () => {
    const m = await load();
    const rows = drawn(status(m, { others: [other] }), 'clash');
    assert.ok(rows.length >= 3);
    for (const r of rows) assert.ok(r.segs.every((s) => s.color === undefined || s.color === m.GUARD || s.color === SECOND), line(r));
    assert.equal(m.RAILS.clash, m.GUARD);
});
```

2. Run it and watch it fail:

```
node --test tests/pane-status.test.js
```

   Expected: the two new tests fail (`m.RAMP` is undefined; the clash rows are `#ff5f5f`), and the three edited expectations fail on colour.

3. Write the implementation. In `hooks/pane-status.ts`, replace line 6 (`import { WHERE, FLAG, GUARD, TODO, claimsOf, lastStopped, awaySince } from './pane-band.ts'`) with nothing, and replace line 16 with:

```ts
export { str, list, width, cut, WIDE }
```

   In `hooks/pane-status.ts`, replace the `Seg` type (line 25) with:

```ts
// `backgroundColor` and `gap` are the band's (awaySegs): a badge's ground, and the cells of space before a segment.
export type Seg = { text: string; color?: string; backgroundColor?: string; bold?: boolean; gap?: number; press?: 'station' | 'fold' | 'todo' | 'lang'; fold?: Fold; to?: string; title?: string }
```

   In `hooks/pane-status.ts`, directly after the imports (above `export type Entry`), add — the values and bodies are `hooks/pane-band.ts:39-140` as they are:

```ts
// F12: the names the band and the Pane shared, defined here since the Pane takes the band's place.
// hooks/pane-band.ts keeps its own copy until it is removed.
// TokenBar's fankeel ramp (xterm 60 62 67 68 75 78 81), as hex.
export const RAMP: Record<string, string> = {
  survey: '#5f5f87',
  design: '#5f5fd7',
  plan: '#5f87af',
  build: '#5f87d7',
  verify: '#5fafff',
  audit: '#5fd787',
  land: '#5fd7ff',
}
// The stations still ahead, and a task not begun.
export const TODO = '#878787'
export const GUARD = '#d7af5f'
export const FLAG = '#ff5f5f'
export const WHERE = '#8a8a8a'
export const CLASH = '#ff0000'
export const INK = '#000000'
// The ✓ of 遠端: the green of a finished task in the Pane.
export const CONNECTED = '#87af5f'

// A stage off the ramp (init, or one a later version adds) is drawn as secondary text.
export const stageColor = (stage: string): string => (Object.hasOwn(RAMP, stage) ? RAMP[stage] : WHERE)

export const claimsOf = (entry: Entry): string[] => list(entry.claims ?? entry.scope)

// How many other sessions hold a file this one holds.
export function clashes(entry: Entry, others: { entry: Entry }[]): number {
  const mine = claimsOf(entry)
  return others.filter((other) => claimsOf(other.entry).some((file) => mine.includes(file))).length
}

// When this visit to `stage` began: the last move into it, else the stage's
// first clock mark. `clock` keeps one pair a stage, so a route-back reads
// there as one long visit.
export function since(entry: Entry, stage: string): number | null {
  const moves = Array.isArray(entry.moves) ? entry.moves : []
  for (let i = moves.length - 1; i >= 0; i--) {
    const move = moves[i]
    if (Array.isArray(move) && move[0] === stage && typeof move[1] === 'number') return move[1]
  }
  const clock = (entry.clock && typeof entry.clock === 'object' ? entry.clock : {}) as Record<string, unknown>
  const pair = clock[stage]
  return Array.isArray(pair) && typeof pair[0] === 'number' ? pair[0] : null
}

// docs/03-decisions/2026-11-06-away-queue.md: `stopped` is a list now, an older
// record one object; the newest is drawn, with how many more wait behind it.
// lib/registry.js stoppedOf is the same shape — the mod cannot require it.
export function lastStopped(v: unknown): { kind?: unknown; command?: unknown; more: number } | null {
  const list = Array.isArray(v) ? v : v && typeof v === 'object' ? [v] : []
  const last = list[list.length - 1]
  return last && typeof last === 'object' ? { ...(last as { kind?: unknown; command?: unknown }), more: list.length - 1 } : null
}

// The most characters of a stopped command awaySegs draws.
const STOPPED_COLS = 40

// away-stuck design §7: away is leavingAt (the user said 要離開, a number) or
// handoverAt (option one of the handover gate, an ISO string), leavingAt first.
export function awaySince(entry: Entry): number | undefined {
  const left = entry.leavingAt
  if (typeof left === 'number' && Number.isFinite(left)) return left
  const handed = typeof entry.handoverAt === 'string' ? Date.parse(entry.handoverAt) : NaN
  return Number.isFinite(handed) ? handed : undefined
}

// docs/03-decisions/2026-11-05-away-entrance.md: the away group as one line of
// segments — how long, which gates passed, the newest stop that waits.
export function awaySegs(entry: Entry, now: number, lang?: Lang): Seg[] {
  const since = awaySince(entry)
  if (since === undefined) return []
  const marks = entry.preanswered && typeof entry.preanswered === 'object' ? Object.keys(entry.preanswered as Record<string, unknown>) : []
  const stopped = lastStopped(entry.stopped)
  const segs: Seg[] = [{ text: say(lang, 'band.away', { n: minutes(now - since) }), backgroundColor: GUARD, color: INK, bold: true, gap: 2 }]
  if (marks.length) segs.push({ text: say(lang, 'band.passed', { s: marks.join(' ') }), color: GUARD, gap: 1 })
  if (stopped && typeof stopped.kind === 'string') {
    const c = [...String(stopped.command ?? '')].slice(0, STOPPED_COLS).join('') + (stopped.more > 0 ? ` +${stopped.more}` : '')
    segs.push({ text: say(lang, 'band.stopped', { k: stopped.kind, c }), color: FLAG, bold: true, gap: 1 })
  }
  return segs
}
```

   In `hooks/pane-status.ts`, in `RAILS` (line 81), the clash becomes a warning:

```ts
  clash: GUARD,
```

   In `hooks/pane-status.ts`, in `clashBlock` (lines 263 and 273), the file row and the head take GUARD:

```ts
    rows.push(row('clash', { text: `⚑ ${shown}`, color: GUARD, bold: true, ...(shown === file ? {} : { title: file }) }))
```

   and the head (line 273, in `hooks/pane-status.ts`):

```ts
  // The head, in the same style as the other blocks' but in GUARD — a shared file is a warning, not an error — keeps its ⚑.
  if (rows.length) rows.unshift(row('clash', { text: `⚑ ${say(lang, 'fold.files')}`, color: GUARD, bold: true }))
```

4. Run it and watch it pass:

```
node --test tests/pane-status.test.js
```

   Then confirm the importers still load and pass, without changing them: `node --test tests/pane-svg.test.js tests/pane-state.test.js tests/pane-main-spend.test.js tests/pane-spend.test.js`. A failure there is reported by test name, not fixed (those files are P2's or untouched).

5. Commit: `git add hooks/pane-status.ts tests/pane-status.test.js` and `git commit -m "feat(pane): shared band names defined in pane-status; clash drawn as a warning"`.

## Task 2: The overview's eight fields, lib/overview-fields.json and the parity test

**Flows:** F12

**Files:**
- Modify: `hooks/pane-status.ts` — `StatusInput.limits` and `.remote`; `gateBlock`, `awayBrief`, `limitsBlock`, `spendBlock`, `remoteSegs`; `mainRow` ends in 遠端; the `summary` row opens with the plan steps; `OVERVIEW` and the overview's order; `RAILS`, `ALARMS`, `DROP`
- Modify: `hooks/pane-lang.ts` — seven new words, added only (no `band.*` or `svg.*` key renamed or removed; `band.remote`, `spend.head`, `spend.main` are read as they are): `status.gateWait`, `status.awayBrief`, `status.briefPassed`, `status.briefStopped`, `status.briefStuck`, `summary.tasks`, `spend.agents`
- Modify: `lib/overview-fields.json` — new, the eight fields
- Read: `hooks/pane-bar.ts` — `bar` (:121), `pct` (:186), `fivePaint` (:102), `weekPaint` (:111), `DIM` (:39), type `Paint` (:11)
- Read: `hooks/pane-agents.ts` — type `Spend` (:146), `AgentNode.spend`
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F12.html` — the overview's `data-block` order, line 291
- Test: `tests/pane-status.test.js`
- Test: `tests/overview-parity.test.js`

**Interfaces:**
- Consumes: Task 1's `GUARD`, `WHERE`, `CONNECTED`, `awaySince`, `lastStopped` and `Seg` from `hooks/pane-status.ts`
- Produces: `export const OVERVIEW = ['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot'] as const` in `hooks/pane-status.ts`; `StatusInput.limits?: { ctx: number | null; five: number | null; seven: number | null }`, each an integer percent 0 to 100 (ctx the context window used, five and seven `percentUsed`), null for no reading; `StatusInput.remote?: boolean | null`; new row blocks `gate`, `limits`, `spend`, and `summary` kept by name; `lib/overview-fields.json` exactly `{"fields":["gate","clash","away","task","limits","summary","spend","foot"]}`; pane-lang keys `status.gateWait`, `status.awayBrief`, `status.briefPassed`, `status.briefStopped`, `status.briefStuck`, `summary.tasks`, `spend.agents`, added only

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing tests. Create `lib/overview-fields.json` only in step 3; first the tests.

   In `tests/pane-status.test.js`, line 30 becomes (Task 1's line plus the three new rails):

```js
const RAIL = { clash: '#d7af5f', away: '#d7af5f', gate: '#d7af5f', limits: SECOND, spend: SECOND, view: SECOND, tasks: SECOND, agents: SECOND, shells: SECOND, notes: SECOND, todo: SECOND, foot: '#585858' };
```

   In `tests/pane-status.test.js`, line 552 (the overview's count row; the plan steps now open it, the block keeps the name `summary`):

```js
    assert.deepEqual(text(overview, 'summary'), ['▌計畫步驟 1/5 · 代理 1 · 背景終端 1 · 筆記 2 · 待辦 4']);
```

   In `tests/pane-status.test.js`, replace the test at lines 808-818 (`every tab draws the task, then the clash, …`) with:

```js
test('every tab but the overview draws the task, then the clash, then the away, then its own list; the overview puts what needs the user above the task', async () => {
    const m = await load();
    const away = { ...entry, leavingAt: NOW - 5 * 60000, preanswered: { design: 1 } };
    const all = { entry: away, others: [other], plan: planOf(5, [1]), agents: [tabAgent(1)], shells: [tabShell(1)], todos: [{ id: 'a', title: 'a', state: 'ready' }], pkey: 'F:/ws', station: 'http://127.0.0.1:28888/', room: 99 };
    const lists = { agents: ['agents', 'shells'], tasks: ['tasks'], away: [], notes: ['notes'], todo: ['todo'] };
    for (const tab of m.TABS) {
        const order = blocksOf(status(m, { ...all, tab })).filter((b) => b !== 'summary' && b !== 'foot');
        assert.deepEqual(order, tab === 'overview' ? ['clash', 'away', 'task'] : ['task', 'clash', 'away', ...lists[tab]], tab);
    }
    assert.deepEqual(blocksOf(status(m, all)).slice(0, 4), ['task', 'clash', 'away', 'tasks']);
});
```

   In `tests/pane-status.test.js`, append at the end of the file:

```js
test('F12: an open gate is one GUARD row on every tab and the terminal, its seconds counted from gateAt', async () => {
    const m = await load();
    const gate = (over) => text(status(m, { gateAt: NOW - 82000, ...over }), 'gate');
    assert.deepEqual(gate({}), ['▌gate 在等 · 已等 82 秒']);
    for (const tab of m.TABS) assert.deepEqual(gate({ tab }), ['▌gate 在等 · 已等 82 秒'], tab);
    assert.deepEqual(gate({ lang: 'en' }), ['▌gate waiting · 82s so far']);
    assert.deepEqual(text(status(m, { gateAt: null }), 'gate'), []);
    assert.deepEqual(drawn(status(m, { gateAt: NOW - 1000 }), 'gate')[0].segs[0], { text: '▌', color: '#d7af5f' });
});

test('F12: limits draw ctx, 5h and 7d a row each on the overview and the terminal, a null reading left out, none on the other tabs', async () => {
    const m = await load();
    const limits = { ctx: 21, five: 34, seven: 41 };
    const rows = text(status(m, { limits }), 'limits');
    assert.equal(rows.length, 3, rows.join('|'));
    assert.ok(rows[0].startsWith('▌ctx ') && rows[0].endsWith(' 21%'), rows[0]);
    assert.ok(rows[1].startsWith(' 5h  ') && rows[1].endsWith(' 34%'), rows[1]);
    assert.ok(rows[2].startsWith(' 7d  ') && rows[2].endsWith(' 41%'), rows[2]);
    assert.equal(text(status(m, { limits, tab: 'overview' }), 'limits').length, 3);
    const hot = text(status(m, { limits: { ctx: null, five: 97, seven: null } }), 'limits');
    assert.equal(hot.length, 1);
    assert.ok(hot[0].endsWith(' ⚠'), hot[0]);
    for (const tab of ['agents', 'tasks', 'away', 'notes', 'todo']) assert.deepEqual(drawn(status(m, { limits, tab }), 'limits'), [], tab);
    assert.deepEqual(drawn(status(m, {}), 'limits'), []);
    for (const r of drawn(status(m, { limits, cols: 20 }), 'limits')) assert.ok(m.width(line(r)) <= 20, line(r));
});

test('F12: the main row ends in 遠端 ✓ in green while Remote Control is connected, 遠端 ✗ in grey when not, nothing when unknown', async () => {
    const m = await load();
    const main = { model: 'opus 5.5', effort: 'medium', spend: null };
    const last = (over) => drawn(status(m, { main, cols: 60, ...over }), 'task').pop();
    assert.equal(line(last({ remote: true })).slice(1), '主對話 · opus 5.5 · medium · 遠端 ✓');
    assert.deepEqual(last({ remote: true }).segs.slice(-1), [{ text: '✓', color: m.CONNECTED, bold: true }]);
    assert.equal(line(last({ remote: false })).slice(1), '主對話 · opus 5.5 · medium · 遠端 ✗');
    assert.equal(line(last({})).slice(1), '主對話 · opus 5.5 · medium');
    assert.equal(line(last({ main: undefined, remote: true })).slice(1), '遠端 ✓');
});

test('F12: the overview is gate, clash, away, task, limits, summary, spend, foot — the plan steps a count, the away one brief row, the spend one row', async () => {
    const m = await load();
    const away = { ...entry, leavingAt: NOW - 187 * 60000, preanswered: { survey: 1, design: 1 }, stopped: [{ kind: 'merge', command: 'git merge main' }] };
    const agent = { ...tabAgent(1), spend: { peak: 90000, usd: 1.62, written: 1000 } };
    const main = { model: 'opus 5.5', effort: 'medium', spend: { peak: 214000, usd: 2.5, written: 1000 } };
    const rows = status(m, { tab: 'overview', entry: away, others: [other], gateAt: NOW - 82000, plan: planOf(5, [1, 2]), agents: [agent], limits: { ctx: 21, five: 34, seven: 41 }, remote: true, main, room: 99 });
    assert.deepEqual(blocksOf(rows), ['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot']);
    assert.deepEqual(text(rows, 'away'), ['▌離開中 187 分：代答 2 站 · 停在 1 個']);
    assert.deepEqual(text(rows, 'summary'), ['▌計畫步驟 2/5 · 代理 1 · 筆記 2']);
    assert.deepEqual(text(rows, 'spend'), ['▌花費 $4.12 · 主對話 $2.50 · 代理 $1.62']);
    assert.deepEqual(drawn(rows, 'tasks'), []);
    assert.deepEqual(m.OVERVIEW, ['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot']);
    // Nothing priced: no spend row. Short of rows: the spend row goes first, whole.
    assert.deepEqual(drawn(status(m, { tab: 'overview' }), 'spend'), []);
    assert.deepEqual(drawn(status(m, { tab: 'overview', main, room: 5 }), 'spend'), []);
});
```

   Create `tests/overview-parity.test.js`:

```js
'use strict';
// proves it done, the Pane half (docs/90-agent/plans/2026-11-17-station-react-design.md): one entry fixture
// with every field, and the Pane overview's blocks equal lib/overview-fields.json. The mod cannot read lib/,
// so hooks/pane-status.ts writes the list as OVERVIEW and this test holds the two equal.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
const load = () => import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-status.ts')).href);
const FIELDS = JSON.parse(fs.readFileSync(path.join(ROOT, 'lib', 'overview-fields.json'), 'utf8'));
const NOW = Date.parse('2026-11-17T00:00:00.000Z');
const MIN = 60000;
const entry = {
    task: 'Pane 收掉 Band：資訊搬進總覽',
    route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
    stage: 'build',
    next: '第 10 步 Pane 概覽區塊重排',
    notes: ['Band 的 ⚑N 與撞檔區塊重複，只留撞檔'],
    claims: ['hooks/pane-svg.ts'],
    moves: [['build', NOW - 41 * MIN, 4]],
    leavingAt: NOW - 187 * MIN,
    preanswered: { survey: 1, design: 1, plan: 1 },
    stopped: [{ kind: 'merge', command: 'git merge main' }],
};
const other = { id: 'aaaaaaaa-0000-4000-8000-000000000001', entry: { task: 'TODO 全表盤點', stage: 'design', active: true, claims: ['hooks/pane-svg.ts'], updated: new Date(NOW - 12 * MIN).toISOString() } };
const full = {
    id: '3f2a9c1e-0000-4000-8000-000000000001',
    entry,
    others: [other],
    plan: { name: 'p1', done: [1, 2], tasks: [1, 2, 3].map((n) => ({ n, name: 'task ' + n, user: false })) },
    cols: 41,
    room: 200,
    now: NOW,
    gateAt: NOW - 82000,
    agents: [{ id: 'a1', title: 'task 3', type: 'fankeel:fankeel-implementer', model: 'opus 5.5', effort: 'high', at: NOW - 4 * MIN, end: null, tokens: null, spend: { peak: 90000, usd: 1.62, written: 1000 }, kids: [] }],
    shells: [],
    station: 'http://127.0.0.1:28888/',
    todos: [{ id: 't1', title: 'x', state: 'ready' }],
    pkey: 'F:/ws',
    lang: 'zh',
    version: '0.234.0',
    main: { model: 'opus 5.5', effort: 'medium', spend: { peak: 214000, usd: 2.5, written: 1000 } },
    tab: 'overview',
    limits: { ctx: 21, five: 34, seven: 41 },
    remote: true,
};
const line = (r) => r.segs.map((s) => s.text).join('');
const text = (rows, block) => rows.filter((r) => r.block === block && r.segs.length).map(line);

test('lib/overview-fields.json is the eight overview fields of mockup-F12, in its order', () => {
    assert.deepEqual(FIELDS, { fields: ['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot'] });
});

test('the Pane overview blocks equal lib/overview-fields.json, and OVERVIEW is the same list', async () => {
    const m = await load();
    const rows = m.statusRows(full);
    assert.deepEqual([...new Set(rows.map((r) => r.block))], FIELDS.fields);
    assert.deepEqual([...m.OVERVIEW], FIELDS.fields);
});

test('a field with nothing to show is left out, and the ones left keep the order', async () => {
    const m = await load();
    const bare = m.statusRows({ ...full, others: [], gateAt: null, limits: undefined, main: undefined, agents: [] });
    const seen = [...new Set(bare.map((r) => r.block))];
    assert.deepEqual(seen, FIELDS.fields.filter((f) => seen.includes(f)));
    assert.deepEqual(seen, ['away', 'task', 'summary', 'foot']);
});

test('the overview carries what the band carried: stage, gate seconds, away, ctx/5h/7d, model · effort, remote and the version', async () => {
    const m = await load();
    const rows = m.statusRows(full);
    assert.ok(text(rows, 'gate')[0].includes('82 秒'));
    assert.ok(text(rows, 'away')[0].includes('離開中 187 分'));
    const task = text(rows, 'task').join('\n');
    assert.ok(task.includes('build') && task.includes('opus 5.5 · medium') && task.includes('遠端 ✓'), task);
    assert.deepEqual(text(rows, 'limits').map((t) => t.slice(1, 4)), ['ctx', '5h ', '7d ']);
    assert.ok(text(rows, 'foot').some((t) => t.includes('fankeel v0.234.0')));
});
```

2. Run them and watch them fail:

```
node --test tests/pane-status.test.js tests/overview-parity.test.js
```

   Expected: `overview-parity` fails reading `lib/overview-fields.json` (ENOENT); the new F12 tests fail (no `gate`, `limits`, `spend` block; the `summary` row has no plan steps).

3. Write the implementation.

   Create `lib/overview-fields.json`:

```json
{"fields":["gate","clash","away","task","limits","summary","spend","foot"]}
```

   In `hooks/pane-lang.ts`, in `ZH`, after `'status.stuck'` (line 25), add:

```ts
  // F12: the overview's gate row and its one-row away brief
  'status.gateWait': 'gate 在等 · 已等 {n} 秒',
  'status.awayBrief': '離開中 {n} 分：{s}',
  'status.briefPassed': '代答 {n} 站',
  'status.briefStopped': '停在 {n} 個',
  'status.briefStuck': '卡住 {n}',
```

   In `hooks/pane-lang.ts`, in `ZH`, after `'spend.known'` (line 48) add `'spend.agents': '代理',`, and after `'summary.todo'` (line 77) add `'summary.tasks': '計畫步驟 {d}/{n}',`:

```ts
  'spend.agents': '代理',
```

   and in `hooks/pane-lang.ts`, `ZH`, after `'summary.todo'`:

```ts
  'summary.tasks': '計畫步驟 {d}/{n}',
```

   In `hooks/pane-lang.ts`, in `EN`, after `'status.stuck'` (line 128), after `'spend.known'` (line 149) and after `'summary.todo'` (line 176) respectively, add:

```ts
    'status.gateWait': 'gate waiting · {n}s so far',
    'status.awayBrief': 'away {n} min: {s}',
    'status.briefPassed': '{n} passed',
    'status.briefStopped': '{n} stopped',
    'status.briefStuck': '{n} stuck',
```

   and in `hooks/pane-lang.ts`, `EN`, after `'spend.known'`:

```ts
    'spend.agents': 'Agents',
```

   and in `hooks/pane-lang.ts`, `EN`, after `'summary.todo'`:

```ts
    'summary.tasks': 'tasks {d}/{n}',
```

   In `hooks/pane-status.ts`, the `pane-bar.ts` import (line 7) becomes:

```ts
import { str, list, width, cut, WIDE, DIM, minutes, bar, pct, fivePaint, weekPaint } from './pane-bar.ts'
import type { Paint } from './pane-bar.ts'
```

   In `hooks/pane-status.ts`, in `StatusInput`, after `opening?: boolean`, add:

```ts
  // F12: the context window, the five-hour and the seven-day window, each an integer percent used, 0 to 100
  // (ctx: the context window; five, seven: percentUsed), null where
  // the engine gave no reading (hooks/pane.ts fills it); absent draws no limits block.
  limits?: { ctx: number | null; five: number | null; seven: number | null }
  // F12: whether Remote Control is connected (Claude Code's session file, bridgeSessionId; hooks/pane.ts fills it).
  // absent or null is no reading and draws no 遠端 mark.
  remote?: boolean | null
```

   In `hooks/pane-status.ts`, under `export const TABS` (line 26), add:

```ts
// F12: the overview's blocks, top to bottom (mockup-F12.html). The mod cannot read lib/, so
// lib/overview-fields.json holds the same list and tests/overview-parity.test.js keeps the two equal.
export const OVERVIEW = ['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot'] as const
```

   In `hooks/pane-status.ts`, `RAILS` gains three entries beside `clash: GUARD,`:

```ts
  gate: GUARD,
  limits: WHERE,
  spend: WHERE,
```

   In `hooks/pane-status.ts`, replace `mainRow` (lines 231-244) with:

```ts
// F12: 遠端 ✓ in CONNECTED while Remote Control is connected, ✗ in grey when not; null or absent draws nothing.
function remoteSegs(remote: boolean | null | undefined, lang?: Lang, lead = ' · '): Seg[] {
  if (typeof remote !== 'boolean') return []
  return [dim(`${lead}${say(lang, 'band.remote')} `), remote ? { text: '✓', color: CONNECTED, bold: true } : dim('✗')]
}

// spend-7: the main session's row, last in the task block — `main · opus 5.5 · medium · ctx 214k · $2.50` — ending
// in the label an agent row ends with (spendLabel), so the main session and its agents read alike; then, F12, 遠端.
function mainRow(main: StatusInput['main'], inner: number, lang?: Lang, remote?: boolean | null): Row[] {
  if (!main || (!main.model && !main.spend)) {
    const alone = remoteSegs(remote, lang, '')
    return alone.length ? [row('task', ...alone)] : []
  }
  const far = remoteSegs(remote, lang)
  // The cells the remote mark keeps at the row's end; the main text fits in the rest.
  const room = Math.max(4, inner - far.reduce((n, s) => n + width(s.text), 0))
  const m = say(lang, 'status.main')
  const model = main.model || '?'
  const tail = main.spend ? spendLabel(main.spend) : ''
  const full = `${m} · ${model}${main.effort ? ` · ${main.effort}` : ''}${tail}`
  if (width(full) <= room) return [row('task', dim(full), ...far)]
  // Short of room the effort goes, then the model name is cut; `ctx` and `$` in the tail stay. Only a tail wider than the row is itself cut.
  const bare = `${m} · ${model}${tail}`
  const text = width(bare) <= room ? bare : width(`${m} · …${tail}`) <= room ? `${m} · ${cut(model, room - width(`${m} · ${tail}`))}${tail}` : cut(bare, room)
  return [row('task', { ...dim(text), title: full }, ...far)]
}
```

   In `hooks/pane-status.ts`, after `awayBlock` (line 522), add the four new blocks:

```ts
// F12: the gate that waits, one GUARD row with the seconds since it went out (gateAt); no gate open, no row.
function gateBlock(gateAt: number | null | undefined, inner: number, now: number, lang?: Lang): Row[] {
  if (typeof gateAt !== 'number' || !Number.isFinite(gateAt)) return []
  const n = Math.max(0, Math.floor((now - gateAt) / 1000))
  return [row('gate', title('gate', cut(say(lang, 'status.gateWait', { n }), inner)))]
}

// F12: the away block as the overview draws it, one row — how long, then how many gates passed, stops wait and
// stuck runs are unseen, a count left out at 0. The Away tab and the terminal keep awayBlock's three rows.
function awayBrief(entry: Entry, inner: number, now: number, lang?: Lang): Row[] {
  const since = awaySince(entry)
  if (since === undefined) return []
  const passed = Object.keys(record(entry.preanswered)).length
  const last = lastStopped(entry.stopped)
  const stopped = last && typeof last.kind === 'string' ? last.more + 1 : 0
  const stuck = unseenStuck(entry).length
  const parts = [
    passed ? say(lang, 'status.briefPassed', { n: passed }) : '',
    stopped ? say(lang, 'status.briefStopped', { n: stopped }) : '',
    stuck ? say(lang, 'status.briefStuck', { n: stuck }) : '',
  ].filter(Boolean)
  const whole = say(lang, 'status.awayBrief', { n: mins(now - since), s: parts.length ? parts.join(' · ') : '—' })
  const text = cut(whole, inner)
  return [row('away', { ...title('away', text), ...(text === whole ? {} : { title: whole }) })]
}

// F12: what the band's second row drew — ctx, 5h, 7d — a row each: the label, a bar of the percent used, the
// percent, and ⚠ where the paint has a mark. A reading that is null is not drawn; none at all, no block.
function limitsBlock(limits: StatusInput['limits'], inner: number): Row[] {
  if (!limits) return []
  const meters: [string, number | null, (v: number) => Paint][] = [
    ['ctx', limits.ctx, fivePaint],
    ['5h', limits.five, fivePaint],
    ['7d', limits.seven, (v) => weekPaint(v, null)],
  ]
  // 4: the label and its space; 5: a space and the percent (pct pads to four); 2: a space and the ⚠.
  const cells = Math.max(4, Math.min(10, inner - 4 - 5 - 2))
  const rows: Row[] = []
  for (const [label, v, paintOf] of meters) {
    if (typeof v !== 'number' || !Number.isFinite(v)) continue
    const paint = paintOf(v)
    const { fill, track } = bar(v, 100, cells)
    const ink = (text: string): Seg => ({ text, color: paint.color, ...(paint.bold ? { bold: true } : {}) })
    rows.push(row('limits', dim(label.padEnd(4)), ink(fill), { text: track, color: DIM }, ink(` ${pct(v)}`), ...(paint.mark ? [ink(` ${paint.mark}`)] : [])))
  }
  return rows
}

// F12: what this task spent, one row — the whole, the main session, then its agents summed over the tree — from
// the main session's own spend and each agent's; nothing priced, no row.
function spendBlock(main: StatusInput['main'], agents: AgentNode[], inner: number, lang?: Lang): Row[] {
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
  const own = main && main.spend && typeof main.spend.usd === 'number' ? main.spend.usd : null
  const priced = all(agents).map((a) => (a.spend ? a.spend.usd : null)).filter((u): u is number => typeof u === 'number' && Number.isFinite(u))
  const theirs = priced.length ? priced.reduce((sum, u) => sum + u, 0) : null
  if (own === null && theirs === null) return []
  const usd = (n: number): string => `$${n.toFixed(2)}`
  const parts = [`${say(lang, 'spend.head')} ${usd((own ?? 0) + (theirs ?? 0))}`]
  if (own !== null) parts.push(`${say(lang, 'spend.main')} ${usd(own)}`)
  if (theirs !== null) parts.push(`${say(lang, 'spend.agents')} ${usd(theirs)}`)
  const whole = parts.join(' · ')
  const text = cut(whole, inner)
  return [row('spend', { ...dim(text), ...(text === whole ? {} : { title: whole }) })]
}
```

   In `hooks/pane-status.ts`, replace `DROP` and `ALARMS` (lines 486-490) with:

```ts
// Given up in this order when the rows do not fit, after the agents' own agents: `spend` and `notes` go whole;
// `todo`, `shells`, `agents` and `tasks` keep their head rows. The task, the gate, the clash, the away, the limits,
// the summary and the foot never go.
const DROP = ['spend', 'todo', 'notes', 'shells', 'agents', 'tasks']
// The blocks that are alarms, not sections: every row of one keeps its rail.
const ALARMS = ['gate', 'clash', 'away']
```

   In `hooks/pane-status.ts`, in `statusRows`, replace lines 537-549 (from `const folded = …` through the shells push) with:

```ts
  const folded = input.folded ?? {}
  const tab = input.tab
  const blocks: Row[][] = [[...taskBlock(entry, inner, folded, lang), ...(folded.task ? [] : mainRow(input.main, inner, lang, input.remote))]]
  // F12: an open gate, then the clash, then away, above the tab's list: what needs the user goes first.
  const gate = gateBlock(input.gateAt, inner, now, lang)
  if (gate.length) blocks.push(gate)
  const clash = clashBlock(entry, others, inner, now, lang)
  if (clash.length) blocks.push(clash)
  // The overview has the away block as one brief row; the Away tab and the terminal have it whole.
  const away = tab === 'overview' ? awayBrief(entry, inner, now, lang) : awayBlock(entry, inner, now, lang)
  if (away.length) blocks.push(away)
  // F12: ctx, 5h and 7d, which the band drew; the overview and the terminal keep them, the other tabs do not.
  const limits = limitsBlock(input.limits, inner)
  if (limits.length) blocks.push(limits)
  const tasks = tasksBlock(entry, input.plan, input.agents ?? [], inner, now, !!folded.tasks, lang)
  if (tasks.length) blocks.push(tasks)
  const agents = agentsBlock(input.agents ?? [], inner, now, !!folded.agents, lang, input.tab === 'agents')
  if (agents.length) blocks.push(agents)
  const shells = shellsBlock(input.shells ?? [], inner, now, !!folded.shells, lang)
  if (shells.length) blocks.push(shells)
```

   In `hooks/pane-status.ts`, in `statusRows`, replace the tab section (lines 560-584, `const tab = input.tab` through the end of `if (tab) { … }`) with:

```ts
  if (tab) {
    const KEEP = ['task', 'gate', 'clash', 'away']
    // F12: the overview's list is the limits; its plan steps, agents, shells, notes and todo are one count row.
    const VIEW: Record<Tab, string[]> = { overview: ['limits'], agents: ['agents', 'shells'], tasks: ['tasks'], away: [], notes: ['notes'], todo: ['todo'] }
    const counts = [['agents', (input.agents ?? []).length], ['shells', (input.shells ?? []).length], ['notes', allNotes.length], ['todo', todo.length ? (input.todos ?? []).length : 0]] as const
    const kept = blocks.filter((block) => KEEP.includes(block[0].block) || VIEW[tab].includes(block[0].block))
    blocks.length = 0
    blocks.push(...kept)
    // A tab with nothing of its own says what fills it, so a press on it shows it changed. Away's own is the away block.
    const own = tab === 'away' ? ['away'] : VIEW[tab]
    if (tab !== 'overview' && !kept.some((block) => own.includes(block[0].block))) {
      blocks.push(wrap(say(lang, `view.${tab}` as Word), inner).map((t) => row('view', dim(t))))
    }
    if (tab === 'overview') {
      const plan = input.plan
      const steps = plan && plan.tasks.length ? [say(lang, 'summary.tasks', { d: plan.tasks.filter((t) => plan.done.includes(t.n)).length, n: plan.tasks.length })] : []
      const parts = [...steps, ...counts.filter(([, n]) => n > 0).map(([key, n]) => say(lang, `summary.${key}`, { n }))]
      // The counts share a row while they fit, and fall to the next row rather than being cut.
      const lines: string[] = []
      for (const part of parts) {
        const last = lines.length - 1
        if (last >= 0 && width(`${lines[last]} · ${part}`) <= inner) lines[last] += ` · ${part}`
        else lines.push(part)
      }
      if (lines.length) blocks.push(lines.map((l) => row('summary', dim(cut(l, inner)))))
      const spend = spendBlock(input.main, input.agents ?? [], inner, lang)
      if (spend.length) blocks.push(spend)
    }
  }
```

   In `hooks/pane-status.ts`, in `statusRows`, directly after the foot's `blocks.push([...probed, …])` (line 588), add:

```ts
  // F12: the overview in OVERVIEW's order — the gate, the clash and away above the task.
  if (tab === 'overview') {
    const at = (block: Row[]): number => (OVERVIEW as readonly string[]).indexOf(block[0].block)
    blocks.sort((a, b) => at(a) - at(b))
  }
```

   In `hooks/pane-status.ts`, in the drop loop (line 600), the spend row goes whole like the notes:

```ts
    if (name === 'notes' || name === 'spend') blocks.splice(at, 1)
```

4. Run them and watch them pass:

```
node --test tests/pane-status.test.js tests/overview-parity.test.js tests/pane-lang.test.js
```

   Then, without changing them: `node --test tests/pane-svg.test.js tests/pane-state.test.js tests/pane-main-spend.test.js tests/pane-spend.test.js`. All are expected green — `tests/pane-svg.test.js:880` still finds its `cards` part, since the block is still `summary` and `cardsOf(input)` does not read the row text; report any failure by test name.

5. Commit: `git add lib/overview-fields.json tests/overview-parity.test.js hooks/pane-status.ts hooks/pane-lang.ts tests/pane-status.test.js` and `git commit -m "feat(pane): overview draws gate, limits, summary, spend in lib/overview-fields.json order"`.

## Coverage

| promise | task |
|---|---|
| F12 \| guest \| Desktop 看狀態 \| 0 \| Pane \| Pane 概覽 (merged：Band 資訊)；Band (removed) \| 概覽區 \| 概覽含 stage、gate 秒數、away、ctx/5h/7d，Band 不再畫 — stage, gate seconds, away, ctx/5h/7d in the overview | Task 2 |
| F12 — Band 不再畫 | struck — P2 `band` (index row `P2 band`, Flows F12 Band removed) |
| When 在 Desktop 工作，guest wants to 在 Pane 一眼看到 stage、gate、away、額度與任務，so that 不用再看 Band。（Pane 概覽） | Task 2 |
| `hooks/pane-status.ts`、`pane-svg.ts`、`pane.ts` \| 總覽吸收 Band 的欄位（gate 秒數、撞檔、away、遠端、ctx/5h/7d） — the `pane-status.ts` half | Task 2 (gate, away, 遠端, ctx/5h/7d); Task 1 (撞檔 as a warning) |
| `hooks/pane-status.ts`、`pane-svg.ts`、`pane.ts` — the `pane-svg.ts` and `pane.ts` halves | struck — P2 owns both files |
| `hooks/pane-band.ts`、`tests/pane-band.test.js`、`band-0108.test.js` \| Band 不再畫；共用的 `WHERE`、`claimsOf`、`awaySince` 移進 pane-status — the move into pane-status | Task 1 |
| `hooks/pane-band.ts` … Band 不再畫 — the deletion | struck — P2 deletes `hooks/pane-band.ts` and repoints imports |
| `lib/overview-fields.json`（新） \| 總覽欄位的唯一清單，Pane 與 /m 都讀它 | Task 2 (Pane half: `OVERVIEW` held equal by `tests/overview-parity.test.js`); /m half struck — K1 |
| `tests/overview-parity.test.js`（新）：同一份 entry fixture，Pane `statusRows` 的總覽欄位與 /m 總覽欄位都等於 `overview-fields.json`；`bandRows` 不再匯出。 — the Pane half | Task 2 |
| `tests/overview-parity.test.js` … /m 總覽欄位 … ；`bandRows` 不再匯出 | struck — /m half is K1's, `bandRows` is P2's |
| mockup-F12 overview: gate holding seconds; clash with files and holders as a warning not an error; away-brief; task with model·effort and Remote on its last line; limits ctx/5h/7d; counts (block `summary`); spend; foot with version | Task 1 (clash), Task 2 (the rest); the gate's question text and seconds-left struck — `StatusInput` has no `until` or question (Risks) |
| 六分頁保留（2026-11-15-pane-tab-menu.md）；分頁仍叫「總覽」 | Task 2 — `TABS` and `tab.overview` unchanged, asserted by `tests/pane-status.test.js:748` |
