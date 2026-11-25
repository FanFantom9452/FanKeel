---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 — group A picks Implementation Plan

**Goal:** every pick on a survey's do-now line opens with its entry id, so the Pane's TODO tab and the station gate page open each one, the lint refuses a pick named by title alone, and every patrol survey gate hands the user the gate page url first, station serving or not.
**Architecture:** survey line 1 becomes `- do now：<id> <title>；…`; `parseSurvey` (hooks/pane-survey.ts) and its twin `gateTodosOf` (station-ui GatePage.tsx) look a pick up by its leading id first and by title second; the survey skill and `doNowProblem` (lib/handoff.js) require the id (an entry with an id is named only by an item that opens with it; a hand-written TODO.md, which has no ids, by title), and `doNowProblem` reads the line on any route that starts at survey and carries plan and build. hooks/gate.js sends every survey gate whose report carries a do-now line back once — in session and on a controlled survey — with the `gate page:` and `phone:` lines `gateLinks` (lib/render.js) builds from serve.json, or, with no station serving, the desk line at the station's default url `http://127.0.0.1:28888/` and the command that starts it.
**Tech Stack:** node >=22.13 (`package.json` engines), `node --test`; hooks/*.ts imported by tests through type stripping; station-ui React + vitest 5.1.0 (`station-ui/package.json`, `"test": "vitest run"`). No new dependency.
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md)
**Planned at:** aceb1ea65

## Global Constraints

- `lib/*.js` are pure functions, tested directly; nothing in `lib/` reaches into `scripts/` or `hooks/` (CONTRIBUTING.md, Scope and ownership).
- Every hook exits `0` on every path, including its own errors; hooks/gate.js runs `run(main)` and every new branch sits in a `try` whose catch lets the question go out (CONTRIBUTING.md; hooks/gate.js:895-897).
- Tests are `node --test`, one file per module or behaviour; scratch directories come from `tests/tmp.js`; a new test file has to be staged (`git add`) before `tests/source.test.js` sees it; every exported name needs an importer (CONTRIBUTING.md, `.fankeel/map.md` tree row `tests/`).
- hooks/pane-survey.ts copies GatePage.tsx's regexes and tests/pane-survey.test.js:37-50 pins each one by source: a new shared regex is one line, `const NAME = /…/;`, in GatePage.tsx, and its `export const NAME` in pane-survey.ts has the same source.
- hooks/pane-survey.ts stays pure: no fs, no `$` (hooks/pane-survey.ts:6); one parse of a 180-line report stays under 5 ms (tests/pane-survey.test.js:141-149).
- hooks/pane-status.ts is group K's: this group imports `statusRows` from it in a test and edits nothing there (index, `## 共用介面` row `hooks/pane-status.ts`).
- skills/fankeel-survey/SKILL.md is 27042 bytes under a 27100 cap (the survey skill's cap in group D's size test): the paragraph Task 2 replaces may grow by 58 bytes at most.
- The committed station bundle under `assets/station-v2/` is group C's: this group changes station-ui source only and does not rebuild (index, group C `depends on A, B`).
- An implementer runs only its own test file; the parent runs `node scripts/suite.js --fast` before committing the group.
- Write CJK characters directly; versions move only through `scripts/version.js` at land (CONTRIBUTING.md, Version numbers).
- TODO entries close through `record.js write` at land, not by editing the entry files (index, line 58).

## Risks

- The real report `.fankeel/build/task-20261125T124742/survey.md` has no ids on line 1 (its 30 items are short rewrites; 5 match a row title) — Task 1 — the fixture is that file with line 1 led by ids, built by the command in Task 1 step 1, which refuses unless line 1 holds exactly 30 items; the test checks lines 2 onward against the real file when it is present.
- A line-1 title that itself opens like an id (`design-2 的 F1 F2…` in the real file) reads as a lead — Task 1 — an id-shaped lead with no row keeps the id, as `## 共用介面` promises; with ids written by the skill the real id comes first (`design-20 design-2 的…`), and the fixture asserts `design-20`.
- The Pane's TODO tab draws eight picks, then 還有 N 條 (hooks/pane-status.ts:589, `SHOW`), so picks 9-30 of the real report draw no row of their own — Task 1 — the open-todo test feeds `statusRows` each eight in turn and asserts every pick's row opens its id, and asserts the whole report draws the first eight; drawing past eight is not this group's (notes §8).
- tests/handoff-patrol-donow.test.js:36, :41 and :71 name entries that have ids by title alone — Task 2 — A owns the file (index), so step 4 rewrites those three lines to lead with the ids (notes §6) and runs it green.
- `doNowProblem` ran only for `isPatrol` tasks, whose route is exactly `survey,plan,build,verify,land` (lib/handoff.js:545-547); this task's route carries `design`, so its survey was never linted — Task 2 — the do-now lint widens to every route that starts at survey and carries plan and build; only `doNowProblem` widens (it returns null unless a bullet's last-colon tail opens `do now` and names an open entry), the line per open entry stays the exact route's, and a missing report is left to the report check.
- A test outside A's owns may drive `readGate` or hooks/gate.js over a full-route survey whose report catches an open entry as do now with no do-now line — Task 2 — step 4 runs the eight files that read the same lint and reports a failure there to the parent instead of editing it.
- With no station serving, the printed desk url answers nothing until one starts, and its port is the default (scripts/station.js:186, `28888`), not a port someone passed by hand — Task 3 — the refusal says so and names `station.js serve`; a station started on another port writes serve.json, and the next survey gate prints that url.
- A controlled survey's gate now goes back once before it goes out; a test outside A's owns may drive a controlled survey over a `- do now：` report and expect it out on the first ask — Task 3 — step 1 greps `tests/` for `do now：` beside `gate.js` (checked at aceb1ea65: tests/gate-patrol.test.js writes `- <id> — do now` lines and no `- do now：` line).

## Task 1: picks matched by their leading id, Pane and station page

**Brief:** docs/90-agent/todo/pane-35.md — read to its last record; its 完成條件 binds: 「用 task-20261125T124742 的 survey.md 跑 parseSurvey，30 筆都有 id；Pane 上每一列都能點開看全文。」

**Flows:** F1

**Files:**
- Modify: `hooks/pane-survey.ts` — `LEAD` exported; `todosOf` looks a pick up by its leading id, then by the whole title, then by the title after the id
- Modify: `station-ui/src/components/GatePage.tsx` — `LEAD` beside `ROW` and `DO_NOW`; `gateTodosOf` matches the same way
- Modify: `tests/fixtures/pane-survey/task-20261125T124742-survey.md` — new: the real survey report with line 1 led by ids
- Read: `.fankeel/build/task-20261125T124742/survey.md` — the real report the fixture is copied from
- Read: `hooks/pane-status.ts` — `statusRows` (:985) draws the TODO tab through `surveyBlock` (:576); `open-todo` is given only to a row with an id (:583); eight picks at most (:589); imported by the test, unchanged
- Test: `tests/pane-survey.test.js`
- Test: `station-ui/src/components/GatePage.test.tsx`

**Interfaces:**
- Consumes: `statusRows(input: StatusInput): Row[]` (hooks/pane-status.ts, group K's, read as it is today)
- Produces: `parseSurvey(text: string): Survey` — `survey.picks[i].id` is the entry id whenever line 1 leads the item with `<id> ` (the row's own `SurveyTodo` when a `## ` row has that id; else `{ id, title: <rest>, why: '', verdict: 'now' }`), else the row whose title equals the item, else `{ id: null, … }`; `export const LEAD = /^([a-z][a-z0-9-]*-\d+) (.+)$/`; `gateTodosOf(text)` returns the same ids in `now`; the fixture path `tests/fixtures/pane-survey/task-20261125T124742-survey.md` and the test constant `PICKED` naming it

**Dispatch:** implementer, opus — architectural floor

1. Build the fixture from the real report. From the repository root:

   ```sh
   node -e "
   const fs = require('fs');
   const ids = 'ask-5 audit-15 build-22 compact-9 dedup-1 design-20 docs-23 eval-4 foreign-model-1 foreign-model-2 foreign-model-6 foreign-model-7 guard-20 judge-9 land-21 land-22 pane-33 render-12 retro-3 stall-3 station-117 station-ui-12 station-ui-24 tune-11 stall-2 station-ui-17 notify-3 verify-11 pane-30 pane-34'.split(' ');
   const src = fs.readFileSync('.fankeel/build/task-20261125T124742/survey.md', 'utf8');
   const nl = src.indexOf('\n');
   const cr = src[nl - 1] === '\r';
   const head = src.slice(0, cr ? nl - 1 : nl);
   const items = head.replace(/^- do now：/, '').split('；');
   if (items.length !== ids.length) throw new Error(items.length + ' items on line 1, want ' + ids.length);
   const line = '- do now：' + items.map((t, i) => ids[i] + ' ' + t).join('；');
   fs.mkdirSync('tests/fixtures/pane-survey', { recursive: true });
   fs.writeFileSync('tests/fixtures/pane-survey/task-20261125T124742-survey.md', line + (cr ? '\r' : '') + src.slice(nl));
   "
   ```

   Open the file and check line 1 reads `- do now：ask-5 多題一次收進 /fankeel-ask；audit-15 巡檢記住上次找到什麼；…；pane-34 Pane TODO survey 開著卻空白`. `git add` it.

2. Write the failing tests. In `tests/pane-survey.test.js`, under `const UI = …` (line 17), add:

   ```js
   // The 2026-11-25 patrol's real report (.fankeel/build/task-20261125T124742/survey.md), line 1 led by ids as the
   // survey skill now writes it: 30 picks whose line-1 titles are short rewrites of their rows' titles.
   const PICKED = path.join(ROOT, 'tests', 'fixtures', 'pane-survey', 'task-20261125T124742-survey.md');
   const REAL = path.join(ROOT, '.fankeel', 'build', 'task-20261125T124742', 'survey.md');
   const PICK_IDS = ['ask-5', 'audit-15', 'build-22', 'compact-9', 'dedup-1', 'design-20', 'docs-23', 'eval-4', 'foreign-model-1', 'foreign-model-2',
       'foreign-model-6', 'foreign-model-7', 'guard-20', 'judge-9', 'land-21', 'land-22', 'pane-33', 'render-12', 'retro-3', 'stall-3',
       'station-117', 'station-ui-12', 'station-ui-24', 'tune-11', 'stall-2', 'station-ui-17', 'notify-3', 'verify-11', 'pane-30', 'pane-34'];
   const loadStatus = () => import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-status.ts')).href);
   ```

   In `tests/pane-survey.test.js`, in the test `'ROW, DO_NOW and the verdict words are GatePage.tsx\'s'`, after `assert.equal(m.DO_NOW.source, src('DO_NOW'));`, add:

   ```js
       assert.equal(m.LEAD.source, src('LEAD'));
   ```

   In `tests/pane-survey.test.js`, after the test `'the bounded report: …'` (ends at line 83), add:

   ```js
   test('the 2026-11-25 patrol report: all 30 picks carry their entry id, in line-1 order, each its own row', async () => {
       const { parseSurvey } = await load();
       const s = parseSurvey(read(PICKED));
       assert.equal(s.picks.length, 30);
       assert.deepEqual(s.picks.filter((t) => !t.id).map((t) => t.title), [], 'picks with no id open nothing on the Pane');
       assert.deepEqual(s.picks.map((t) => t.id), PICK_IDS);
       assert.deepEqual(s.picks[0], { id: 'ask-5', title: 'ask 一次只收一題', why: '先設計', verdict: 'now' });
       assert.deepEqual(s.picks[28], { id: 'pane-30', title: 'Pane 遠端 chip 沒反應', why: '顯示原因幾秒', verdict: 'now' });
       assert.deepEqual(s.groups.map((g) => [g.name, g.rows.length]), [['Ready', 7], ['Needs a decision', 1], ['Blocked', 8], ['Watch', 30]]);
   });

   // pane-35 完成條件「Pane 上每一列都能點開看全文」: each pick's row on the TODO tab carries press open-todo with its id.
   // The tab draws eight picks, then 還有 N 條 (hooks/pane-status.ts SHOW), so the 30 are fed eight at a time.
   test('every pick of the 2026-11-25 report draws a Pane TODO row whose press is open-todo, its arg the pick id', async () => {
       const { parseSurvey } = await load();
       const { statusRows } = await loadStatus();
       const s = parseSurvey(read(PICKED));
       const entry = { task: 'TODO 全表盤點', class: 'architectural', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], stage: 'survey', active: true };
       const opens = (survey) => statusRows({ id: 'eeeeeeee-0000-4000-8000-000000000035', entry, others: [], plan: null, cols: 41, room: 1000,
           now: Date.parse('2026-11-25T13:00:00.000Z'), tab: 'todo', survey })
           .filter((r) => r.block === 'survey').flatMap((r) => r.segs).filter((g) => g.press === 'open-todo').map((g) => g.arg);
       for (let i = 0; i < s.picks.length; i += 8) {
           const page = s.picks.slice(i, i + 8);
           assert.deepEqual([...new Set(opens(Object.assign({}, s, { picks: page })))], page.map((t) => t.id), 'picks ' + (i + 1) + '-' + (i + page.length));
       }
       assert.deepEqual([...new Set(opens(s))], PICK_IDS.slice(0, 8), 'the whole report draws its first eight picks, each opening');
   });

   test('the fixture is the real report but for the ids leading line 1', async (t) => {
       const fixture = read(PICKED).split(/\r?\n/);
       assert.match(fixture[0], /^- do now：ask-5 多題一次收進 \/fankeel-ask；/);
       if (!fs.existsSync(REAL)) return t.skip('.fankeel/build is not committed: ' + REAL);
       const real = fs.readFileSync(REAL, 'utf8').split(/\r?\n/);
       assert.deepEqual(fixture.slice(1), real.slice(1));
       const titles = (line) => line.replace(/^- do now：/, '').split('；').map((x) => x.replace(/^[a-z][a-z0-9-]*-\d+ /, ''));
       assert.deepEqual(titles(fixture[0]), titles(real[0]));
   });

   test('a leading id wins over the title; an id with no row keeps the id; no id falls back to the title', async () => {
       const { parseSurvey } = await load();
       const s = parseSurvey(['- do now：a-1 改寫過的短標題；z-9 沒有這列；有一列', '', '## Ready', '- a-1 原本的長標題 — 查了 x — do now', '- b-2 有一列 — do now'].join('\n'));
       assert.deepEqual(s.picks, [
           { id: 'a-1', title: '原本的長標題', why: '查了 x', verdict: 'now' },
           { id: 'z-9', title: '沒有這列', why: '', verdict: 'now' },
           { id: 'b-2', title: '有一列', why: '', verdict: 'now' },
       ]);
       assert.deepEqual(s.groups, []);
   });
   ```

   In `station-ui/src/components/GatePage.test.tsx`, at the end of the file, add:

   ```tsx
   describe('GatePage 盤點的 TODO 清單：line 1 以 id 開頭（pane-35）', () => {
     const PICKED = readFileSync(resolve(__dirname, '../../../tests/fixtures/pane-survey/task-20261125T124742-survey.md'), 'utf8');
     it('the 2026-11-25 report gives all 30 do-now rows their id, and every row opens by it', () => {
       const l = gateTodosOf(PICKED)!;
       expect(l.now).toHaveLength(30);
       expect(l.now.filter((t) => !t.id)).toEqual([]);
       expect(l.now[0]).toMatchObject({ id: 'ask-5', title: 'ask 一次只收一題', verdict: 'now' });
       expect(l.now[29]).toMatchObject({ id: 'pane-34', title: 'Pane TODO survey 開著卻空白' });
       render(<GateTodos list={l} onOpen={() => {}} />);
       expect(todoRows().slice(0, 30).map((b) => b.getAttribute('data-todo'))).toEqual(l.now.map((t) => t.id));
     });
     it('a leading id with no row keeps its id; an item with no id still falls back to its title', () => {
       const l = gateTodosOf(['- do now：a-1 改寫過；z-9 沒有這列；有一列', '', '## Ready', '- a-1 原本的長標題 — do now', '- b-2 有一列 — do now'].join('\n'))!;
       expect(l.now).toEqual([
         expect.objectContaining({ id: 'a-1', title: '原本的長標題' }),
         { id: 'z-9', title: '沒有這列', verdict: 'now', word: '馬上做', note: '', group: '' },
         expect.objectContaining({ id: 'b-2', title: '有一列' }),
       ]);
     });
   });
   ```

3. Run them and watch them fail:

   ```sh
   node --test tests/pane-survey.test.js
   cd station-ui && npx vitest run src/components/GatePage.test.tsx
   ```

   Expected: `m.LEAD` is undefined; the 30-pick test fails on the no-id filter (all 30 lead with an id, none equals a row title); the open-todo test fails on its first eight (no pick has an id, so no row carries `open-todo`); the GatePage 30-row case fails the same way.

4. Write the implementation. In `hooks/pane-survey.ts`, under `export const DO_NOW = …` (line 40), add:

   ```ts
   // GatePage.tsx LEAD: a do-now item `<id> <title>` (2026-11-25 todo-patrol §1, pane-35). The id is what opens the entry;
   // the title after it is a short rewrite, so it is matched only when no row has the id.
   export const LEAD = /^([a-z][a-z0-9-]*-\d+) (.+)$/
   ```

   In `hooks/pane-survey.ts`, replace the comment above `todosOf` (lines 56-57) with:

   ```ts
   // GatePage.tsx gateTodosOf: the do-now line's items in its order on top, each matched to its row by its leading id,
   // then by its whole text as a title, then by the text after the id (an item no row matches still lists: its leading
   // id kept, else id null); every other row under its `## ` heading, the heading as written.
   ```

   and in `hooks/pane-survey.ts`, replace the two lines `const byTitle = …` / `const picks = …` (lines 76-77) with:

   ```ts
     const byId = new Map<string, SurveyTodo>(rows.map((r) => [r.row.id as string, r.row]))
     const byTitle = new Map<string, SurveyTodo>(rows.map((r) => [r.row.title, r.row]))
     const picks = named.map((t): SurveyTodo => {
       const lead = LEAD.exec(t)
       const hit = (lead ? byId.get(lead[1]) : undefined) ?? byTitle.get(t) ?? (lead ? byTitle.get(lead[2]) : undefined)
       if (hit) return hit
       return lead ? { id: lead[1], title: lead[2], why: '', verdict: 'now' } : { id: null, title: t, why: '', verdict: 'now' }
     })
   ```

   In `station-ui/src/components/GatePage.tsx`, under `const DO_NOW = /^- do now[：:]\s*(.+)$/;` (line 224), add the one line:

   ```tsx
   const LEAD = /^([a-z][a-z0-9-]*-\d+) (.+)$/;
   ```

   In `station-ui/src/components/GatePage.tsx`, replace lines 258-261 (the two comments, `const byTitle = …` and `const now = …`) with:

   ```tsx
     // do now 行的每項以條目 id 開頭（pane-35）：先用 id 對列，再用整項當標題對，再用 id 後面的字對；同名兩列時後一列蓋掉前一列。
     const byId = new Map<string, GateTodo>(rows.map((r) => [r.id ?? '', r]));
     const byTitle = new Map<string, GateTodo>(rows.map((r) => [r.title, r]));
     // 對不上任何列的項照樣列出：開頭有 id 就留著 id，沒有就是 null。
     const now = picks.map((t): GateTodo => {
       const lead = LEAD.exec(t);
       const hit = (lead ? byId.get(lead[1]) : undefined) ?? byTitle.get(t) ?? (lead ? byTitle.get(lead[2]) : undefined);
       if (hit) return hit;
       return { id: lead ? lead[1] : null, title: lead ? lead[2] : t, verdict: 'now', word: '馬上做', note: '', group: '' };
     });
   ```

5. Run them and watch them pass:

   ```sh
   node --test tests/pane-survey.test.js
   cd station-ui && npx vitest run src/components/GatePage.test.tsx
   ```

   The existing patrol case (13 picks, tests/pane-survey.test.js:52-69) and the odd-rows case (:127-139) stay green unchanged.

6. Commit: `fix: survey picks matched by their leading id (pane-35)`.

## Task 2: the survey skill and the do-now lint require the id, on any patrol route

**Brief:** docs/90-agent/todo/pane-35.md — 「要做成：survey line 1 每項以條目 id 開頭（survey skill 與 lib/handoff.js:638 的 lint）」; the spec's line (design.md:38): 「the survey skill and the lint at lib/handoff.js:638 require the id」; and the plan session's change to this group (2026-11-25): `doNowProblem` runs on any patrol route — survey first, plan and build on it — not only `survey,plan,build,verify,land`, because this task's survey (route `survey,design,plan,build,verify,land`) was never linted.

**Flows:** none

**Files:**
- Modify: `lib/handoff.js` — `isPatrolRoute(route)` beside `isPatrol` (:545) and exported (:1470); `patrolEntries` (:549-569) also answers at survey on any patrol route, the list marked `doNowOnly` (not enumerable) off the exact one; `doNowProblem` (:618-652) names an entry with an id only by an item that opens with that id, a title alone refused and called out, and asks for `<id> <title>`; `owedProblem(body, entries)` runs `patrolProblem` only when the list is not `doNowOnly`, then `doNowProblem`, used by `reportProblem` (:654-666, which leaves a missing report alone for a `doNowOnly` list) and `readGate` (:753)
- Modify: `hooks/gate.js:681-692` — the in-session refusal asks only for the do-now line when the list is `doNowOnly`
- Modify: `skills/fankeel-survey/SKILL.md:411-417` — the do-now line is `- do now：<id> <title>；<id> <title>`, each item opening with its id, read on any patrol route
- Test: `tests/handoff-patrol-donow.test.js` — :36, :41 and :71 rewritten in step 4 to lead each do-now item with its id (notes §6); A owns it (index)
- Read: `tests/handoff-patrol.test.js:20-25` — `isPatrol` stays the exact route (`survey,design,build,verify,land` has no plan, still false); unchanged
- Read: `hooks/gate-write.js:72`, `lib/stagegate.js:48` — pass `patrolEntries(root, mine)` as `rules.patrol` to `readGate`; they get the widened list unchanged
- Test: `tests/pane-survey.test.js`
- Test: `tests/handoff-donow-route.test.js` — new

**Interfaces:**
- Consumes: `PICKED` (tests/pane-survey.test.js, Task 1) and `parseSurvey(text: string): Survey` with ids on every pick of that fixture
- Produces: `doNowProblem(report: string, entries: { id: string | null; title: string }[]) → { at: 'report', detail: string } | null` — an owed entry with an id is named only when an item of the do-now line (split on `；`, backticks dropped) opens with that id followed by a space or the item's end; an entry with no id (hand-written TODO.md) when the line holds its title; the detail names the entries left out, then those of them whose title is on the line (`… named by title only: open each item with its entry id`), then the shape text `- do now：<id> <title>；<id> <title>`; `isPatrolRoute(route: unknown): boolean` — an array whose first stage is `survey` and that carries `plan` and `build`; `patrolEntries(root, entry)` → `{ id, title }[]` at survey on an `isPatrolRoute` route (non-enumerable `doNowOnly: true` unless `isPatrol(entry)`), else null; `isPatrol` unchanged

**Dispatch:** implementer, opus — architectural floor

1. Write the failing tests. In `tests/pane-survey.test.js`, at the end of the file, add:

   ```js
   test('the do-now lint requires each item to open with its entry id: a title alone is refused, whatever it says', async () => {
       const entries = [{ id: 'pane-35', title: 'Pane 本輪 TODO｜點不開' }, { id: 'survey-8', title: '盤點 gate｜只給 md 無頁' }];
       const rows = ['## Ready', '- pane-35 Pane 本輪 TODO｜點不開 — 查了 x：do now', '- survey-8 盤點 gate｜只給 md 無頁 — 查了 y：do now'];
       const body = (line) => ['結論。', line, ''].concat(rows).join('\n');
       assert.equal(handoff.doNowProblem(body('- do now：pane-35 點不開；survey-8 盤點給頁'), entries), null);
       assert.equal(handoff.doNowProblem(body('- do now：`pane-35` 點不開；survey-8'), entries), null, 'backticks dropped; an id alone is an item');
       const short = handoff.doNowProblem(body('- do now：點不開；survey-8 盤點給頁'), entries);
       assert.match(short.detail, /leaves out pane-35/);
       assert.doesNotMatch(short.detail, /survey-8/);
       assert.match(short.detail, /do now：<id> <title>；<id> <title>/);
       const titled = handoff.doNowProblem(body('- do now：Pane 本輪 TODO｜點不開；盤點 gate｜只給 md 無頁'), entries);
       assert.ok(titled, 'the whole title with no id is refused');
       assert.match(titled.detail, /leaves out pane-35, survey-8/);
       assert.match(titled.detail, /pane-35, survey-8 are named by title only: open each item with its entry id/);
       const inside = handoff.doNowProblem(body('- do now：點不開 pane-35；survey-8 盤點給頁'), entries);
       assert.match(inside.detail, /leaves out pane-35/, 'the id has to lead its item');
       const hand = [{ id: null, title: '認可上限' }];
       assert.equal(handoff.doNowProblem('- do now：認可上限\n- 認可上限 — 查了 x：do now', hand), null, 'a hand-written TODO.md has no ids: its title names it');
       const { parseSurvey } = await load();
       const text = read(PICKED);
       const real = text.slice(0, text.search(/`{3}json gate/));
       assert.equal(handoff.doNowProblem(real, parseSurvey(text).picks.map((p) => ({ id: p.id, title: p.title }))), null);
   });
   ```

   In `tests/handoff-donow-route.test.js` (new):

   ```js
   'use strict';
   // 2026-11-25 todo-patrol (pane-35): a patrol's do-now line is read on any patrol route — survey first, plan and
   // build on it — not only survey,plan,build,verify,land. That task's own route carried design, and its survey's
   // do-now line was never linted. Off the exact route only the do-now lint runs: no line per open entry is owed there.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const tmp = require('./tmp.js');
   const todo = require('../lib/todo.js');
   const PLAIN = require('./plain-fixture.js');
   const { readGate, isPatrol, isPatrolRoute, patrolEntries, reportProblem } = require('../lib/handoff.js');

   const TICKS = '`'.repeat(3);
   const PATROL = ['survey', 'plan', 'build', 'verify', 'land'];
   const DESIGNED = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
   const GATE = { plain: PLAIN, questions: [{ header: 'Survey→Plan', question: 'Survey -> Plan | fankeel : t，要進 plan 嗎？', multiSelect: false, options: [
       { label: 'Go to Plan (Recommended)', description: 'a' }, { label: 'Stay in Survey', description: 'b' }, { label: 'pause', description: 'c' }] }], next: 'plan' };

   function store() {
       const dir = tmp('fankeel-donow-route-');
       fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
       fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
       fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
           { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
       todo.add(dir, { label: 'a', title: 'one', description: 'first', state: 'ready' });
       todo.add(dir, { label: 'a', title: 'two', description: 'second', state: 'ready' });
       return { dir, ids: todo.load(dir).all.map((e) => e.id) };
   }

   // A report whose one entry line catches `id` as do now, `head` above its first heading.
   function report(dir, head, id) {
       const f = path.join(dir, 'survey.md');
       fs.writeFileSync(f, head + '## Ready\n- ' + id + ' one — 查了 x：do now\n\n' + TICKS + 'json gate\n' + JSON.stringify(GATE) + '\n' + TICKS + '\n');
       return f;
   }

   test('a patrol route starts at survey and carries plan and build; isPatrol stays the exact route', () => {
       assert.equal(isPatrolRoute(PATROL), true);
       assert.equal(isPatrolRoute(DESIGNED), true);
       assert.equal(isPatrolRoute(['survey', 'design', 'build', 'verify', 'land']), false);
       assert.equal(isPatrolRoute(['survey', 'plan', 'verify', 'land']), false);
       assert.equal(isPatrolRoute(['design', 'survey', 'plan', 'build']), false);
       assert.equal(isPatrolRoute(null), false);
       assert.equal(isPatrol({ stage: 'survey', route: DESIGNED }), false);
   });

   test('patrolEntries answers at survey on the design route too, marked doNowOnly; on the exact route it is not', () => {
       const { dir, ids } = store();
       const wide = patrolEntries(dir, { stage: 'survey', route: DESIGNED });
       assert.ok(Array.isArray(wide), 'a survey on survey,design,plan,build,verify,land is read for its do-now line');
       assert.deepEqual(wide.map((e) => e.id), ids);
       assert.equal(wide.doNowOnly, true);
       assert.deepEqual(Object.keys(wide), ids.map((_, i) => String(i)), 'the mark is not enumerable');
       const exact = patrolEntries(dir, { stage: 'survey', route: PATROL });
       assert.deepEqual(exact.map((e) => e.id), ids);
       assert.equal(exact.doNowOnly, undefined);
       assert.equal(patrolEntries(dir, { stage: 'design', route: DESIGNED }), null);
       assert.equal(patrolEntries(dir, { stage: 'survey', route: ['survey', 'design', 'build', 'verify', 'land'] }), null);
   });

   test('on the design route readGate lints the do-now line and nothing more; a title alone does not name an entry', () => {
       const { dir, ids } = store();
       const entries = patrolEntries(dir, { stage: 'survey', route: DESIGNED });
       const bad = readGate(report(dir, '結論。\n\n', ids[0]), 'plan', DESIGNED, { patrol: entries });
       assert.equal(bad && bad.invalid, 'report', JSON.stringify(bad));
       assert.match(bad.detail, new RegExp(ids[0]));
       const titled = readGate(report(dir, '結論。\n- do now：one\n\n', ids[0]), 'plan', DESIGNED, { patrol: entries });
       assert.equal(titled && titled.invalid, 'report', JSON.stringify(titled));
       assert.match(titled.detail, /named by title only/);
       const good = readGate(report(dir, '結論。\n- do now：' + ids[0] + ' 短標題\n\n', ids[0]), 'plan', DESIGNED, { patrol: entries });
       assert.equal(good.invalid, undefined, JSON.stringify(good));
       const full = readGate(report(dir, '結論。\n- do now：' + ids[0] + ' 短標題\n\n', ids[0]), 'plan', PATROL,
           { patrol: patrolEntries(dir, { stage: 'survey', route: PATROL }) });
       assert.equal(full.invalid, 'report', 'the exact route still owes a line to ' + ids[1]);
       assert.match(full.detail, new RegExp(ids[1]));
   });

   test('a missing report is left to the report check off the exact route', () => {
       const { dir } = store();
       const missing = path.join(dir, 'nowhere.md');
       assert.equal(reportProblem(missing, patrolEntries(dir, { stage: 'survey', route: DESIGNED })), null);
       assert.equal(reportProblem(missing, patrolEntries(dir, { stage: 'survey', route: PATROL })).at, 'file');
   });
   ```

   `git add tests/handoff-donow-route.test.js`.

2. Run them and watch them fail:

   ```sh
   node --test tests/pane-survey.test.js tests/handoff-donow-route.test.js
   ```

   Expected: in tests/pane-survey.test.js the first `doNowProblem` returns a problem naming pane-35 and survey-8 (neither title is on the line), and the title-only line returns null; in tests/handoff-donow-route.test.js `isPatrolRoute is not a function`, `patrolEntries` returns null on the design route, the design-route `readGate` passes (nothing lints it), and `reportProblem` on the missing file returns `{ at: 'file' }`.

3. Write the implementation. In `lib/handoff.js`, right after `function isPatrol(entry) { … }` (lines 545-547), add:

   ```js
   // 2026-11-25 todo-patrol (pane-35): a patrol on a route that also carried
   // design — survey,design,plan,build,verify,land — wrote a do-now line that
   // nothing linted. The do-now line is read on any route that starts at
   // survey and carries plan and build; the line per open entry stays the
   // exact patrol route's (isPatrol).
   function isPatrolRoute(route) {
       return Array.isArray(route) && route[0] === 'survey' && route.includes('plan') && route.includes('build');
   }
   ```

   In `lib/handoff.js`, replace `patrolEntries` and the comment above it (lines 549-569) with:

   ```js
   // The open entries a patrol's survey report must name, or null when this is
   // not one, or the TODO cannot be read — a check that cannot read its list
   // checks nothing rather than refusing everything. A hand-written TODO.md has
   // no ids: its bullets under the four headings are named by the title
   // `migrate` would give them, the ellipsis a long one is cut to dropped.
   // Off the exact patrol route (isPatrolRoute, not isPatrol) the list carries
   // `doNowOnly`, not enumerable: only its do-now line is owed (owedProblem).
   function patrolEntries(root, entry) {
       const full = isPatrol(entry);
       if (!full && !(entry && entry.stage === 'survey' && isPatrolRoute(entry.route))) return null;
       try {
           const todo = require('./todo.js');
           const loaded = todo.load(root);
           if (!loaded) return null;
           let list;
           if (loaded.mode === 'file') {
               list = loaded.entries.filter((e) => todo.SECTIONS.includes(e.section))
                   .map((e) => ({ id: null, title: todo.fromLine(e.text).title.replace(/…$/, '') })).filter((e) => e.title);
           } else {
               if (!Array.isArray(loaded.all)) return null;
               list = loaded.all.filter((e) => e && e.id && e.state !== 'done').map((e) => ({ id: e.id, title: e.title || '' }));
           }
           return full ? list : Object.defineProperty(list, 'doNowOnly', { value: true });
       } catch (e) {
           return null;
       }
   }
   ```

   In `lib/handoff.js`, replace the comment above `DO_NOW_GROUP` (lines 618-619) with:

   ```js
   // The group lines a patrol's report carries (`patrolOf`, lib/gatereport.js,
   // reads the same ones): `- do now：<id> <title>；<id> <title>` and its two
   // siblings. Each item opens with its entry's id (pane-35, 2026-11-25): the
   // Pane's TODO tab and the station gate page open an item by it.
   ```

   In `lib/handoff.js`, replace the comment above `doNowProblem` (lines 623-628, from `// gate-28: the survey gate has to show` to `// the first entry bullet. Null when nothing is do now, or the line is complete.`) with:

   ```js
   // gate-28: the survey gate has to show which entries were caught as do now
   // without anyone opening the report. An entry is do now when the words after
   // its line's last colon start with `do now` — how `patrolOf` counts it, so the
   // station's count and this list agree. Each such entry needs an item on a
   // `- do now：` line above the first `## ` heading and the first entry bullet:
   // an item opening with its id (pane-35: a title alone, reworded for the line,
   // opens nothing on the Pane), or its title when it has no id (TODO.md). Null
   // when nothing is do now, or the line is complete.
   ```

   In `lib/handoff.js`, in `doNowProblem`, replace the `shape` line and the `return` under `if (at < 0 || …)` (lines 644-647) with:

   ```js
       const shape = ' — write one "- do now：<id> <title>；<id> <title>" line above the first "## " heading and the first entry line, one item per do-now entry, each opening with its entry id (do now 每項以條目 id 開頭，列在報告上方，Pane 與 station 才點得開)';
       if (at < 0 || (top >= 0 && at > top)) {
           return { at: 'report', detail: owed.length + ' do-now entries (' + owed.map(name).join(', ') + ') have no item on a do-now line above the entries' + shape };
       }
   ```

   In `lib/handoff.js`, in `doNowProblem`, replace the four lines from `const group = …` to `return { at: 'report', detail: 'the do-now line leaves out ' …` (lines 648-651) with:

   ```js
       const raw = DO_NOW_GROUP.exec(lines[at])[1];
       const group = plain(raw);
       // An entry with an id is named only by an item that opens with it; a
       // hand-written TODO.md has no ids, so there the title names it.
       const leads = new Set(raw.split(/[；;]/).map((item) => (/^([a-z][a-z0-9-]*-\d+)(?:\s|$)/.exec(item.split('`').join('').trim()) || [])[1]).filter(Boolean));
       const missing = owed.filter((e) => (e.id ? !leads.has(e.id) : !group.includes(plain(e.title))));
       if (!missing.length) return null;
       const titled = missing.filter((e) => e.id && e.title && group.includes(plain(e.title)));
       const byTitle = titled.length ? ' — ' + titled.map(name).join(', ') + (titled.length > 1 ? ' are' : ' is') + ' named by title only: open each item with its entry id' : '';
       return { at: 'report', detail: 'the do-now line leaves out ' + missing.map(name).join(', ') + byTitle + shape };
   ```

   In `lib/handoff.js`, replace `reportProblem` and the comment above it (lines 654-666) with:

   ```js
   // What a patrol's report owes: on the exact patrol route a line per open
   // entry, then the do-now line; a list marked doNowOnly owes the do-now line
   // alone (patrolEntries).
   function owedProblem(body, entries) {
       return (entries.doNowOnly ? null : patrolProblem(body, entries)) || doNowProblem(body, entries);
   }

   // A patrol survey run in session has no stage agent to write its report, so
   // it writes one itself at the handoff path before its gate: the problem with
   // that file, or null. Whatever sits below a gate block, if one was written,
   // is not the report. Off the exact route a missing report is not this
   // check's: hooks/gate.js names it with the other gate problems.
   function reportProblem(file, entries) {
       let text;
       try { text = fs.readFileSync(file, 'utf8'); } catch (e) {
           return entries && entries.doNowOnly ? null : { at: 'file', detail: 'no report at ' + file };
       }
       const at = text.search(/`{3}json gate/);
       const body = at < 0 ? text : text.slice(0, at);
       return owedProblem(body, entries);
   }
   ```

   In `lib/handoff.js`, in `readGate`, replace the line `const owed = patrolProblem(body, rules.patrol) || doNowProblem(body, rules.patrol);` (line 753) with:

   ```js
           const owed = owedProblem(body, rules.patrol);
   ```

   In `lib/handoff.js`, in the `module.exports` line (line 1470), replace `readGate, isPatrol, patrolEntries,` with `readGate, isPatrol, isPatrolRoute, patrolEntries,`.

   In `hooks/gate.js`, in `main`, replace lines 681-692 (from `// A patrol survey run in session owes the same line per entry` to the `return;` and `}` closing `if (owed)`) with:

   ```js
           // A patrol survey run in session owes the same line per entry as a
           // stage agent's, in a report it wrote itself at the handoff path; on
           // a patrol route that also carries design, the do-now line alone.
           let owed = null;
           let wide = false;
           try {
               const entries = values && !controlled && isGate(mine, payload.tool_input && payload.tool_input.questions) ? patrolEntries(root, mine) : null;
               wide = !!(entries && entries.doNowOnly);
               if (entries && entries.length) owed = reportProblem(file, entries);
           } catch (e) { /* housekeeping */ }
           if (owed) {
               refuse('fankeel: this patrol\'s survey gate cannot go out — ' + owed.detail
                   + (wide ? '. Write the do-now line into ' + file + ', then ask again.' : '. Write ' + file + ' so every open entry has its line, then ask again.'));
               return;
           }
   ```

   In `skills/fankeel-survey/SKILL.md`, replace lines 411-417 (from `The same refusal reads one thing more.` to `anything.`) with these seven lines (509 bytes for 460; the file stays under its 27100 cap):

   ```md
   The refusal reads one thing more. When any entry's line ends in `do now`,
   the report carries a `- do now：<id> <title>；<id> <title>` line above its
   first `## ` heading and its first entry line, each item opening with its
   entry's id (`doNowProblem`, `lib/handoff.js`; `TODO.md` has none: the
   title), on any route starting survey with plan and build: the Pane and
   gate page open an item by it. Print the report as written; `hooks/gate.js`
   sends the gate back once with the gate page lines to print above it.
   ```

4. Rewrite the three cases of `tests/handoff-patrol-donow.test.js` that name id-carrying entries by title alone, so each do-now item leads with its id:

   ```js
   // tests/handoff-patrol-donow.test.js:36
   const report = ['結論先說', '- do now：gate-28 盤點 gate 列出抓到的條目；todo-8 拿掉 200 字上限', '- waiting on：換機器再做', '', '## Ready'].concat(LINES).join('
');
   // tests/handoff-patrol-donow.test.js:41
   const report = ['結論先說', '- do now：gate-28 盤點 gate 列出抓到的條目', '', '## Ready'].concat(LINES).join('
');
   // tests/handoff-patrol-donow.test.js:71
   write('結論先說
- do now：gate-28 盤點 gate 列出抓到的條目；todo-8 拿掉 200 字上限

## Ready
');
   ```

5. Run them and watch them pass, then the files that read the same lint, and the skill's size against its cap:

   ```sh
   node --test tests/pane-survey.test.js tests/handoff-donow-route.test.js
   node --test tests/handoff-patrol.test.js tests/handoff-patrol-split.test.js tests/gate-write-patrol.test.js tests/gate-patrol.test.js tests/stagegate-errors.test.js tests/handoff.test.js
   node -e "const n = require('fs').statSync('skills/fankeel-survey/SKILL.md').size; if (n > 27100) throw new Error(n + ' bytes, cap 27100'); console.log(n)"
   node --test tests/handoff-patrol-donow.test.js
   ```

   The second and fourth lines stay green; the third prints the byte count. Any other failure on a design-route fixture means a test drives a full-route survey whose report catches an open entry as do now with no do-now line: report it with the test name rather than editing it.

6. Commit: `fix: survey do-now items open with their entry id, read on any patrol route (pane-35)`.

## Task 3: every patrol survey gate hands over the gate page url first

**Brief:** docs/90-agent/todo/survey-8.md — read to its last record; its 完成條件 binds: 「跑一次 TODO 全表盤點，survey gate 前印出 station gate 頁網址，頁上列出這輪要做的每條 TODO，點了能打開那一條」; and the spec's line (design.md:39): 「a patrol survey gate always prints the station gate page url (desktop and phone)」. The page listing each TODO and opening it is Task 1's id fix; the real patrol run is verify's evidence, not this task's test.

**Flows:** none

**Files:**
- Modify: `hooks/gate.js` — `surveyLinks()`; a survey gate whose report carries a `- do now：` line is refused once per question with the `gate page:` / `phone:` lines to print — in session and on a controlled survey, and with no station serving at the station's default url
- Read: `lib/render.js` — `gateLinks(serve, sessionId)` (lib/render.js:299-307), called, unchanged
- Read: `lib/serve.js` — `readServeRecord(configDir)` (lib/serve.js:28), called, unchanged
- Read: `scripts/station.js:186` — the default port `28888`; `:1735` — the url `http://127.0.0.1:<port>/` serve.json records
- Read: `lib/stages.js:896` — `SURVEY_LINKS_RULE`, the controlled survey's own rule to print the same lines; unchanged
- Read: `tests/gate-patrol.test.js` — the process harness copied for the new test
- Test: `tests/gate-survey-links.test.js`

**Interfaces:**
- Consumes: none from Tasks 1-2
- Produces: none other groups use; the hook's refusal text carries `gate page: <url>f/<session>/gate` and, with a tailnet url in serve.json, `phone: <url>m#/s/<session>/gate`, one per line; with no serve.json the url is `http://127.0.0.1:28888/` and the text names `station.js serve`; state in `<task dir>/survey-links.json`, `{ asked: { <hashOf(questions)>: true } }`

**Dispatch:** implementer, opus — architectural floor

1. Check no test already drives hooks/gate.js over a survey report with a do-now line and expects it out on the first ask:

   ```sh
   grep -ln "do now：" tests/*.test.js
   ```

   Every file listed that also names `hooks', 'gate.js'` needs its case read before step 4; at aceb1ea65 the list is tests/handoff-patrol-donow.test.js, tests/pane-survey.test.js and tests/pane-todo-press.test.js, none of which runs the hook, and tests/gate-patrol.test.js writes `- <id> — do now` lines and no `- do now：` line, so it stays green.

2. Write the failing test. In `tests/gate-survey-links.test.js` (new):

   ```js
   'use strict';
   // survey-8 (docs/90-agent/plans/2026-11-25-todo-patrol-design.md §1): a patrol survey gate — the survey's gate over a
   // report carrying this round's `- do now：` line — always hands the user the station gate page url: sent back once
   // with the lines, desk then phone, to print just above it, in session and on a controlled survey alike. With no
   // station serving the desk line is the station's default url, which answers once `station.js serve` starts.
   // Run as a process, as tests/gate-patrol.test.js runs the same hook.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');
   const PLAIN = require('./plain-fixture.js');
   const { handoffPath } = require('../lib/handoff.js');

   const GATE = path.join(__dirname, '..', 'hooks', 'gate.js');
   const MINE = 'eeeeeeee-0000-4000-8000-000000000008';
   const TICKS = '`'.repeat(3);
   // `→Design` passes the controlled gate's own header check (lib/stagegate.js gateErrors) as well as the in-session one.
   const QUESTIONS = [{ header: '→Design', question: 'Survey -> Design | fankeel : t，要進 design 嗎？', multiSelect: false, options: [
       { label: 'Go to Design (Recommended)', description: 'a' }, { label: 'Stay in Survey', description: 'b' }, { label: '暫停', description: 'c' }] }];
   const DO_NOW = ['結論。', '- do now：pane-35 點不開；survey-8 盤點給頁', '', '## Ready',
       '- pane-35 Pane 本輪 TODO｜點不開 — 查了 x — do now', '- survey-8 盤點 gate｜只給 md 無頁 — 查了 y — do now', ''].join('\n');
   const DESK = (url) => new RegExp('^gate page: ' + url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 'f/' + MINE + '/gate$', 'm');

   function task(report, agents) {
       const root = tmp('fankeel-surveylinks-');
       fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
       fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(agents ? { 'stage.agents': 'true' } : {}));
       const data = { task: 'TODO 全表盤點', stage: 'survey', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], active: true,
           started: '2026-11-25T12:47:42.000Z', updated: new Date().toISOString() };
       fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), JSON.stringify(data));
       const file = handoffPath(root, data, 'survey');
       fs.mkdirSync(path.dirname(file), { recursive: true });
       fs.writeFileSync(file, report + '\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: QUESTIONS, next: 'design' }) + '\n' + TICKS + '\n');
       return root;
   }

   function station(remote) {
       const cfg = tmp('fankeel-surveylinks-cfg-');
       fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
       const rec = { pid: process.pid, port: 28890, url: 'http://127.0.0.1:28890/', started: Date.now() };
       if (remote) rec.remote = { url: 'https://box.tail1.ts.net/' };
       fs.writeFileSync(path.join(cfg, 'fankeel', 'serve.json'), JSON.stringify(rec));
       return cfg;
   }

   // cfg null: no station serving (FANKEEL_SERVE=off, as the hook reads it).
   function ask(root, cfg, questions) {
       const env = Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root });
       delete env.FANKEEL_SERVE;
       if (cfg) env.CLAUDE_CONFIG_DIR = cfg;
       else env.FANKEEL_SERVE = 'off';
       const out = execFileSync(process.execPath, [GATE], {
           input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions: JSON.parse(JSON.stringify(questions || QUESTIONS)) } }),
           encoding: 'utf8', env,
       }).trim();
       return (out ? JSON.parse(out) : {}).hookSpecificOutput || {};
   }

   test('a survey gate over a do-now report is sent back once with the desk and phone gate page lines, then goes out', () => {
       const root = task(DO_NOW);
       const cfg = station(true);
       const first = ask(root, cfg);
       assert.equal(first.permissionDecision, 'deny');
       assert.match(first.permissionDecisionReason, DESK('http://127.0.0.1:28890/'));
       assert.match(first.permissionDecisionReason, new RegExp('^phone: https://box\\.tail1\\.ts\\.net/m#/s/' + MINE + '/gate$', 'm'));
       assert.match(first.permissionDecisionReason, /never inside an option/);
       assert.notEqual(ask(root, cfg).permissionDecision, 'deny');
   });

   test('with no station serving the desk line is printed anyway, at the station\'s default url, naming station.js serve', () => {
       const root = task(DO_NOW);
       const none = ask(root, null);
       assert.equal(none.permissionDecision, 'deny');
       assert.match(none.permissionDecisionReason, DESK('http://127.0.0.1:28888/'));
       assert.match(none.permissionDecisionReason, /station\.js serve/);
       assert.doesNotMatch(none.permissionDecisionReason, /^phone: /m, 'no tailnet url is known without a station');
       assert.notEqual(ask(root, null).permissionDecision, 'deny', 'asked again unchanged, it goes out');
   });

   test('a controlled survey gate earns the same lines once, then the file\'s own gate goes out', () => {
       const root = task(DO_NOW, true);
       const cfg = station(true);
       const first = ask(root, cfg);
       assert.equal(first.permissionDecision, 'deny', JSON.stringify(first));
       assert.match(first.permissionDecisionReason, DESK('http://127.0.0.1:28890/'));
       assert.match(first.permissionDecisionReason, /^phone: https:\/\/box\.tail1\.ts\.net\/m#\/s\//m);
       const again = ask(root, cfg);
       assert.notEqual(again.permissionDecision, 'deny', JSON.stringify(again));
       assert.ok(again.updatedInput, 'the file\'s questions go out with their plain lines');
       const none = ask(task(DO_NOW, true), null);
       assert.match(none.permissionDecisionReason || '', DESK('http://127.0.0.1:28888/'), 'controlled, no station: the default url too');
   });

   test('a survey report with no do-now line, and a question that is not the gate, go out at once', () => {
       const cfg = station(true);
       assert.notEqual(ask(task('結論。\n\nclass: bounded\n'), cfg).permissionDecision, 'deny');
       assert.notEqual(ask(task('結論。\n\nclass: bounded\n', true), cfg).permissionDecision, 'deny');
       const mid = [{ header: '範圍', question: '讀深一點？', multiSelect: false, options: [{ label: '是', description: 'a' }, { label: '否', description: 'b' }] }];
       assert.notEqual(ask(task(DO_NOW), cfg, mid).permissionDecision, 'deny');
   });
   ```

   `git add tests/gate-survey-links.test.js`.

3. Run it and watch it fail:

   ```sh
   node --test tests/gate-survey-links.test.js
   ```

   Expected: the first three cases fail on `permissionDecision` (nothing refuses); the fourth passes already.

4. Write the implementation. In `hooks/gate.js`, above `function main(raw)` (line 608), add:

   ```js
   // survey-8 (docs/90-agent/plans/2026-11-25-todo-patrol-design.md §1): a patrol
   // survey gate — the survey's gate over a report listing this round's TODO, a
   // `- do now：` line above its gate block, the line the station's gate page
   // draws — always hands the user the gate page url. It is sent back once with
   // the lines for the session to print just above the question, in session and
   // on a controlled survey (whose rule, lib/stages.js SURVEY_LINKS_RULE, asks the
   // same and was not checked). The lines are lib/render.js gateLinks from
   // serve.json, never a probe; with none, the desk line at the station's default
   // url (scripts/station.js:186), which answers once a station starts, and the
   // command that starts one. Once per question (hashOf), kept in the task
   // directory's survey-links.json: asked again, it goes out. Not while the user
   // is away: nobody would read the lines. Null: go.
   const DO_NOW_LINE = /^- do now[：:]\s*\S/m;
   const STATION_SCRIPT = path.join(__dirname, '..', 'scripts', 'station.js').replace(/\\/g, '/');
   const STATION_DEFAULT_URL = 'http://127.0.0.1:28888/';
   function serveRecord() {
       if (process.env.FANKEEL_SERVE === 'off') return null;
       const dir = profileLib.configDirOf();
       return dir ? require('../lib/serve.js').readServeRecord(dir) : null;
   }
   function surveyLinks(mine, questions, file, sessionId) {
       if (!mine || mine.stage !== 'survey' || !file || !sessionId || awayInForce(mine) || !isGate(mine, questions)) return null;
       let text = '';
       try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
       const at = text.search(/`{3}json gate/);
       if (!DO_NOW_LINE.test(at < 0 ? text : text.slice(0, at))) return null;
       const mark = path.join(path.dirname(file), 'survey-links.json');
       const key = hashOf(questions);
       let asked = {};
       try {
           const got = JSON.parse(fs.readFileSync(mark, 'utf8'));
           if (got && got.asked && typeof got.asked === 'object') asked = got.asked;
       } catch (e) { /* none refused yet */ }
       if (asked[key]) return null;
       const { gateLinks } = require('../lib/render.js');
       const only = (list) => list.filter((l) => /^(gate page|phone): /.test(l));
       const served = only(gateLinks(serveRecord(), sessionId));
       const lines = served.length ? served : only(gateLinks({ url: STATION_DEFAULT_URL }, sessionId));
       if (!lines.length) return null;
       try {
           writeAnswer(mark, JSON.stringify({ asked: Object.assign({}, asked, { [key]: true }) }) + '\n');
       } catch (e) {
           return null;
       }
       return 'fankeel: this survey lists this round\'s TODO, and the user opens each one on the station gate page before answering.'
           + (served.length ? '' : ' No station is serving on this machine yet: start one with `node ' + STATION_SCRIPT + ' serve` (Bash run_in_background); the page answers at this url once it starts, and the phone: line comes with a station on the tailnet.')
           + ' Print these lines in your reply, each on its own line, just before AskUserQuestion — never inside an option — then ask again unchanged:\n'
           + lines.join('\n');
   }
   ```

   In `hooks/gate.js`, in `main`, in the `if (!gate) {` branch, right after the `try { … } catch (e) { /* housekeeping */ }` block that ends with the `problems` refusal (line 763 after Task 2) and before `const said = skip ? …` (line 764 after Task 2), add:

   ```js
           // survey-8: the gate page lines, once, before a survey gate listing this round's TODO.
           let links = null;
           try { links = surveyLinks(mine, typed, file, payload.session_id); } catch (e) { /* housekeeping: asked as usual */ }
           if (links) {
               refuse(links, 'survey-links');
               return;
           }
   ```

   In `hooks/gate.js`, in `main`, after the `land-stay-1` block (from `// land-stay-1: the stage agent's land gate waits on` to its `return;` and `}`, lines 871-878 before Task 2) and before the comment `// The file's own questions go out, with its four plain lines under the`, add:

   ```js
       // survey-8: a controlled survey's gate earns the same lines once, judged
       // on the file's own questions, so the copy asked again goes out.
       let links = null;
       try { links = surveyLinks(mine, base, file, payload.session_id); } catch (e) { /* housekeeping: asked as usual */ }
       if (links) {
           refuse(links, 'survey-links');
           return;
       }
   ```

5. Run it and watch it pass, then the hook's neighbours:

   ```sh
   node --test tests/gate-survey-links.test.js
   node --test tests/gate-patrol.test.js tests/gate.test.js tests/gate-plain.test.js tests/survey-gate-url.test.js
   ```

6. Commit: `feat: every patrol survey gate hands over the gate page url first (survey-8)`.

## Coverage

| promise | task |
|---|---|
| pane-35 「Pane 本輪 TODO｜點不開」: survey line 1 lists each pick as `<id> <title>`; `todosOf` (hooks/pane-survey.ts:58-87) looks a pick up by its leading id first, by title second; the survey skill and the lint at lib/handoff.js:638 require the id | Task 1 (`todosOf`, GatePage `gateTodosOf`), Task 2 (survey skill; `doNowProblem` refuses an id-carrying entry named by title alone, tests/pane-survey.test.js and tests/handoff-donow-route.test.js) |
| survey-8 「盤點 gate 只給 md 無頁」: a patrol survey gate always prints the station gate page url (desktop and phone), and that page lists this round's TODO, each opening its entry | Task 3 (in session and controlled, with a station and without: the desk line always, the phone line whenever serve.json has a tailnet url), Task 1 (each listed TODO opens by its id) |
| pane-35: tests/pane-survey.test.js parses the real task-20261125T124742 survey.md (short line-1 titles with ids) and every one of the 30 picks has an id and an `open-todo` press — fails now with 5 of 30. | Task 1 (30 ids from the fixture of that file, which a test pins to the real report line for line; every pick's Pane row carries `open-todo` with its id through `statusRows`, eight at a time; the GatePage case asserts each row's `data-todo`) |
| Verify shoots the live Pane against this task's real survey.md, not a generated page — the check design-2 skipped. | struck — verify's own step, not a build task; Task 1's fixture is the report it shoots against |
| the plan session's change (2026-11-25): `doNowProblem` runs on any patrol route — survey first, plan and build on it, design or not | Task 2 (`isPatrolRoute`, `patrolEntries` `doNowOnly`, tests/handoff-donow-route.test.js) |
| Every other row: the test its line names in the plan, failing before its change. | Task 2 (tests/pane-survey.test.js lint case, tests/handoff-donow-route.test.js), Task 3 (tests/gate-survey-links.test.js) |
| Each plan task's brief names its TODO file and every judgement line this spec cites for it, and the implementer reads them first | Tasks 1-3, each `**Brief:**` line (the spec cites no judgement for pane-35 or survey-8) |
