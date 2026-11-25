---
status: design-intent
task: task-20261125T080438
---

# 流程表入口綁 render.json 頁名 Implementation Plan — group B

**Goal:** `ledger.js lint` refuses a design flow row whose `entry screen` cell does not open with a backticked `.fankeel/render.json` page name or `new:<name>`, naming the row, the text it found and the pages to choose from.

**Architecture:** `flowRows` (`lib/plantasks.js:701`) keeps the entry cell beside the id and the task; a new `entryFindings(flows, tasks, root)` reads the page names out of `<root>/.fankeel/render.json` and returns one line per row that does not open with one, and `lint` appends them after the unclaimed-flow lines. A project without `.fankeel/render.json` — and a `lint` called with no root, as most tests do — is not checked. The design and plan skills each get one sentence saying the form.

**Tech Stack:** Node >= 22.13 (`package.json` `engines`), `node:test`, `node:fs`, `node:path`; no dependency added.

**Spec:** ../records/task-20261125T080438/design-2.md

**Planned at:** 16f9c2c97

Index: [2026-11-25-pane-todo-flow-entry-index.md](2026-11-25-pane-todo-flow-entry-index.md), row B, spec §3. Judgement: docs/90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md (題 A 第一刀).

Decisions this plan states, as the index asked:

- The lint line names the flow row (`flow F<n> (<most frequent task>)`), the entry text it found (a backticked token as `` `x` ``, free text in double quotes, cut at 40 characters, an empty cell as `(empty)`), and up to five registered page names, closest first by edit distance against what was found (ties in render.json order), then `… <n> more` when there are more.
- `new:<name>` passes when any task in the plan has `Modify: .fankeel/render.json`; otherwise one line names the row and the page to register.
- A project without `.fankeel/render.json`, or one whose render.json does not parse or has no `pages` array, is not checked; `lib/shots.js` `parseTargets` is the loader that refuses a bad file, and this check does not duplicate it.
- The design skill (`skills/fankeel-design/SKILL.md` step 3, flow table) does need one sentence: today it says nothing about the cell's form (:96-101), so a design written from it fails the new rule. `skills/` is owned by no group, so Task 1 modifies it, and the plan skill's flow-lint sentence (:256-259) beside it.
- Not in this group: `agents/fankeel-render-reviewer.md:111` ("start from the row's entry screen") is unchanged — it reads the cell as before, and a page name only makes it plainer; the walk line carrying the page (`walk F1 @f-board: ok`) is the judgement's second cut.

## Global Constraints

- `'use strict';` at the top of every JS file; `lib/` indents 4 spaces, `tests/` 2 spaces (`lib/plantasks.js`, `tests/plantasks-flow-budget.test.js` as they stand).
- `lib/plantasks.js` reads a plan, and a design where `lint` is asked to, and nothing else (its header, :13-14); the render.json read is the one addition and happens only inside `lint` when `root` is given.
- `Modify:` files read at most `READ_CAP` (1500) lines (`lib/plantasks.js`); this task's ranges total 207 + 17 + 4.
- Test scratch directories come from `tests/tmp.js`, never the system temp directly.
- `.fankeel/render.json` pages each carry `name` and `url`; a name is letters, digits, `-` or `_`, unique (`lib/shots.js:92-94`).
- An implementer runs only its own test file: `node --test tests/plantasks-flow-budget.test.js`. The session runs `suite.js --fast` before committing.
- Release is the landing session's: a feature bump (minor) with `version.js` from the source repo after merge; the skill frontmatter `version:` lines move with it, not by hand here.

## Risks

- An existing test runs `ledger.js lint` (or `plantasks.lint` with a root) in a directory that has `.fankeel/render.json` and a design flow table with a free-text entry — it would gain a line and fail — Task 1 — step 1 runs `grep -ln "render.json" tests/*.test.js` against `grep -ln "most frequent task" tests/*.test.js tests/fixtures/*/design.md`; only `tests/plan-flows.test.js`, `tests/render-walk.test.js` and `tests/fixtures/broken-flow/design.md` hold flow tables at 16f9c2c97, and the step checks whether any of them lints with a root holding render.json before writing code.
- This round's own designs: design-2.md's F1/F2 entries are `new:pane-todo`, and only group A2 modifies `.fankeel/render.json`, so once the rule lands, groups A1 and B re-linted alone print the `new:pane-todo` line; they also print `flow F1/F2 … no task claims it` and `design budget …: no task claims it`, because only A2 carries `**Flows:** F1, F2` and `**Budget:**` — Task 1 — all three are expected and other-group; A2's plan clears them.
- `skills/fankeel-design/SKILL.md` text is pinned by substring tests (`tests/design-user-map.test.js:19`, `tests/render-walk.test.js:139`) — Task 1 — the sentence is added as a new line after :101, leaving the header line and `one click` untouched; step 6 runs both tests.

