---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）K pane-picks Implementation Plan

**Goal:** before a plan exists, the Pane's tasks tab lists every TODO this task picked, one row a pick with ● for a closed one, and the overview's task block reads 本輪 TODO n 條（完成 k）.
**Architecture:** the mod cannot read `lib/`, so `hooks/pane.ts` gets the titles itself: `todosOf` already lists and parses every file of the project's `todo` bucket each tick (stamp-cached, `hooks/pane.ts:819-851`) and throws the `done` ones away; it now also returns every entry it parsed, and a pure `picksFrom(entry.todo, every)` in `hooks/pane-status.ts` turns the registry's `todo` ids into picks (title, done, missing) at no extra file read. No hook writes a second copy of the titles, so nothing can go stale between the hook and the mod. `statusRows` draws the picks as the `tasks` block when no plan has tasks, and one row in the overview's task block; `hooks/pane-svg.ts` names the new fold's head for the Client.
**Tech Stack:** TypeScript run by node's type stripping (Node >=22.13, `package.json` `engines`), the Claude Code mod engine (`hooks/mod.ts`), `node:test` and `node:assert/strict`; no dependencies.
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

## Global Constraints

- `package.json` has no `dependencies` and no `devDependencies`; add none.
- The mod cannot import `lib/` (`hooks/pane-status.ts:117`: "The mod cannot read lib/"). `hooks/pane-status.ts` makes no engine call, so its tests run it under plain node (`hooks/pane-status.ts:1-3`); keep every new helper in it pure.
- `hooks/*.ts` style, as the files are: two-space indent, no semicolons, single quotes, a comment above each function saying what it returns. Only erasable TypeScript (types, `as`, `import type`): node strips the types at load, so no `enum`, `namespace` or parameter properties.
- Tests are `node --test` files under `tests/`, `'use strict';` first, four-space indent, semicolons, importing a hook by `import(pathToFileURL(path.join(__dirname, '..', 'hooks', '<file>.ts')).href)` (`tests/pane-status.test.js:9`). The mod tests set `globalThis.h` before loading (`tests/pane.test.js:8`).
- The Pane is 41 columns in the status tests (`tests/pane-status.test.js:37`); every drawn row fits `cols` cells (`fit`, `hooks/pane-status.ts:570`).
- `OVERVIEW` (`hooks/pane-status.ts:119`) and `lib/overview-fields.json` stay equal (`tests/overview-parity.test.js`); this plan adds no overview block, the new overview row sits inside the `task` block, so neither changes.
- `TodoEntry` stays `{ id: string; title: string; state: string }` (`hooks/pane-status.ts:125`); a closed entry keeps its file with `state: done` (`lib/todo.js:586`, written at `:594`).
- Existing assertions that must stay true: the tasks tab with nothing of its own still draws at least one `view` row (`tests/pane-status.test.js:854`); the TODO head counts the bucket's open entries (`tests/pane.test.js:1544-1564`), so `todosOf`'s open list keeps its order and its filter.
- This group closes no TODO entry: §14 was added at design and has no `docs/90-agent/todo/` file.

## Risks

- `hooks/pane-lang.ts` is not in this group's `owns`, and `say()` throws on a key the table lacks (`hooks/pane-lang.ts:321-322`: `s.replace` on `undefined`) — Task 1 — the new words live in `hooks/pane-status.ts` as `pickSay`, and `headOf` (`hooks/pane-svg.ts:276`) must take the `picks` fold's label from `pickSay`, not `say`; the Client test asserts the head draws. Written up in the notes file beside this plan.
- The design's acceptance names `tests/pane-status*.test.*`, the index gives this group `tests/pane-picks.test.js` — Task 1 — every assertion §14 asks for goes in the new file; `tests/pane-status.test.js` is not touched.
- `paneParts` may need input fields the minimal Client test does not pass — Task 1 — the mockup generator (`.fankeel/build/task-20261124T130719/scratch/paneF4/gen.mjs:90`) ran `paneParts` on a fuller input; if the Client test throws, copy the missing fields from that `input()` rather than changing `paneParts`.
- `seen` only redraws when its JSON key moves (`hooks/pane.ts:1176`) — Task 1 — `next.picks` goes into that array, and the mod test closes an entry between two ticks and asserts the redraw.

## Task 1: the picks drawn on the tasks tab and the overview

**Flows:** F4

**Files:**
- Modify: `hooks/pane-status.ts:120-850` — `TodoPick`, `picksFrom`, `pickSay`, `picksBlock`, `picksLine`, the `picks` fold, `StatusInput.picks`, `statusRows` drawing them, the empty tasks tab's words
- Modify: `hooks/pane-svg.ts:1-280` — `headOf` labels the `picks` fold with `pickSay`
- Read: `hooks/pane-lang.ts` — `say`, `Lang`, `Word`; not changed
- Read: `hooks/pane-bar.ts` — `list`, `width`, `cut`, `DIM`
- Read: `lib/overview-fields.json` — stays `["gate","clash","away","task","limits","summary","spend","foot"]`
- Read: `.fankeel/build/2026-11-24-mobile-gate-sheet/mockup-F4.html` — the rows and states drawn
- Test: `tests/pane-picks.test.js`