## Task 1: flow entry screen must name a render.json page

**Files:**
- Modify: `lib/plantasks.js:698-904` — `flowRows` keeps `entry`; new `pageNames`, `distance`, `entryFindings`; `lint` appends `entryFindings`
- Modify: `skills/fankeel-design/SKILL.md:89-105` — one sentence on the entry cell's form
- Modify: `skills/fankeel-plan/SKILL.md:256-259` — the new lint line beside `flow F3 (...): no task claims it`
- Test: `tests/plantasks-flow-budget.test.js`
- Read: `tests/tmp.js` — the scratch-directory helper the tests use
- Read: `lib/shots.js:76-125` — `parseTargets`, the shape of `pages[]` the fixture copies
- Read: `scripts/ledger.js:1040-1062` — `lint` calls `plantasks.lint(planText, designText, root)` and exits 1 on any line

**Interfaces:**
- Consumes: nothing.
- Produces: none outside `lib/plantasks.js` (the index row exposes none); `flowRows(designText)` now returns `{ id: string, task: string, entry: string }[]`, and `lint(planText, designText, root)` keeps its signature.

**Flows:** none — the lint line is terminal text (design-2.md `## Use`, third line: 終端文字，不畫).

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check the risk first. Run:

   ```sh
   cd F:/ymlab/fankeel && grep -ln "render.json" tests/plan-flows.test.js tests/render-walk.test.js tests/ledger-lint.test.js tests/plantasks-flow-budget.test.js
   ```

   For each file printed, confirm it either calls `lint` without a root or uses a design whose flow rows already open with a backticked page name from its own render.json fixture. If one does not, stop and report it instead of editing that test (it belongs to no task here).