**Interfaces:**
- Consumes: none
- Produces: `TodoPick = { id: string; title: string; done: boolean; missing: boolean }`; `picksFrom(todo: unknown, every: TodoEntry[] | null): TodoPick[] | null`; `pickSay(lang: Lang | null | undefined, key: PickWord, vars?: Record<string, string | number>): string`; `StatusInput.picks?: TodoPick[] | null`; `Fold` gains `'picks'` — all exported from `hooks/pane-status.ts`

**Dispatch:** implementer, opus — the row model and the Client's fold head interlock (`headOf` throws on a fold `say()` has no word for), and the Client test may need its input widened against `paneParts`, which the plan cannot pin from here.

1. Write the failing test. In `tests/pane-picks.test.js`, write:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §14 (F4, mockup-F4.html): before a plan, the Pane's
   // tasks tab lists the TODO this task picked, one row a pick, and the overview's task block counts them.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const path = require('node:path');
   const { pathToFileURL } = require('node:url');

   // The engine gives a hooks module the global `h`; under node it is this.
   globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

   const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
   const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
   const NOW = Date.parse('2026-11-24T14:10:00.000Z');
   const IDS = Array.from({ length: 15 }, (_, i) => 'pick-' + (i + 1));
   const entry = { task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'design', 'plan', 'build'], stage: 'plan', active: true, todo: IDS };
   const picks = IDS.map((id, i) => ({ id, title: '對象' + (i + 1) + '｜狀態', done: i === 0, missing: false }));
   const line = (row) => row.segs.map((seg) => seg.text).join('');
   const status = (m, over) => m.statusRows(Object.assign({ id: ID, entry, others: [], plan: null, cols: 41, room: 60, now: NOW, picks, pkey: 'fankeel' }, over));
   const block = (rows, name) => rows.filter((r) => r.block === name && r.segs.length);

   test('picksFrom keeps the registry order, marks a closed entry done and a file that is gone missing', async () => {
       const m = await hook('pane-status.ts');
       const every = [{ id: 'b', title: '乙｜關了', state: 'done' }, { id: 'a', title: 'a', state: 'ready' }];
       assert.deepEqual(m.picksFrom(['a', 'b', 'c'], every), [
           { id: 'a', title: 'a', done: false, missing: false },
           { id: 'b', title: '乙｜關了', done: true, missing: false },
           { id: 'c', title: 'c', done: false, missing: true },
       ]);
       assert.equal(m.picksFrom(['a'], null), null);
       assert.deepEqual(m.picksFrom(undefined, every), []);
       assert.deepEqual(m.picksFrom([], null), []);
   });

   test('with picks and no plan the tasks tab draws all 15 under 本輪 TODO k/n, ● for done, the id at the end', async () => {
       const m = await hook('pane-status.ts');
       const all = status(m, { tab: 'tasks' });
       const rows = block(all, 'tasks');
       assert.equal(line(rows[0]), '▌▾ 本輪 TODO 1/15');
       assert.equal(rows[0].segs[1].fold, 'picks');
       assert.equal(rows.length, 16);
       assert.equal(line(rows[1]), '  ● 對象1｜狀態 (pick-1)');
       assert.equal(line(rows[15]), '  ○ 對象15｜狀態 (pick-15)');
       assert.equal(rows[1].segs[2].color, m.DONE);
       assert.equal(rows[2].segs[2].color, m.TODO);
       assert.equal(block(all, 'view').length, 0);
   });

   test('the overview task block has 本輪 TODO n 條（完成 k） under the task name, opening the tasks tab', async () => {
       const m = await hook('pane-status.ts');
       const rows = status(m, { tab: 'overview' });
       const task = block(rows, 'task');
       const at = task.findIndex((r) => line(r) === ' 本輪 TODO 15 條（完成 1）');
       assert.ok(at > 0, task.map(line).join(' | '));
       assert.equal(line(task[at - 1]).trim(), 'TODO 全表盤點');
       assert.equal(task[at].jump, 'tasks');
       assert.equal(block(rows, 'tasks').length, 0);
   });

   test('with a plan the tasks tab draws the plan, not the picks; the overview line stays', async () => {
       const m = await hook('pane-status.ts');
       const plan = { name: 'p.md', done: [], tasks: [{ n: 1, name: '一', user: false }, { n: 2, name: '二', user: false }] };
       const rows = block(status(m, { tab: 'tasks', plan }), 'tasks');
       assert.match(line(rows[0]), / 0\/2$/);
       assert.ok(!rows.some((r) => line(r).includes('本輪 TODO')), rows.map(line).join(' | '));
       assert.ok(status(m, { tab: 'overview', plan }).some((r) => line(r) === ' 本輪 TODO 15 條（完成 1）'));
   });

   test('a pick whose file is gone reads ? 讀不到 (id), says why, and the block ends in a press to the station TODO panel', async () => {
       const m = await hook('pane-status.ts');
       const gone = picks.slice(0, 3).map((p, i) => (i ? { ...p, title: p.id, missing: true } : p));
       const three = { ...entry, todo: IDS.slice(0, 3) };
       const rows = block(status(m, { tab: 'tasks', picks: gone, entry: three }), 'tasks');
       assert.deepEqual(rows.map(line), [
           '▌▾ 本輪 TODO 1/3',
           '  ● 對象1｜狀態 (pick-1)',
           '  ? 讀不到 (pick-2)',
           '    檔案不在 todo/，可能已改名或刪除',
           '  ? 讀不到 (pick-3)',
           '    檔案不在 todo/，可能已改名或刪除',
           '  在監控站找這兩條',
       ]);
       assert.equal(rows[2].segs[2].color, m.GUARD);
       assert.deepEqual(rows[6].segs[rows[6].segs.length - 1], { text: '在監控站找這兩條', press: 'todo', to: '#/p/fankeel/todo' });
       const ov = block(status(m, { tab: 'overview', picks: gone, entry: three }), 'task').map(line);
       assert.ok(ov.includes(' 本輪 TODO 3 條（完成 1，2 條讀不到）'), ov.join(' | '));
       assert.ok(ov.includes(' 讀不到：pick-2、pick-3'), ov.join(' | '));
   });

   test('picks not read yet draw a grey bar a pick; folded, the head alone; none and no plan say what fills the tab', async () => {
       const m = await hook('pane-status.ts');
       const rows = block(status(m, { tab: 'tasks', picks: null }), 'tasks');
       assert.equal(line(rows[0]), '▌▾ 本輪 TODO …');
       assert.equal(rows.length, 16);
       assert.match(line(rows[1]), /^  ○ ▒+ \(pick-1\)$/);
       const ov = block(status(m, { tab: 'overview', picks: null }), 'task').map(line);
       assert.ok(ov.includes(' 本輪 TODO ▒▒ 條（完成 ▒）'), ov.join(' | '));
       assert.deepEqual(block(status(m, { tab: 'tasks', folded: { picks: true } }), 'tasks').map(line), ['▌▸ 本輪 TODO 1/15']);
       const none = block(status(m, { tab: 'tasks', picks: [], entry: { ...entry, todo: [] } }), 'view').map(line).join('');
       assert.match(none, /還沒有本輪 TODO，也還沒有計畫/);
       assert.ok(!status(m, { tab: 'overview', picks: [], entry: { ...entry, todo: [] } }).some((r) => line(r).includes('本輪 TODO')));
   });

   test('a long title wraps whole, every row fits 41 cells and the id is never split', async () => {
       const m = await hook('pane-status.ts');
       const long = [{ id: 'station-ui-23', title: '手機 /m｜gate 面板太高，選項卡片要捲很久才看得到送出鈕，答完一題也不會自動捲到下一題', done: false, missing: false }];
       const rows = block(status(m, { tab: 'tasks', picks: long, entry: { ...entry, todo: ['station-ui-23'] } }), 'tasks');
       assert.ok(rows.length >= 3, rows.map(line).join(' | '));
       for (const r of rows) assert.ok(m.width(line(r)) <= 41, line(r));
       assert.equal(rows.filter((r) => line(r).includes('(station-ui-23)')).length, 1);
       assert.match(line(rows[rows.length - 1]), /\(station-ui-23\)$/);
       assert.equal(rows.slice(1).map((r) => line(r).slice(4)).join('').replace(/ ?\(station-ui-23\)$/, '').replace(/ /g, ''), long[0].title.replace(/ /g, ''));
   });

   test('on a Client the picks head is its own fold drawing, fold-picks, and the picks are rows under it', async () => {
       const m = await hook('pane-status.ts');
       const svg = await hook('pane-svg.ts');
       const input = { id: ID, entry, others: [], plan: null, cols: 41, room: 30, now: NOW, picks, pkey: 'fankeel', todos: [], station: 'http://127.0.0.1:7878', folded: {}, tab: 'tasks', desktop: true, remote: true };
       const parts = svg.paneParts(input, m.statusRows(input), { client: true });
       const head = parts.find((p) => p.id === 'fold-picks');
       assert.ok(head, parts.map((p) => p.id || ('rows' in p ? 'rows' : p.alt.split('\n')[0])).join(' | '));
       assert.equal(head.alt, '▾ 本輪 TODO 1/15');
       assert.deepEqual(head.hits[0].act, { press: 'fold', fold: 'picks' });
       const listed = parts.filter((p) => 'rows' in p).flatMap((p) => p.rows).map(line);
       assert.ok(listed.includes('  ○ 對象15｜狀態 (pick-15)'), listed.join(' | '));
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/pane-picks.test.js
   ```

   Expected: every test fails — `m.picksFrom is not a function` first.

3. Write the types and words. In `hooks/pane-status.ts`, change the `Fold` line (:123) to add `'picks'`:

   ```ts
   // picks: F4's list of this task's picked TODO, before a plan (picksBlock).
   export type Fold = 'task' | 'route' | 'tasks' | 'todo' | 'agents' | 'shells' | 'agRun' | 'agDone' | 'agWf' | 'picks'
   ```

   In `hooks/pane-status.ts`, directly under the `TodoEntry` type (:125), add:

   ```ts
   // F4 (mockup-F4.html): one TODO this task picked — an id of its registry entry's `todo` — with its title, whether
   // `todo.js done` closed it (`state: done`), and whether its file is gone from the bucket (renamed or deleted).
   export type TodoPick = { id: string; title: string; done: boolean; missing: boolean }

   // The entry's `todo` ids as picks, in the registry's order, from every entry of the bucket (hooks/pane.ts todosOf's
   // `every`): [] where it picked none, null where the bucket has not been read.
   export function picksFrom(todo: unknown, every: TodoEntry[] | null): TodoPick[] | null {
     const ids = list(todo)
     if (!ids.length) return []
     if (!every) return null
     const byId = new Map(every.map((t) => [t.id, t]))
     return ids.map((id) => {
       const t = byId.get(id)
       return t ? { id, title: t.title || id, done: t.state === 'done', missing: false } : { id, title: id, done: false, missing: true }
     })
   }

   // F4's words. hooks/pane-lang.ts is not this change's file, so they sit here in Chinese and English; `both`, like an
   // unset ui.lang, draws the Chinese. say() throws on a key its table lacks, so hooks/pane-svg.ts headOf asks here for `picks`.
   const PICK_ZH = {
     head: '本輪 TODO',
     n: '{n} 條',
     k: '（完成 {k}{bad}）',
     bad: '，{m} 條讀不到',
     gone: '讀不到',
     why: '檔案不在 todo/，可能已改名或刪除',
     lost: '讀不到：{ids}',
     sep: '、',
     find1: '在監控站找這條',
     find2: '在監控站找這兩條',
     findN: '在監控站找這 {n} 條',
     empty: '還沒有本輪 TODO，也還沒有計畫。survey 選定 TODO 後列在這裡；plan 寫好後換成每一步和誰在做。',
   }
   export type PickWord = keyof typeof PICK_ZH
   const PICK_EN: Record<PickWord, string> = {
     head: "this round's TODO",
     n: '{n}',
     k: ' ({k} done{bad})',
     bad: ', {m} unreadable',
     gone: 'unreadable',
     why: 'the file is not in todo/: renamed or deleted',
     lost: 'unreadable: {ids}',
     sep: ', ',
     find1: 'find it in the station',
     find2: 'find both in the station',
     findN: 'find these {n} in the station',
     empty: 'No TODO picked this round and no plan yet. The survey lists its picks here; once the plan is written, each step and who works on it takes their place.',
   }
   export function pickSay(lang: Lang | null | undefined, key: PickWord, vars: Record<string, string | number> = {}): string {
     return (lang === 'en' ? PICK_EN : PICK_ZH)[key].replace(/\{(\w+)\}/g, (m: string, k: string) => (Object.hasOwn(vars, k) ? String(vars[k]) : m))
   }
   ```

   In `hooks/pane-status.ts`, in `StatusInput` directly under `pkey?: string` (:167), add:

   ```ts
     // F4: this task's picked TODO (hooks/pane.ts picksFrom); null while the bucket has not been read. Absent draws no
     // picks whatever the entry's `todo` holds, so a caller that does not read the bucket draws what it drew before.
     picks?: TodoPick[] | null
   ```

4. Write the two drawings. In `hooks/pane-status.ts`, directly above `function tasksBlock` (:442), add:

   ```ts
   // F4: before a plan, the tasks block is this task's picks — the fold head `▾ 本輪 TODO k/n`, then every pick, none
   // folded away: ● closed, ○ open, its title wrapped whole and its id at the end, never split; a pick whose file is gone
   // is `? 讀不到 (id)` and a row saying why, and the block ends in a press to the station's TODO panel. Not read yet
   // (null): the head with … and a grey bar where each title will be.
   function picksBlock(picks: TodoPick[] | null, ids: string[], pkey: string, inner: number, folded: boolean, lang?: Lang): Row[] {
     const pad: Seg = { text: ' ' }
     // 3: the cells of the pad, the mark and the pad before a title; a later row of it opens with as many.
     const indent: Seg = { text: '   ' }
     if (picks === null) {
       const top = row('tasks', head('picks', folded, `${pickSay(lang, 'head')} …`))
       if (folded) return [top]
       return [top, ...ids.map((id) => row('tasks', pad, { text: '○', color: TODO }, pad, { text: '▒'.repeat(Math.max(2, Math.min(16, inner - 6 - width(id)))), color: DIM }, dim(` (${id})`)))]
     }
     const k = picks.filter((p) => p.done).length
     const top = row('tasks', head('picks', folded, `${pickSay(lang, 'head')} ${k}/${picks.length}`))
     if (folded) return [top]
     const rows = [top]
     for (const p of picks) {
       const idt = ` (${p.id})`
       if (p.missing) {
         rows.push(row('tasks', pad, { text: '?', color: GUARD }, pad, { text: pickSay(lang, 'gone'), color: GUARD }, dim(idt)))
         rows.push(row('tasks', indent, dim(cut(pickSay(lang, 'why'), inner - 3))))
         continue
       }
       const mark: Seg = p.done ? { text: '●', color: DONE } : { text: '○', color: TODO }
       const ink = p.done ? WHERE : undefined
       wrap(p.title, inner - 3).forEach((t, i) => {
         const lead: Seg[] = i ? [indent] : [pad, mark, pad]
         rows.push(row('tasks', ...lead, { text: t, color: ink }))
       })
       const last = rows[rows.length - 1]
       if (width(last.segs.slice(1).map((s) => s.text).join('')) + width(idt) <= inner) last.segs.push(dim(idt))
       else rows.push(row('tasks', indent, dim(`(${p.id})`)))
     }
     const lost = picks.filter((p) => p.missing).length
     const find = lost === 1 ? pickSay(lang, 'find1') : lost === 2 ? pickSay(lang, 'find2') : pickSay(lang, 'findN', { n: lost })
     if (lost && pkey) rows.push(row('tasks', pad, { text: find, press: 'todo', to: `#/p/${encodeURIComponent(pkey)}/todo` }))
     return rows
   }

   // F4: the overview's row in the task block, under the task's name — `本輪 TODO 15 條（完成 1）`, `，2 條讀不到` inside the
   // brackets and a row naming them where files are gone, grey bars while not read. No ids, no row.
   function picksLine(picks: TodoPick[] | null, ids: string[], inner: number, lang?: Lang): Row[] {
     if (!ids.length) return []
     const lead = dim(`${pickSay(lang, 'head')} `)
     if (picks === null) return [row('task', lead, { text: pickSay(lang, 'n', { n: '▒▒' }), color: DIM }, { text: pickSay(lang, 'k', { k: '▒', bad: '' }), color: DIM })]
     const k = picks.filter((p) => p.done).length
     const lost = picks.filter((p) => p.missing).map((p) => p.id)
     const bad = lost.length ? pickSay(lang, 'bad', { m: lost.length }) : ''
     const rows = [row('task', lead, { text: pickSay(lang, 'n', { n: picks.length }) }, dim(pickSay(lang, 'k', { k, bad })))]
     if (lost.length) rows.push(row('task', { text: cut(pickSay(lang, 'lost', { ids: lost.join(pickSay(lang, 'sep')) }), inner), color: GUARD }))
     return rows
   }
   ```

   In `hooks/pane-status.ts`, `taskBlock` (:310) takes the overview's rows and puts them under the title. Replace its signature and its first `if` block (:310-321) with:

   ```ts
   function taskBlock(entry: Entry, inner: number, open: Partial<Record<Fold, boolean>>, lang?: Lang, under: Row[] = []): Row[] {
     const folded = !!open.route
     const rows = [row('task', head('task', !!open.task, say(lang, 'fold.task')))]
     if (!open.task) {
       wrap(str(entry.task) || '—', inner).forEach((text) => rows.push(row('task', { text, bold: true })))
       // F4: the overview's picks row (picksLine) sits right under the task's name.
       rows.push(...under)
       const next = str(entry.next)
       // The label's cells (`next:` / 下一步：), which opens the first row.
       const label = say(lang, 'status.next')
       wrap(next ? `${label} ${next}` : '', inner).forEach((text, i) => {
         rows.push(i ? row('task', { text }) : row('task', dim(text.slice(0, label.length)), { text: text.slice(label.length) }))
       })
     }
   ```

5. Wire them into `statusRows`. In `hooks/pane-status.ts`, replace the `blocks` line (:801) with:

   ```ts
     // F4: the task's picked TODO, drawn only where the caller read the bucket (StatusInput.picks).
     const ids = input.picks === undefined ? [] : list(entry.todo)
     const picksRow = tab === 'overview' ? picksLine(input.picks ?? null, ids, inner, lang) : []
     const blocks: Row[][] = [[...taskBlock(entry, inner, folded, lang, picksRow), ...(folded.task || input.desktop ? [] : mainRow(main, inner, lang))]]
   ```

   In `hooks/pane-status.ts`, directly under `if (tasks.length) blocks.push(tasks)` (:815), add:

   ```ts
     // F4: before a plan has tasks, the tasks block is the picks; the overview has them as its task block's row instead.
     if (!tasks.length && ids.length && tab !== 'overview') blocks.push(picksBlock(input.picks ?? null, ids, input.pkey ?? '', inner, !!folded.picks, lang))
   ```

   In `hooks/pane-status.ts`, replace the view row inside `if (tab !== 'overview' && !blocks.some(...))` (:846) with:

   ```ts
       // F4: the tasks tab with no picks and no plan says both fill it (mockup-F4.html, 0 條).
       const words = tab === 'tasks' ? pickSay(lang, 'empty') : say(lang, `view.${tab}` as Word)
       blocks.push(wrap(words, inner).map((t) => row('view', dim(t))))
   ```

6. Name the head on a Client. In `hooks/pane-svg.ts`, add `pickSay` to its first value import, the one from pane-status (:9):

   ```ts
   import { TODO, GUARD, CONNECTED, FLAG, WHERE, INK, RAMP, stageColor, claimsOf, ago, DONE, OUT, TABS, RAILS, todoCount, TODO_STATES, pickSay } from './pane-status.ts'
   ```

   In `hooks/pane-svg.ts`, in `headOf`, replace the `name` line (:276) with:

   ```ts
       // F4's fold has its word in hooks/pane-status.ts (pickSay): say() has no `fold.picks` and throws on a missing key.
       const name = s0.fold === 'picks' ? pickSay(lang, 'head') : say(lang, `fold.${s0.fold}` as Word)
   ```

7. Run it and watch it pass, then the neighbours that read the same files:

   ```
   node --test tests/pane-picks.test.js
   node --test tests/pane-status.test.js tests/pane-svg.test.js tests/overview-parity.test.js tests/pane-todo-donut.test.js
   ```

   Expected: all pass.

8. Commit:

   ```
   git add hooks/pane-status.ts hooks/pane-svg.ts tests/pane-picks.test.js
   git commit -m "feat(pane): draw this round's picked TODO before a plan (F4)"
   ```

## Task 2: the mod reads the picks from the TODO bucket

**Flows:** F4

**Files:**
- Modify: `hooks/pane.ts:1-1330` — `todosOf` returns every entry, `Seen.picks`, the gather builds it, the redraw key, both `StatusInput`s pass it
- Read: `hooks/pane-status.ts` — `picksFrom`, `TodoPick`, `StatusInput.picks` from Task 1
- Read: `hooks/mod.ts` — `register`, which the test wires
- Read: `tests/pane.test.js` — `fake`, `wired`, `todoFiles` at :18-65, :74-90, :1424-1434, copied into the new test
- Test: `tests/pane-picks.test.js`

**Interfaces:**
- Consumes: `picksFrom(todo: unknown, every: TodoEntry[] | null): TodoPick[] | null`; `TodoPick = { id: string; title: string; done: boolean; missing: boolean }`; `StatusInput.picks?: TodoPick[] | null` — Task 1, `hooks/pane-status.ts`
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries every line; transcription plus one test.

How the mod gets the titles: `hooks/pane.ts` reads them itself. `todosOf` (:819-851) already lists the project's `todo` bucket every tick, parses each file's `title` and `state` once per stamp into `cache`, and then drops the `done` ones; it now hands back everything it parsed as `every`, and `picksFrom` maps the registry entry's `todo` ids over it. No new file read, no hook-written copy to go stale, and a `todo.js done` moves the file's stamp, so the next tick reads it again and the pick turns ●.

1. Write the failing test. In `tests/pane-picks.test.js`, append at the end of the file:

   ```js
   // The mod under node, as tests/pane.test.js drives it (its fake, wired and todoFiles, cut to what this needs).
   const SID = 'abcdef12-0000-4000-8000-000000000001';
   const ROOT = 'F:/proj';
   const STATION = 'http://127.0.0.1:28888/';
   function fake(files) {
       const log = { opened: [], closed: [], toasts: [], invalidated: 0, commands: [], ticks: [], ids: 0, lists: [], reads: [], logs: [], tokens: 312400, now: Date.parse('2026-10-12T00:00:00.000Z') };
       const store = Object.assign({}, files);
       const mtimes = {};
       const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: p in mtimes ? mtimes[p] : 1, isLink: false });
       const $ = {
           plugin: { root: 'F:/plugin', name: 'fankeel' },
           session: {
               id: async () => { log.ids += 1; return SID; },
               root: async () => ROOT + '/sub',
               usage: async () => ({ startedAt: 0, context: { tokens: log.tokens, window: 1000000, percent: 31 }, rateLimits: [] }),
               surfaces: async () => ['terminal'],
               surface: async () => 'terminal',
               model: async () => log.model,
           },
           env: { get: async (name) => ({ OS: 'Windows_NT' })[name] },
           fs: {
               exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
               read: async (p) => { log.reads.push(p); return store[p]; },
               write: async (p, text) => { store[p] = text; },
               stat: async (p) => {
                   if (!(p in store)) throw new Error('ENOENT ' + p);
                   return stat(p);
               },
               list: async (dir) => {
                   log.lists.push(dir);
                   const below = Object.keys(store).filter((p) => p.startsWith(dir + '/')).map((p) => p.slice(dir.length + 1));
                   const dirs = [...new Set(below.filter((n) => n.includes('/')).map((n) => n.split('/')[0]))]
                       .map((name) => ({ name, kind: 'dir', size: 0, mtimeMs: 1, isLink: false }));
                   return [...below.filter((n) => !n.includes('/')).map((n) => Object.assign({ name: n }, stat(dir + '/' + n))), ...dirs];
               },
           },
           clock: { now: async () => log.now, every: (ms, fn) => { log.ticks.push({ ms, fn }); return { cancel() {} }; } },
           command: { register: async (c) => { log.commands.push(c); return { command: c.name }; } },
           ui: {
               open: async (p) => { log.opened.push(p); return { isPlaced: true }; },
               close: async (p) => { log.closed.push(p); },
               panes: async () => (log.opened.length > log.closed.length ? [{ id: 'fankeel', isPlaced: true }] : []),
               toast: (t) => { log.toasts.push(t); },
               invalidate: () => { log.invalidated += 1; },
               log: (msg) => { log.logs.push(msg); },
               resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button' }),
           },
       };
       return { $, log, store, mtimes };
   }
   async function wired() {
       const { register } = await hook('mod.ts');
       const hooks = {};
       register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
       return hooks;
   }
   const texts = (node) => (node.tag === 'Text' ? [String(node.children.join(''))] : node.tag === 'Button' ? [String(node.props.label)] : node.children.flatMap(texts));
   const buttons = (node) => (node.tag === 'Button' ? [node] : (node.children || []).filter((c) => c && c.tag).flatMap(buttons));
   const todoFile = (state, title) => '---\nlabel: x\ntitle: ' + title + '\nstate: ' + state + '\n---\n\nbody\n';

   test('the mod reads the picked entries from the TODO bucket: closed ●, gone ?, and it redraws when one is closed', async () => {
       const hooks = await wired();
       const cfg = 'C:/cfg';
       const mine = { task: 'demo task', stage: 'design', class: 'bounded', active: true, guard: 'deny', route: ['survey', 'design', 'build'], started: '2026-10-10T20:33:51.000Z', claims: ['a.js'], configDir: cfg, todo: ['a-1', 'b-2', 'c-3'] };
       const { $, log, store, mtimes } = fake({
           [ROOT + '/.fankeel/sessions/' + SID + '.json']: JSON.stringify(mine),
           [cfg + '/fankeel/serve.json']: JSON.stringify({ pid: 1, port: 28888, url: STATION, started: 1 }),
           [ROOT + '/.fankeel/docs.json']: JSON.stringify({ buckets: [{ path: 'docs/todo', role: 'todo' }] }),
           [ROOT + '/docs/todo/a-1.md']: todoFile('ready', '甲｜開著'),
           [ROOT + '/docs/todo/b-2.md']: todoFile('done', '乙｜關了'),
           [ROOT + '/docs/todo/z-9.md']: todoFile('ready', '丙｜沒選'),
       });
       await hooks['session.start']($, {}, async () => ({}));
       await log.ticks[0].fn();
       const render = () => hooks['ui.render']($, { viewport: { columns: 44, rows: 120 } });
       const lines = async () => (await render()).children.map((r) => texts(r).join('').trim());
       let got = await lines();
       assert.ok(got.includes('▌▾ 本輪 TODO 1/3'), got.join('\n'));
       assert.ok(got.includes('○ 甲｜開著 (a-1)'), got.join('\n'));
       assert.ok(got.includes('● 乙｜關了 (b-2)'), got.join('\n'));
       assert.ok(got.includes('? 讀不到 (c-3)'), got.join('\n'));
       assert.ok(!got.some((l) => l.includes('丙')), got.join('\n'));
       assert.ok(buttons(await render()).some((b) => b.props.label === '在監控站找這條'));
       const a = ROOT + '/docs/todo/a-1.md';
       store[a] = todoFile('done', '甲｜開著');
       mtimes[a] = 2;
       await log.ticks[0].fn();
       got = await lines();
       assert.ok(got.includes('▌▾ 本輪 TODO 2/3'), got.join('\n'));
       assert.ok(got.includes('● 甲｜開著 (a-1)'), got.join('\n'));
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/pane-picks.test.js
   ```

   Expected: the Task 1 tests pass and the mod test fails — the terminal Pane has no `▌▾ 本輪 TODO 1/3` row.

3. Read the picks in the mod. In `hooks/pane.ts`, add `picksFrom` to the value import (:3) and `TodoPick` to the type import (:4):

   ```ts
   import { statusRows, ledgerDoneIds, planTasks, awaySince, picksFrom } from './pane-status.ts'
   import type { Entry, Other, PlanInfo, PlanTask, Seg as StatusSeg, Row as StatusRow, StatusInput, Fold, TodoEntry, TodoPick, Tab } from './pane-status.ts'
   ```

   In `hooks/pane.ts`, in `Seen`, replace the two lines at :54-56 (the comment, `pkey`, `todos`) with:

   ```ts
     // The station's key for this task's project (lib/station.js pkeyOf), and its open TODO entries while a station is up (todosOf).
     pkey: string
     todos: TodoEntry[]
     // F4: the entry's `todo` ids as picks with their titles (picksFrom over todosOf's `every`); null where the bucket could not be read.
     picks: TodoPick[] | null
   ```

   In `hooks/pane.ts`, in `blank` (:77), replace `todos: [],` with `todos: [], picks: [],`:

   ```ts
   const blank = (id: string): Seen => ({ id, entry: null, init: false, others: [], pending: null, context: null, limits: [], plan: null, groups: null, remote: null, probe: null, agents: [], shells: [], station: null, pkey: '', todos: [], picks: [], model: null, effort: null, spend: null, lang: 'zh', root: '' })
   ```

   In `hooks/pane.ts`, replace `todosOf` whole (:816-851, its comment included) with:

   ```ts
   // The project's TODO entries: the `todo` bucket `<dir>/.fankeel/docs.json` declares (lib/todo.js bucketPath), each
   // `.md` file in it one entry, its id the file name. `open` is every state but `done`, as lib/station.js todoOf counts
   // them, Ready first, then by id; `every` is all of them, `done` included, in listing order, which picksFrom
   // (hooks/pane-status.ts) reads for this task's picks — the mod cannot read lib/, and this listing is already here.
   // A file is read again only when its listing stamp moved. No bucket is no entries; a read that throws is `every` null.
   async function todosOf($: EngineInterface, dir: string, cache: Cache, logged: Logged): Promise<{ open: TodoEntry[]; every: TodoEntry[] | null }> {
     try {
       const conf = await readJson($, `${dir}/.fankeel/docs.json`)
       const buckets = conf && Array.isArray(conf.buckets) ? (conf.buckets as unknown[]) : []
       const bucket = buckets.find((b): b is Record<string, unknown> => !!b && typeof b === 'object' && (b as Record<string, unknown>).role === 'todo')
       if (!bucket || typeof bucket.path !== 'string') return { open: [], every: [] }
       const folder = `${dir}/${bucket.path}`
       if (!(await $.fs.exists(folder))) return { open: [], every: [] }
       const todos: TodoEntry[] = []
       const every: TodoEntry[] = []
       const listed = new Set<string>()
       for (const f of await $.fs.list(folder)) {
         if (!f.name.endsWith('.md')) continue
         const path = `${folder}/${f.name}`
         listed.add(path)
         const stamp = `${f.mtimeMs}:${f.size}`
         let hit = cache.get(path)
         if (!hit || hit.stamp !== stamp) {
           const text = String(await $.fs.read(path))
           hit = { stamp, value: { id: f.name.slice(0, -3), title: field(text, 'title'), state: field(text, 'state') } }
           cache.set(path, hit)
         }
         const t = hit.value as TodoEntry
         every.push({ ...t, title: t.title || t.id })
         if (t.state !== 'done') todos.push({ ...t, title: t.title || t.id })
       }
       for (const key of cache.keys()) if (key.startsWith(`${folder}/`) && !listed.has(key)) cache.delete(key)
       const rank = (state: string): number => (TODO_ORDER.includes(state) ? TODO_ORDER.indexOf(state) : TODO_ORDER.length)
       logged.todo = ''
       return { open: todos.sort((a, b) => rank(a.state) - rank(b.state) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)), every }
     } catch (err) {
       logOnce($, logged, 'todo', `fankeel pane: TODO entries unreadable, ${String(err)}`)
       return { open: [], every: null }
     }
   }
   ```

   In `hooks/pane.ts`, in the gather that ends at :1044, replace the `todosOf` line (:1035) and the `return` (:1044) with:

   ```ts
     const { open: todos, every } = await todosOf($, pkey, cache, logged)
     // F4: the entry's picked TODO with their titles, from the same listing.
     const picks = picksFrom(entry.todo, every)
   ```

   In `hooks/pane.ts`, the gather's `return`:

   ```ts
     return { id, entry, init: false, others, pending, context, limits, plan, groups, remote, probe, agents, main, spend, shells: [], station, pkey, todos, picks, model, effort: null, lang: 'zh', root: found.root }
   ```

   leaving the `model` reading between them as it is.

   In `hooks/pane.ts`, in the redraw key (:1176), put `next.picks` after `next.todos`:

   ```ts
       const now = JSON.stringify([next.entry, next.others, next.context, next.limits, next.plan, next.groups, next.remote, next.probe, next.agents, next.main ?? null, next.spend, next.shells, next.station, next.pkey, next.todos, next.picks, next.model, next.effort, next.lang, minute, second])
   ```

   In `hooks/pane.ts`, pass the picks in both `StatusInput`s. In `writePane` (:269), replace the `todos:` line with:

   ```ts
         todos: seen.todos, picks: seen.picks, pkey: seen.pkey, lang: seen.lang, limits: overviewLimits(seen.context, seen.limits), remote: seen.remote,
   ```

   In `hooks/pane.ts`, in the render's input (:1326), replace `todos: seen.todos,` with:

   ```ts
         todos: seen.todos,
         picks: seen.picks,
   ```

   Then `grep -n "todos: seen.todos" hooks/pane.ts` must show exactly those two sites, each followed by `picks`.

4. Run it and watch it pass, then the mod's own suite, which counts the TODO head off the same listing:

   ```
   node --test tests/pane-picks.test.js
   node --test tests/pane.test.js
   ```

   Expected: all pass. A failure in `tests/pane.test.js` naming the TODO head means `todosOf`'s `open` changed order or filter; restore it.

5. Commit:

   ```
   git add hooks/pane.ts tests/pane-picks.test.js
   git commit -m "feat(pane): read this round's picked TODO titles from the bucket (F4)"
   ```

## Coverage

| promise | task |
|---|---|
| `hooks/pane-status.ts`：task 有挑選的 TODO、但還沒有 plan 時，tasks 分頁畫 `pane-picks` 區塊，每條 TODO 一列，格式是 `對象｜狀態（id）`；`todo.js done` 關掉的那條改成 ● 完成的記號。清單全部列出，不在 6 條收起來；太長時可以捲動，也可以用 ▾ 把整塊收起來。 | Task 1 |
| 同一個檔讓 overview 的 `pane-ov-task` 多一行「本輪 TODO n 條（完成 k）」。 | Task 1 |
| `hooks/pane.ts` 把 entry 的 `todo` id 和它們的標題傳給 status。mod 讀不到 `lib/`，所以標題要由 pane.ts 自己讀 todo 檔，或由 hook 寫進一個 mod 讀得到的檔；plan 決定用哪一種。 | Task 2 — pane.ts reads the todo files itself: `todosOf` already lists and parses the bucket each tick, now returns `every`, and `picksFrom` maps the ids; no hook-written copy |
| 驗收：`tests/pane-status*.test.*` 斷言在有 `todo`、沒有 plan 的 entry 上，tasks 分頁畫出 15 列，overview 有「本輪 TODO 15 條」；有 plan 時照舊畫 plan 的 tasks。 | Tasks 1 and 2 — in `tests/pane-picks.test.js`, the file the index gives this group |
| §14「太長時可以捲動」 | 不另寫：Client Pane 的 `.pane` 原生 `overflow-y:auto` 就會捲；終端機版照現有做法把所有列畫出，捲動靠宿主終端機。Task 1 的 56 條案例鎖住長清單仍照常畫出、不截斷 |