2. Write the failing tests. In `tests/plantasks-flow-budget.test.js`, append after the last test (the `ledger.js lint prints the unclaimed budget` one):

   ```js
   // design-2.md §3 (task-20261125T080438): a flow's `entry screen` cell opens
   // with a backticked `.fankeel/render.json` page name, or `new:<name>` for a
   // page a task of this plan registers. No render.json, no check.
   const PAGES = ['home', 'f-board', 'f-gate', 'work-gate', 'files', 'settings', 'review'];

   const flowDesign = (entry) => ['# A design', '', '## Use', '', FLOW_TABLE[0], FLOW_TABLE[1],
     '| F1 | guest | answer the gate | 1 | ' + entry + ' | gate | rows | the gate shows |', ''].join('\n');

   const project = (names) => {
     const dir = tmp('fankeel-entry-');
     fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
     fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'),
       JSON.stringify({ pages: names.map((name) => ({ name, url: 'http://127.0.0.1:1/' + name })) }));
     return dir;
   };

   const entryLines = (out) => out.filter((l) => / entry screen /.test(l));

   test('an entry cell opening with a registered page name lints nothing', () => {
     const dir = project(PAGES);
     assert.deepEqual(entryLines(plantasks.lint(plan(task(1)), flowDesign('`f-gate` 站台 gate 頁'), dir)), []);
     assert.deepEqual(plantasks.lint(plan(task(1)), flowDesign('`f-gate` 站台 gate 頁'), dir).filter((l) => /^flow F1/.test(l)), []);
   });

   test('free text in the entry cell lints one line naming the flow, the text and the pages to choose from', () => {
     const dir = project(PAGES);
     const out = entryLines(plantasks.lint(plan(task(1)), flowDesign('站台 gate 頁'), dir));
     assert.equal(out.length, 1, out.join('\n'));
     assert.match(out[0], /^flow F1 \(answer the gate\): entry screen "站台 gate 頁" is not a page in \.fankeel\/render\.json/);
     assert.match(out[0], /open the cell with a backticked page name \(`[^`]+`(, `[^`]+`){4}, … 2 more\) or `new:<name>`$/);
   });

   test('a backticked name that is not registered offers the closest page first', () => {
     const dir = project(PAGES);
     const out = entryLines(plantasks.lint(plan(task(1)), flowDesign('`work-gat` 站台 gate 頁'), dir));
     assert.equal(out.length, 1, out.join('\n'));
     assert.match(out[0], /^flow F1 \(answer the gate\): entry screen `work-gat` is not a page in \.fankeel\/render\.json — open the cell with a backticked page name \(`work-gate`, /);
   });

   test('an empty entry cell, or one past 40 characters, is shown as found', () => {
     const dir = project(['home']);
     const empty = entryLines(plantasks.lint(plan(task(1)), flowDesign(''), dir));
     assert.match(empty[0], /^flow F1 \(answer the gate\): entry screen \(empty\) is not a page in \.fankeel\/render\.json — open the cell with a backticked page name \(`home`\) or `new:<name>`$/);
     const long = entryLines(plantasks.lint(plan(task(1)), flowDesign('x'.repeat(50)), dir));
     assert.match(long[0], new RegExp('entry screen "' + 'x'.repeat(40) + '…" is not'));
   });

   test('new:<name> passes only when a task modifies .fankeel/render.json', () => {
     const dir = project(PAGES);
     const design = flowDesign('`new:pane-todo` Pane TODO 分頁');
     const out = entryLines(plantasks.lint(plan(task(1)), design, dir));
     assert.deepEqual(out, ['flow F1 (answer the gate): entry screen `new:pane-todo` is a new page, and no task has `Modify: .fankeel/render.json` to register `pane-todo`']);
     const registering = task(2, { flows: null }).replace('- Modify: `lib/s2.js`', '- Modify: `lib/s2.js`\n- Modify: `.fankeel/render.json`');
     assert.deepEqual(entryLines(plantasks.lint(plan(task(1), registering), design, dir)), []);
   });

   test('a project without .fankeel/render.json, a bad one, or a lint with no root checks no entry', () => {
     const bare = tmp('fankeel-entry-bare-');
     assert.deepEqual(entryLines(plantasks.lint(plan(task(1)), flowDesign('站台 gate 頁'), bare)), []);
     assert.deepEqual(entryLines(plantasks.lint(plan(task(1)), flowDesign('站台 gate 頁'))), []);
     const broken = tmp('fankeel-entry-broken-');
     fs.mkdirSync(path.join(broken, '.fankeel'), { recursive: true });
     fs.writeFileSync(path.join(broken, '.fankeel', 'render.json'), '{ not json');
     assert.deepEqual(entryLines(plantasks.lint(plan(task(1)), flowDesign('站台 gate 頁'), broken)), []);
   });

   test('flowRows keeps the entry cell', () => {
     assert.deepEqual(plantasks.flowRows(flowDesign('`f-gate` 站台 gate 頁')), [{ id: 'F1', task: 'answer the gate', entry: '`f-gate` 站台 gate 頁' }]);
   });

   test('ledger.js lint prints the entry line and exits non-zero', () => {
     const dir = project(PAGES);
     fs.writeFileSync(path.join(dir, 'design.md'), flowDesign('站台 gate 頁'));
     const file = path.join(dir, 'plan.md');
     fs.writeFileSync(file, plan(task(1)));
     let out = '';
     let code = 0;
     try {
       out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', file, 'lint'], { encoding: 'utf8' });
     } catch (e) {
       out = String(e.stdout || '');
       code = e.status;
     }
     assert.equal(code, 1);
     assert.match(out, /flow F1 \(answer the gate\): entry screen "站台 gate 頁" is not a page in \.fankeel\/render\.json/);
   });
   ```

3. Run it and watch it fail:

   ```sh
   cd F:/ymlab/fankeel && node --test tests/plantasks-flow-budget.test.js
   ```

   Expected: the eight new tests fail (`flowRows` is not exported; no line contains ` entry screen `), except the first (`registered page name lints nothing`) and `a project without .fankeel/render.json…`, which pass already; the ten existing tests pass.

4. Write the implementation. In `lib/plantasks.js`, replace the comment and body of `flowRows` (:698-722) with:

   ```js
   // design.md's flow table: each body row's first cell is the flow's number,
   // its third the most frequent task and its fifth the entry screen. A design
   // with no such table has no flows, and lint asks nothing of the plan's
   // `**Flows:**` lines.
   function flowRows(designText) {
       const out = [];
       let inTable = false;
       let fenceLen = 0;
       for (const raw of String(designText || '').split(/\r?\n/)) {
           const line = raw.trim();
           const f = /^`{3,}/.exec(line);
           if (f) {
               if (fenceLen === 0) fenceLen = f[0].length;
               else if (f[0].length >= fenceLen) fenceLen = 0;
               continue;
           }
           if (fenceLen) continue;
           if (FLOW_HEAD.test(line)) { inTable = true; continue; }
           if (!line.startsWith('|')) { inTable = false; continue; }
           if (!inTable || /^\|\s*:?-{2,}/.test(line)) continue;
           const cells = line.split('|').slice(1, -1).map((c) => c.trim());
           const id = (cells[0] || '').replace(/`/g, '').toUpperCase();
           if (/^F\d+$/.test(id)) out.push({ id, task: cells[2] || '', entry: cells[4] || '' });
       }
       return out;
   }

   // `<root>/.fankeel/render.json`'s page names in file order, or null when
   // there is no root, no file, or a file that does not parse into a `pages`
   // array — then the entry check is skipped. lib/shots.js `parseTargets` is
   // the loader that refuses a bad file; this only needs the names.
   function pageNames(root) {
       if (!root) return null;
       let text;
       try { text = fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'); } catch (e) { return null; }
       let pages;
       try { pages = JSON.parse(text).pages; } catch (e) { return null; }
       if (!Array.isArray(pages)) return null;
       return pages.map((p) => String((p && p.name) || '')).filter(Boolean);
   }

   // Levenshtein distance, only to order the page names a finding offers.
   function distance(a, b) {
       const row = Array.from({ length: b.length + 1 }, (_, j) => j);
       for (let i = 1; i <= a.length; i++) {
           let prev = row[0];
           row[0] = i;
           for (let j = 1; j <= b.length; j++) {
               const cur = row[j];
               row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
               prev = cur;
           }
       }
       return row[b.length];
   }

   // How many registered page names a finding offers, closest first.
   const ENTRY_OFFER = 5;
   const ENTRY_SHOWN = 40;

   // A flow's `entry screen` cell opens with a backticked render.json page
   // name — `` `f-board` 站台 gate 頁 `` — or `` `new:<name>` `` for a page a
   // task of this plan registers by modifying `.fankeel/render.json`
   // (design-2.md §3, task-20261125T080438; judgement
   // 2026-11-25-flow-entry-route-pane-survey). One line per flow that does not.
   function entryFindings(flows, tasks, root) {
       const names = pageNames(root);
       if (!names) return [];
       const registers = tasks.some((t) => t.modify.map(barePath).includes('.fankeel/render.json'));
       const out = [];
       for (const f of flows) {
           const head = /^`([^`]+)`/.exec(f.entry);
           const name = head ? head[1].trim() : '';
           const where = 'flow ' + f.id + ' (' + f.task + '): entry screen ';
           const fresh = /^new:(\S+)$/.exec(name);
           if (fresh) {
               if (!registers) out.push(where + '`' + name + '` is a new page, and no task has `Modify: .fankeel/render.json` to register `' + fresh[1] + '`');
               continue;
           }
           if (head && names.includes(name)) continue;
           const seen = head ? '`' + name + '`'
               : f.entry ? '"' + (f.entry.length > ENTRY_SHOWN ? f.entry.slice(0, ENTRY_SHOWN) + '…' : f.entry) + '"'
                   : '(empty)';
           const probe = (head ? name : f.entry).toLowerCase();
           const offer = names
               .map((n, i) => ({ n, i, d: distance(probe, n.toLowerCase()) }))
               .sort((a, b) => a.d - b.d || a.i - b.i)
               .slice(0, ENTRY_OFFER)
               .map((x) => '`' + x.n + '`');
           const more = names.length > ENTRY_OFFER ? ', … ' + (names.length - ENTRY_OFFER) + ' more' : '';
           out.push(where + seen + ' is not a page in .fankeel/render.json — open the cell with a backticked page name (' + offer.join(', ') + more + ') or `new:<name>`');
       }
       return out;
   }
   ```

   In `lib/plantasks.js`, in `lint`, right after the loop that pushes `'flow ' + f.id + ' (' + f.task + '): no task claims it'` (:878-880), add:

   ```js
       // Where each flow starts has to be a page a program can open, not a
       // sentence the render reviewer interprets (design-2.md §3).
       out.push(...entryFindings(flows, tasks, root));
   ```

   In `lib/plantasks.js`, in the `module.exports` line (:904), add `flowRows` after `flowsClaimed`:

   ```js
   module.exports = { parsePlan, parseTasks, deletesOf, conflict, groups, ready, proseConflicts, surfaces, missingInterfaces, fences, lint, filedPaths, requireConflicts, readSize, workflowScript, isName, situationOf, flowsClaimed, flowRows, EXEMPT, barePath, REVIEWER_MODEL, READ_CAP, FILE_CAP };
   ```

5. Run it and watch it pass:

   ```sh
   cd F:/ymlab/fankeel && node --test tests/plantasks-flow-budget.test.js
   ```

   Expected: every test passes, the ten existing ones unchanged (they call `lint` with no root, and the CLI one's tmp directory has no render.json).

6. Write the skill sentences. In `skills/fankeel-design/SKILL.md`, after the line ending `` `stuck: F<n> <step> — <what it saw>`. `` (:101) and before `Per screen,` (:102), insert this line:

   ```md
   The `entry screen` cell opens with the backticked `name` of a `.fankeel/render.json` page — `` `f-board` 站台 gate 頁 `` — or `` `new:<name>` `` for a page the plan registers; where the project has a render.json, `ledger.js lint` names any other row with the pages to choose from.
   ```

   Next, the plan skill.

   The paragraph is the one opening `A task that draws or changes a screen also carries`.

   In `skills/fankeel-plan/SKILL.md`, replace the two lines ending the `**Flows:**` paragraph (:258-259):

   ```md
   `ledger.js lint` prints `flow F3 (<most frequent task>): no task claims it`
   for every row no task claims. Where the project has `.fankeel/render.json`,
   it also prints ``flow F3 (<most frequent task>): entry screen <what it found> is not a page in .fankeel/render.json — open the cell with a backticked page name (<up to five, closest first>) or `new:<name>` ``
   for a row whose `entry screen` does not open with a registered page name, and
   ``flow F3 (…): entry screen `new:<name>` is a new page, and no task has `Modify: .fankeel/render.json` to register `<name>` ``
   when no task adds that page; a project without render.json is not checked.
   ```

   Then run the tests that pin those two skill files' text:

   ```sh
   cd F:/ymlab/fankeel && node --test tests/design-user-map.test.js tests/render-walk.test.js tests/plan-flows.test.js
   ```

   Expected: all pass.

7. Commit:

   ```sh
   cd F:/ymlab/fankeel && git add lib/plantasks.js tests/plantasks-flow-budget.test.js skills/fankeel-design/SKILL.md skills/fankeel-plan/SKILL.md && git commit -m "feat: plan lint checks the flow entry screen names a render.json page"
   ```

## Coverage

| promise | task |
|---|---|
| §3 `entry screen` 必須以反引號包住的 render.json `pages[].name` 或 `new:<name>` 開頭 | Task 1 |
| §3 `new:<name>` 要有一個 plan task 的 `Modify:` 是 `.fankeel/render.json` | Task 1 |
| §3 專案沒有 `.fankeel/render.json` 時不查 | Task 1 |
| lib/plantasks.js — flowRows 留下 entry 欄；lint 檢查入口是 render.json 頁名或 `new:<name>` | Task 1 |
| tests/plantasks-flow-budget.test.js — 入口三條測試（已登記、new:、自由文字被擋） | Task 1 |
| proves it done: 入口寫「站台 gate 頁」的流程表，lint 點名 F1 | Task 1 |
| Q4. 流程表的入口沒寫成已登記的頁名時，lint 怎麼告訴我是哪一條、該怎麼改？ | Task 1 |
| hooks/pane-gate.ts, hooks/pane-status.ts, hooks/pane-svg.ts, hooks/pane.ts, tests/pane-survey.test.js | struck — groups A1 and A2 (index rows), not this group |
