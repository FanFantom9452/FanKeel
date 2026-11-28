---
status: design-intent
task: task-20261127T225042
last_verified: 2026-11-28
---

# PM station — C thread Implementation Plan

**Goal:** `lib/thread.js` builds one task's requirement thread (R → tasks → commits → evidence) from disk on read, and a git-free `summaryOf` for the task table.
**Architecture:** One pure-read module. `sourcesOf` (internal) walks `.fankeel/build/task-<stamp>/` to the newest plan and design reports, the plan file (or every group plan of a split index), its `**Spec:**`, each plan's ledger; `summaryOf` counts from those alone; `threadOf` adds `git log` over the ledger ranges and the evidence tables under the plan's build directory. Nothing is written and nothing is cached.
**Tech Stack:** Node >= 22.13 built-ins only (`node:fs`, `node:path`, `node:child_process`); `git log` with `%(trailers:key=…,valueonly,separator=…)`; `node --test`.
**Spec:** [2026-11-28-pm-station-design.md](2026-11-28-pm-station-design.md)
**Planned at:** 631993576

## Global Constraints

- Node `>=22.13` (package.json `engines`); package.json declares no dependencies — use only `node:` built-ins.
- `lib/` is pure logic: nothing in `lib/` requires `scripts/` or `hooks/` (CONTRIBUTING.md:20).
- Every exported name needs an importer, and a new file must be staged (`git add`) before `tests/source.test.js` sees it (CONTRIBUTING.md:24). `lib/thread.js` exports exactly `threadOf` and `summaryOf`; both are imported by `tests/thread.test.js` (and later by group D).
- `lib/*.js`: `'use strict';`, 4-space indent. `tests/*.test.js`: 2-space indent, `node:test` + `node:assert/strict`, scratch dirs only from `tests/tmp.js`, git repos only from `tests/helpers/repo.js` (`init(dir, { commit: true })`, `git(dir, args)`).
- Ledger file is `.fankeel/build/<plan basename>/progress.md` (lib/ledger.js:51-54); its range shape is `[0-9a-f]{7,40}\.\.[0-9a-f]{7,40}` (lib/ledger.js:34); read lines with `ledger.completions` and `ledger.fixes` (lib/ledger.js:84-90), never a new regex.
- A task's handoff directory is `.fankeel/build/task-<stamp>` (lib/handoff.js:85-91); a stage's n-th lap is `<stage>-<n>.md`, the first `<stage>.md` (lib/handoff.js:155).
- The plan report's head line is `^(\S+\.md) — (\d+) tasks?` (lib/gatereport.js:31), read as `parseReport('plan', text).planPath`; the design report's `spec:` key is `parseReport('design', text).spec` (lib/gatereport.js:42).
- A split plan is recognised by `isIndex` and its groups read by `parseIndex(text).groups[].plan`, relative to the index (lib/planindex.js:107-146).
- Verify's evidence files live under `.fankeel/build/<plan>/` (skills/fankeel-verify/SKILL.md:230); group B's table header is exactly `| R | 主張 | 證據 |`, the `R` cell `R1`, `R1, R3` or `-` (index 共用介面).
- From group A, exactly as the index's 共用介面 states: `reqsOf(specText) → [{ id, text, section, struck }]`, `coverageOf(planText) → [{ id | null, promise, task | null, struck | null }]`, `coversOf(taskBody) → string[]`, all in `lib/plantasks.js`. From group B: the trailer `Fankeel-Req: R1,R3` and `node scripts/commit.js <file> --req R1,R3`.
- The shape `threadOf` returns is fixed by the index: `{ stamp, state: 'ok' | 'before-design' | 'no-ids' | 'legacy', reqs: [{ id, text, components, tasks: [{ n, name, why }], commits: [{ sha, subject, why, files }], evidence: [{ claim, proof }], gaps, more: { commits, evidence } }] }`, at most 20 commits and 20 evidence per req. `summaryOf → { planDone, planTotal, gaps } | null`, no git.
- User-facing strings produced here, exactly as the spec writes them: `spec 沒有 R 編號`, `未列檔案`. The other two (「design 站之後才有需求線」, 「舊格式，沒有需求線」) are drawn by group E from `state`.
- An implementer runs only `node --test tests/thread.test.js`; the parent runs `node scripts/suite.js --fast` before committing the group.

## Risks

- Group A's `reqsOf` / `coverageOf` / `coversOf` not exported, or `text` carrying the `R<n>` prefix — Task 1 — first step greps `module.exports` in `lib/plantasks.js` for the three names; the tests assert `text` with `assert.match`, not equality.
- Group B's trailer spelled other than `Fankeel-Req: R1,R3` — Task 2 — first step greps `Fankeel-Req` in `scripts/commit.js` and copies its exact spelling into the test's commit helper.
- B names no evidence file — Task 2 — every `*.md` under the plan's build directory except `progress.md` is scanned and only tables headed `| R | 主張 | 證據 |` are read, so the file name does not matter.
- A commit touching hundreds of files or a large bundle — Task 2 — `git log -U0` runs with a 64 MB `maxBuffer` and each commit keeps at most 20 `path:line` entries, so the thread stays inside group D's 50 KB budget.
- Split plans number tasks from 1 in every group — Task 2 — a task's `name` is prefixed `<group>: ` when it comes from an index (see notes file).
- A stamp from a URL reaching `path.join` — Task 1 — `STAMP` admits only `\d{8}T\d{6}` plus `[0-9A-Za-z-]`; anything else reads as `legacy`.

## Task 1: sources and summaryOf

Reads one task's plan, spec and ledgers off disk and counts plan completion and Coverage gaps without git.

**Covers:** R7

**Components:** none

**Files:**
- Modify: `lib/thread.js` — new: `sourcesOf` (internal), `summaryOf`
- Read: `lib/plantasks.js` — `parsePlan`, `reqsOf`, `coverageOf` (group A)
- Read: `lib/planindex.js` — `isIndex`, `parseIndex`
- Read: `lib/gatereport.js` — `parseReport`
- Read: `lib/ledger.js` — `ledgerPath`, `completions`, `fixes`
- Read: `lib/handoff.js` — lap naming of handoff files (lines 85-91, 148-156)
- Read: `tests/tmp.js` — scratch directories
- Test: `tests/thread.test.js`
- Test: `tests/fixtures/thread/spec.md`
- Test: `tests/fixtures/thread/plan.md`
- Test: `tests/fixtures/thread/index.md`
- Test: `tests/fixtures/thread/legacy-plan.md`
- Test: `tests/fixtures/thread/nor-spec.md`
- Test: `tests/fixtures/thread/design-handoff.md`
- Test: `tests/fixtures/thread/plan-handoff.md`

**Interfaces:**
- Consumes: `reqsOf(specText) → [{ id, text, section, struck }]`, `coverageOf(planText) → [{ id, promise, task, struck }]` from `lib/plantasks.js` (group A); `parsePlan`, `isIndex`, `parseIndex`, `parseReport`, `ledgerPath`, `completions`, `fixes` as they are today.
- Produces: `summaryOf(root: string, stamp: string) → { planDone: number, planTotal: number, gaps: number } | null`; internal to `lib/thread.js`, for Task 2: `sourcesOf(root, stamp) → { state: 'ok' | 'before-design' | 'no-ids' | 'legacy', spec: string | null, reqs: [...reqsOf], plans: [{ file, group, text, tasks, coverage, done, fixes }] }`, `readText(file) → string | null`.

**Dispatch:** implementer, opus — architectural task: the profile's floor is opus.

### Steps

1. Check group A landed:

   ```
   node -e "const p=require('./lib/plantasks.js');console.log(['reqsOf','coverageOf','coversOf'].map(n=>n+':'+typeof p[n]).join(' '))"
   ```

   Every name must print `function`. If one does not, stop and report it: group A is not built.

2. Write the fixtures. Create `tests/fixtures/thread/spec.md`:

   ```md
   ---
   status: design-intent
   ---

   # Demo

   ## 1. Retry

   - R1 推播失敗要重試三次
   - R2 重試之間等一秒
   - ~~R3 失敗寫進日誌~~ — 併入 R1

   ## 2. Report

   - R4 每天寄一封摘要
   ```

   Create `tests/fixtures/thread/plan.md`:

   ```md
   # Demo Implementation Plan

   **Spec:** demo-design.md

   ## Task 1: retry loop

   Retries a failed push three times, a second apart.

   **Covers:** R1, R2

   **Files:**
   - Modify: `lib/push.js`
   - Test: `tests/push.test.js`

   ## Task 2: summary mail

   Sends the daily summary.

   **Covers:** R4

   **Files:**
   - Modify: `lib/mail.js`

   ## Task 3: docs

   **Covers:** R4

   ## Coverage

   | R | promise | task |
   |---|---|---|
   | R1 | 推播失敗要重試三次 | Task 1 |
   | R2 | 重試之間等一秒 | Task 1 |
   | R3 | 失敗寫進日誌 | struck — 併入 R1 |
   | R4 | 每天寄一封摘要 | Task 2 |
   ```

   Create `tests/fixtures/thread/index.md`:

   ```md
   # Demo — plan index

   **Spec:** demo-design.md

   | group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
   |---|---|---|---|---|---|---|
   | A demo | [demo.md](demo.md) | §1, §2 | `lib/push.js`, `lib/mail.js` | 100 | none | none |

   build order: A.
   ```

   Create `tests/fixtures/thread/legacy-plan.md`:

   ```md
   # Old Implementation Plan

   **Spec:** demo-design.md

   ## Task 1: old work

   **Files:**
   - Modify: `lib/old.js`

   ## Coverage

   | promise | task |
   |---|---|
   | 推播失敗要重試三次 | Task 1 |
   ```

   Create `tests/fixtures/thread/nor-spec.md`:

   ```md
   ---
   status: design-intent
   ---

   # Demo without ids

   ## 1. Retry

   - 推播失敗要重試三次
   ```

   Create `tests/fixtures/thread/design-handoff.md`:

   ```md
   Retry and a daily summary, one module each.

   spec: docs/plans/demo-design.md
   ```

   Create `tests/fixtures/thread/plan-handoff.md`:

   ```md
   docs/plans/demo.md — 3 tasks

   1. retry loop — lib/push.js, tests/push.test.js
   2. summary mail — lib/mail.js
   3. docs — none
   ```

3. Write the failing test. Create `tests/thread.test.js`:

   ```js
   'use strict';
   // lib/thread.js: one task's requirement thread, built from disk on read
   // (docs/90-agent/plans/2026-11-28-pm-station-design.md §2).

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const { summaryOf } = require('../lib/thread.js');
   const tmp = require('./tmp.js');

   const FIX = path.join(__dirname, 'fixtures', 'thread');
   const STAMP = '20260101T000000';
   const TASK_DIR = '.fankeel/build/task-' + STAMP;

   // Copies fixtures into place under a root: `{ to: from }`, `from` a fixture
   // name or `{ text }` written as given. A fresh root unless one is passed.
   function lay(map, dir) {
     const root = dir || tmp('fankeel-thread-');
     for (const [to, from] of Object.entries(map)) {
       const file = path.join(root, to);
       fs.mkdirSync(path.dirname(file), { recursive: true });
       fs.writeFileSync(file, typeof from === 'string' ? fs.readFileSync(path.join(FIX, from), 'utf8') : from.text);
     }
     return root;
   }

   // The demo task at plan: spec, plan, and both stage reports.
   const DEMO = {
     'docs/plans/demo-design.md': 'spec.md',
     'docs/plans/demo.md': 'plan.md',
     [TASK_DIR + '/design.md']: 'design-handoff.md',
     [TASK_DIR + '/plan.md']: 'plan-handoff.md',
   };

   const progress = (lines) => ({ text: ['# fankeel build ledger — plan: docs/plans/demo.md', ...lines, ''].join('\n') });
   const BOTH = ['Task 1: complete [aaaaaaa..bbbbbbb] — retry', 'Task 2: complete [bbbbbbb..ccccccc] — mail'];

   const listing = (root) => fs.readdirSync(root, { recursive: true }).map(String).sort();

   test('summaryOf counts done tasks and the Coverage rows whose task is not complete', () => {
     const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress([BOTH[0]]) });
     assert.deepEqual(summaryOf(root, STAMP), { planDone: 1, planTotal: 3, gaps: 1 });
   });

   test('summaryOf has no gap once every covered task is complete, and skips a struck row', () => {
     const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress(BOTH) });
     assert.deepEqual(summaryOf(root, STAMP), { planDone: 2, planTotal: 3, gaps: 0 });
   });

   test('summaryOf reads a split plan through its index, each group plan with its own ledger', () => {
     const root = lay({
       ...DEMO,
       'docs/plans/demo-index.md': 'index.md',
       [TASK_DIR + '/plan.md']: { text: 'docs/plans/demo-index.md — 3 tasks\n' },
       '.fankeel/build/demo/progress.md': progress(BOTH),
     });
     assert.deepEqual(summaryOf(root, STAMP), { planDone: 2, planTotal: 3, gaps: 0 });
   });

   test('summaryOf on an old two-column Coverage counts tasks and no gaps', () => {
     const root = lay({
       ...DEMO,
       'docs/plans/demo-design.md': 'nor-spec.md',
       'docs/plans/demo.md': 'legacy-plan.md',
       '.fankeel/build/demo/progress.md': progress(['Task 1: complete — landed before ranges']),
     });
     assert.deepEqual(summaryOf(root, STAMP), { planDone: 1, planTotal: 1, gaps: 0 });
   });

   test('summaryOf is null before a plan, for an unknown stamp and for a stamp that is not one', () => {
     const root = lay({ [TASK_DIR + '/survey.md']: { text: 'survey\n' } });
     assert.equal(summaryOf(root, STAMP), null);
     assert.equal(summaryOf(root, '20990101T000000'), null);
     assert.equal(summaryOf(root, '../../etc'), null);
   });

   test('summaryOf writes nothing', () => {
     const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress(BOTH) });
     const before = listing(root);
     summaryOf(root, STAMP);
     assert.deepEqual(listing(root), before);
   });
   ```

4. Run it and watch it fail:

   ```
   node --test tests/thread.test.js
   ```

   Expected: `Cannot find module '../lib/thread.js'`.

5. Write the implementation. Create `lib/thread.js`:

   ```js
   'use strict';

   // One task's requirement thread, built on read
   // (docs/90-agent/plans/2026-11-28-pm-station-design.md §2): the spec's `R`
   // bullets, the plan's Coverage rows and `**Covers:**` lines, the ledger's
   // ranges, the `Fankeel-Req` trailers `git log` finds inside them, and the
   // verifier's evidence tables. It writes nothing and keeps no cache file.
   // `summaryOf` is the half the task table needs on every row: the ledger and
   // the Coverage rows, no git.

   const fs = require('node:fs');
   const path = require('node:path');
   const plantasks = require('./plantasks.js');
   const { isIndex, parseIndex } = require('./planindex.js');
   const { parseReport } = require('./gatereport.js');
   const ledger = require('./ledger.js');

   // `task-<stamp>` as lib/handoff.js `dirFor` names it, with the same-second
   // suffix it may carry, and nothing that could step out of `.fankeel/build/`.
   const STAMP = /^\d{8}T\d{6}[0-9A-Za-z-]*$/;

   function readText(file) {
       try {
           return fs.readFileSync(file, 'utf8');
       } catch (e) {
           return null;
       }
   }

   // The newest lap of a stage's report in the task's handoff directory:
   // `plan.md` is lap 1, `plan-2.md` lap 2 (lib/handoff.js `fileFor`).
   function handoffOf(dir, stage) {
       const re = new RegExp('^' + stage + '(?:-(\\d+))?\\.md$');
       let names;
       try {
           names = fs.readdirSync(dir);
       } catch (e) {
           return null;
       }
       let best = null;
       let lap = 0;
       for (const name of names) {
           const m = re.exec(name);
           const n = m ? Number(m[1] || 1) : 0;
           if (n > lap) { lap = n; best = name; }
       }
       return best ? readText(path.join(dir, best)) : null;
   }

   // The `**Spec:**` line, a markdown link or a bare path, relative to the
   // plan's own directory, as `ledger.js lint` reads it.
   function specOf(text, file) {
       const m = /^\*\*Spec:\*\*\s*(.+)$/m.exec(String(text || ''));
       if (!m) return null;
       const link = /\]\(([^)]+)\)/.exec(m[1]);
       const bare = link ? link[1] : m[1].replace(/`/g, ' ').trim().split(/\s+/)[0];
       return bare ? path.resolve(path.dirname(file), bare) : null;
   }

   // A plan file, or every group plan a split index lists, each with its own
   // ledger: `ledgerPath` keys on the plan's basename.
   function plansOf(root, file) {
       const text = readText(file);
       if (text === null) return [];
       const listed = isIndex(text)
           ? parseIndex(text).groups.map((g) => ({ file: path.resolve(path.dirname(file), g.plan), group: g.group }))
           : [{ file, group: '' }];
       const out = [];
       for (const p of listed) {
           const body = p.file === file ? text : readText(p.file);
           if (body === null) continue;
           const ledgerText = readText(ledger.ledgerPath(root, p.file)) || '';
           out.push({
               file: p.file,
               group: p.group,
               text: body,
               tasks: plantasks.parsePlan(body).tasks,
               coverage: plantasks.coverageOf(body),
               done: ledger.completions(ledgerText),
               fixes: ledger.fixes(ledgerText),
           });
       }
       return out;
   }

   // Everything the thread is read from. `before-design`: neither a design
   // nor a plan report yet. `legacy`: no handoff directory; a plan whose
   // Coverage rows all carry no id; or a spec with no `R` bullet and no
   // id-carrying Coverage row (no plan, no Coverage table, or old rows) — a task
   // finished before ids. `no-ids`: a spec with no `R` bullet while the
   // plan's Coverage rows do carry ids.
   function sourcesOf(root, stamp) {
       const none = { state: 'legacy', spec: null, reqs: [], plans: [] };
       if (!STAMP.test(String(stamp || ''))) return none;
       const dir = path.join(root, '.fankeel', 'build', 'task-' + stamp);
       if (!fs.existsSync(dir)) return none;
       const planReport = handoffOf(dir, 'plan');
       const designReport = handoffOf(dir, 'design');
       const named = planReport ? parseReport('plan', planReport).planPath : null;
       const plans = named ? plansOf(root, path.resolve(root, named)) : [];
       if (!plans.length && designReport === null) return { ...none, state: 'before-design' };
       let spec = plans.map((p) => specOf(p.text, p.file)).find(Boolean) || null;
       if (!spec && designReport !== null) {
           const said = /\S+\.md/.exec(parseReport('design', designReport).spec || '');
           if (said) spec = path.resolve(root, said[0].replace(/`/g, ''));
       }
       const reqs = spec ? plantasks.reqsOf(readText(spec) || '') : [];
       const rows = plans.flatMap((p) => p.coverage);
       const idRows = rows.some((r) => r.id !== null);
       if (rows.length && !idRows) return { state: 'legacy', spec, reqs, plans };
       if (!reqs.length) return { state: idRows ? 'no-ids' : 'legacy', spec, reqs, plans };
       return { state: 'ok', spec, reqs, plans };
   }

   // The task table's n/m and 缺 n, without git: tasks the ledger marks
   // complete over tasks the plan has, and the id-carrying, unstruck Coverage
   // rows whose task is missing or not complete. Null before there is a plan.
   function summaryOf(root, stamp) {
       const src = sourcesOf(root, stamp);
       if (!src.plans.length) return null;
       let planDone = 0;
       let planTotal = 0;
       let gaps = 0;
       for (const p of src.plans) {
           const ns = new Set(p.tasks.map((t) => t.n));
           const done = new Set(p.done.map((c) => c.n).filter((n) => ns.has(n)));
           planTotal += ns.size;
           planDone += done.size;
           for (const r of p.coverage) {
               if (r.id === null || r.struck) continue;
               if (r.task === null || !done.has(r.task)) gaps += 1;
           }
       }
       return { planDone, planTotal, gaps };
   }

   module.exports = { summaryOf };
   ```

6. Run it and watch it pass:

   ```
   node --test tests/thread.test.js
   ```

   Expected: 6 tests, 0 failures.

7. Commit. Write `.fankeel/build/task-20261127T225042/scratch/commit-c1.md`:

   ```text
   lib/thread.js
   tests/thread.test.js
   tests/fixtures/thread/spec.md
   tests/fixtures/thread/plan.md
   tests/fixtures/thread/index.md
   tests/fixtures/thread/legacy-plan.md
   tests/fixtures/thread/nor-spec.md
   tests/fixtures/thread/design-handoff.md
   tests/fixtures/thread/plan-handoff.md

   thread: read a task's plan, spec and ledgers; summaryOf without git
   ```

   then:

   ```
   git add lib/thread.js tests/thread.test.js tests/fixtures/thread
   node scripts/commit.js .fankeel/build/task-20261127T225042/scratch/commit-c1.md --req R7
   ```

## Task 2: threadOf

Follows each spec `R` to its plan tasks, the commits inside those tasks' ledger ranges, and the evidence rows naming it, with the component tags, the caps and the three no-thread states.

**Covers:** R7, R8, R9, R10

**Components:** none

**Files:**
- Modify: `lib/thread.js` — add `threadOf` and its helpers; exports become `{ threadOf, summaryOf }`
- Read: `lib/plantasks.js` — `coversOf`, `barePath` (group A, existing)
- Read: `lib/ledger.js` — `ledgerPath`
- Read: `scripts/commit.js` — the exact `Fankeel-Req` trailer spelling (group B)
- Read: `tests/helpers/repo.js` — `init`, `git`
- Test: `tests/thread.test.js`
- Test: `tests/fixtures/thread/evidence.md`

**Interfaces:**
- Consumes: `sourcesOf(root, stamp)` and `readText(file)` from Task 1 (same file); `coversOf(taskBody) → string[]` from `lib/plantasks.js` (group A); the trailer `Fankeel-Req: R1,R3` (group B).
- Produces: `threadOf(root: string, stamp: string) → { stamp, state: 'ok' | 'before-design' | 'no-ids' | 'legacy', reqs: [{ id: string, text: string, components: string[], tasks: [{ n: number, name: string, why: string }], commits: [{ sha: string, subject: string, why: string, files: string[] }], evidence: [{ claim: string, proof: string }], gaps: ('task' | 'commit' | 'evidence')[], more: { commits: number, evidence: number } }] }` — the index's shape; `module.exports = { threadOf, summaryOf }`.

**Dispatch:** implementer, opus — architectural task: the profile's floor is opus.

### Steps

1. Check group B's trailer:

   ```
   node -e "const s=require('fs').readFileSync('scripts/commit.js','utf8');console.log((s.match(/Fankeel-Req[^'\"\n]*/g)||['missing']).join(' | '))"
   ```

   It must show `Fankeel-Req: `. If it is missing, stop and report it: group B is not built. If it is spelled differently, use that spelling in the test's `commit` helper below.

2. Write the evidence fixture. Create `tests/fixtures/thread/evidence.md`:

   ```md
   # Evidence — task 1

   | R | 主張 | 證據 |
   |---|---|---|
   | R1, R2 | retry waits a second | tests/push.test.js:12 passes |
   | - | suite green | npm test exit 0 |
   ```

3. Write the failing tests. In `tests/thread.test.js`, replace the line `const { summaryOf } = require('../lib/thread.js');` with:

   ```js
   const { summaryOf, threadOf } = require('../lib/thread.js');
   const repos = require('./helpers/repo.js');
   ```

   Then append to the end of `tests/thread.test.js`:

   ```js
   // The demo task built and committed: Task 1 as two commits, the first naming
   // R1 in its trailer and the second naming none, Task 2 as one naming R4.
   function built(extra) {
     const root = lay({ ...DEMO, ...(extra || {}) });
     repos.init(root, { commit: true });
     const commit = (file, subject, req) => {
       fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
       fs.writeFileSync(path.join(root, file), subject + '\n');
       repos.git(root, ['add', file]);
       const trailers = 'Fankeel-Task: task-' + STAMP + (req ? '\nFankeel-Req: ' + req : '');
       repos.git(root, ['commit', '-q', '-m', subject, '-m', trailers]);
       return repos.git(root, ['rev-parse', 'HEAD']);
     };
     const base = repos.git(root, ['rev-parse', 'HEAD']);
     const c1 = commit('lib/push.js', 'push: retry three times', 'R1');
     const c2 = commit('tests/push.test.js', 'push: test the wait', null);
     const c3 = commit('lib/mail.js', 'mail: daily summary', 'R4');
     lay({
       '.fankeel/build/demo/progress.md': progress([`Task 1: complete [${base}..${c2}] — retry`, `Task 2: complete [${c2}..${c3}] — mail`]),
       '.fankeel/build/demo/evidence-task-1.md': 'evidence.md',
     }, root);
     return { root, base, c1, c2, c3, commit };
   }

   const WHY1 = 'Retries a failed push three times, a second apart.';
   const ALL = ['task', 'commit', 'evidence'];

   test('threadOf follows each R to its tasks, commits and evidence', () => {
     const { root, c1, c2, c3 } = built();
     const t = threadOf(root, STAMP);
     assert.equal(t.stamp, STAMP);
     assert.equal(t.state, 'ok');
     assert.deepEqual(t.reqs.map((r) => r.id), ['R1', 'R2', 'R4']);
     const [r1, r2, r4] = t.reqs;
     assert.match(r1.text, /推播失敗要重試三次/);
     assert.deepEqual(r1.tasks, [{ n: 1, name: 'retry loop', why: WHY1 }]);
     assert.deepEqual(r1.components, ['lib/', 'tests/']);
     assert.deepEqual(r1.commits.map((c) => c.sha), [c1, c2]);
     assert.deepEqual(r1.commits[0], { sha: c1, subject: 'push: retry three times', why: WHY1, files: ['lib/push.js:1'] });
     assert.deepEqual(r2.commits.map((c) => c.sha), [c2]);
     assert.deepEqual(r1.evidence, [{ claim: 'retry waits a second', proof: 'tests/push.test.js:12 passes' }]);
     assert.deepEqual(r2.evidence, r1.evidence);
     assert.deepEqual(r1.gaps, []);
     assert.deepEqual(r4.tasks, [{ n: 2, name: 'summary mail', why: 'Sends the daily summary.' }, { n: 3, name: 'docs', why: 'docs' }]);
     assert.deepEqual(r4.components, ['lib/', '未列檔案']);
     assert.deepEqual(r4.commits.map((c) => c.sha), [c3]);
     assert.deepEqual(r4.gaps, ['evidence']);
     assert.deepEqual(r4.more, { commits: 0, evidence: 0 });
   });

   test('threadOf keeps 20 commits and 20 evidence rows per R and counts the rest', () => {
     const { root, base, commit } = built();
     let head = null;
     for (let i = 0; i < 25; i++) head = commit('lib/push.js', 'push: step ' + i, 'R2');
     const rows = Array.from({ length: 23 }, (_, i) => `| R2 | claim ${i} | proof ${i} |`);
     lay({
       '.fankeel/build/demo/progress.md': progress([`Task 1: complete [${base}..${head}] — retry`]),
       '.fankeel/build/demo/evidence-task-1.md': { text: ['| R | 主張 | 證據 |', '|---|---|---|', ...rows, ''].join('\n') },
     }, root);
     const r2 = threadOf(root, STAMP).reqs.find((r) => r.id === 'R2');
     assert.equal(r2.commits.length, 20);
     assert.equal(r2.evidence.length, 20);
     assert.deepEqual(r2.more, { commits: 6, evidence: 3 });
   });

   test('a range git cannot read gives no commits rather than an error', () => {
     const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress([BOTH[0]]) });
     const r1 = threadOf(root, STAMP).reqs[0];
     assert.deepEqual(r1.commits, []);
     assert.deepEqual(r1.gaps, ['commit', 'evidence']);
   });

   test('threadOf names the state when there is no thread to follow', () => {
     const early = lay({ [TASK_DIR + '/survey.md']: { text: 'survey\n' } });
     assert.deepEqual(threadOf(early, STAMP), { stamp: STAMP, state: 'before-design', reqs: [] });
     assert.deepEqual(threadOf(early, '20990101T000000'), { stamp: '20990101T000000', state: 'legacy', reqs: [] });
     const old = lay({ ...DEMO, 'docs/plans/demo-design.md': 'nor-spec.md', 'docs/plans/demo.md': 'legacy-plan.md' });
     assert.deepEqual(threadOf(old, STAMP), { stamp: STAMP, state: 'legacy', reqs: [] });
     const NO_COVERAGE = { text: '# Old Implementation Plan\n\n**Spec:** demo-design.md\n\n## Task 1: old work\n\n**Files:**\n- Modify: `lib/old.js`\n' };
     const bare = lay({ ...DEMO, 'docs/plans/demo-design.md': 'nor-spec.md', 'docs/plans/demo.md': NO_COVERAGE });
     assert.deepEqual(threadOf(bare, STAMP), { stamp: STAMP, state: 'legacy', reqs: [] });
     const designOnly = lay({ 'docs/plans/demo-design.md': 'nor-spec.md', [TASK_DIR + '/design.md']: 'design-handoff.md' });
     assert.deepEqual(threadOf(designOnly, STAMP), { stamp: STAMP, state: 'legacy', reqs: [] });
     const t = threadOf(lay({ ...DEMO, 'docs/plans/demo-design.md': 'nor-spec.md' }), STAMP);
     assert.equal(t.state, 'no-ids');
     assert.deepEqual(t.reqs, [{ id: '-', text: 'spec 沒有 R 編號', components: [], tasks: [], commits: [], evidence: [], gaps: ALL, more: { commits: 0, evidence: 0 } }]);
   });

   test('a task at design reads its spec off the design report, every hop missing', () => {
     const root = lay({ 'docs/plans/demo-design.md': 'spec.md', [TASK_DIR + '/design.md']: 'design-handoff.md' });
     const t = threadOf(root, STAMP);
     assert.equal(t.state, 'ok');
     assert.deepEqual(t.reqs.map((r) => [r.id, r.gaps]), [['R1', ALL], ['R2', ALL], ['R4', ALL]]);
   });

   test('a split plan names each task with its group', () => {
     const { root } = built({ 'docs/plans/demo-index.md': 'index.md', [TASK_DIR + '/plan.md']: { text: 'docs/plans/demo-index.md — 3 tasks\n' } });
     assert.equal(threadOf(root, STAMP).reqs[0].tasks[0].name, 'A: retry loop');
   });

   test('threadOf writes nothing', () => {
     const { root } = built();
     const before = listing(root);
     threadOf(root, STAMP);
     assert.deepEqual(listing(root), before);
   });
   ```

4. Run it and watch it fail:

   ```
   node --test tests/thread.test.js
   ```

   Expected: the six Task 1 tests pass; the new ones fail with `threadOf is not a function`.

5. Write the implementation. In `lib/thread.js`, below `const path = require('node:path');`, add:

   ```js
   const { execFileSync } = require('node:child_process');
   ```

   In `lib/thread.js`, replace `module.exports = { summaryOf };` with:

   ```js
   // At most this many commits and evidence rows per R (§2), then `more`
   // counts the rest; and at most this many `path:line` per commit, so one
   // commit touching a bundle cannot fill the panel's payload.
   const CAP = 20;
   const PATHS_CAP = 20;

   // A row with nothing found at any hop.
   const bare = (id, text) => ({ id, text, components: [], tasks: [], commits: [], evidence: [], gaps: ['task', 'commit', 'evidence'], more: { commits: 0, evidence: 0 } });

   // A component is the top directory a task's files sit in (§2): `lib/`,
   // `station-ui/`; a file at the top is itself, and a task listing no file
   // is 未列檔案.
   function componentsOf(task) {
       const files = [...task.modify, ...task.test, ...task.delete].map(plantasks.barePath);
       if (!files.length) return ['未列檔案'];
       const tops = files.map((f) => {
           const s = f.replace(/\\/g, '/').replace(/^(\.\/)+/, '');
           const i = s.indexOf('/');
           return i === -1 ? s : s.slice(0, i + 1);
       });
       return [...new Set(tops)];
   }

   // The plan task's purpose, shown as 為什麼: its first prose line outside a
   // fence — not a `**Key:**` line, a list item, a heading or a table — else its name.
   function purposeOf(task) {
       let fence = false;
       for (const raw of String(task.body || '').split(/\r?\n/).slice(1)) {
           const l = raw.trim();
           if (/^`{3,}/.test(l)) { fence = !fence; continue; }
           if (fence || !l || /^(\*\*|[-*#|>]|\d+\.\s)/.test(l)) continue;
           return l;
       }
       return task.name;
   }

   // One record per commit: sha, subject, the Fankeel-Req ids, then the -U0
   // patch, read for each file's first changed line.
   const FORMAT = '%x1e%H%x1f%s%x1f%(trailers:key=Fankeel-Req,valueonly,separator=%x2C)%x1f';

   function parseCommit(chunk) {
       const [sha, subject, req, diff] = chunk.split('\x1f');
       const files = [];
       let file = null;
       for (const line of String(diff || '').split(/\r?\n/)) {
           const f = /^\+\+\+ (?:b\/(.+)|\/dev\/null)$/.exec(line);
           if (f) { file = f[1] || null; continue; }
           const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
           if (h && file && files.length < PATHS_CAP) { files.push(file + ':' + h[1]); file = null; }
       }
       const reqs = String(req || '').split(/[\s,]+/).filter((id) => /^R\d+$/.test(id));
       return { sha: String(sha || '').trim(), subject: String(subject || '').trim(), reqs, files };
   }

   // The commits of one ledger range, oldest first. A range git cannot read —
   // rewritten history, not a repository — is no commits, not an error.
   function commitsIn(root, range) {
       let raw;
       try {
           raw = execFileSync('git', ['-C', root, '-c', 'core.quotePath=false', 'log', '--reverse', '--no-color', '--no-renames', '-U0', '--format=' + FORMAT, range], {
               encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024,
           });
       } catch (e) {
           return [];
       }
       return raw.split('\x1e').slice(1).map(parseCommit).filter((c) => c.sha);
   }

   // Every row of every `| R | 主張 | 證據 |` table in the plan's build
   // directory (skills/fankeel-verify/SKILL.md: the verifier's evidence files),
   // the ledger itself left out. A `-` row names no R and is dropped here.
   function evidenceOf(root, planFile) {
       const dir = path.dirname(ledger.ledgerPath(root, planFile));
       let names;
       try {
           names = fs.readdirSync(dir).filter((n) => /\.md$/.test(n) && n !== 'progress.md').sort();
       } catch (e) {
           return [];
       }
       const rows = [];
       for (const name of names) {
           let inTable = false;
           for (const raw of (readText(path.join(dir, name)) || '').split(/\r?\n/)) {
               const line = raw.trim();
               if (!line.startsWith('|')) { inTable = false; continue; }
               const c = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((x) => x.trim());
               if (!inTable) { inTable = c[0] === 'R' && c[1] === '主張' && c[2] === '證據'; continue; }
               if (/^:?-{2,}/.test(c[0])) continue;
               const ids = c[0].split(/[\s,，]+/).filter((id) => /^R\d+$/.test(id));
               if (ids.length) rows.push({ ids, claim: c[1] || '', proof: c[2] || '' });
           }
       }
       return rows;
   }

   // One task's thread (§2). A commit goes to the ids its Fankeel-Req trailer
   // names, else to every id its task covers; a task covers what its
   // `**Covers:**` line names and every unstruck Coverage row pointing at it.
   // A struck R is withdrawn and has no row.
   function threadOf(root, stamp) {
       const src = sourcesOf(root, stamp);
       const out = { stamp, state: src.state, reqs: [] };
       if (src.state === 'no-ids') out.reqs.push(bare('-', 'spec 沒有 R 編號'));
       if (src.state !== 'ok') return out;
       const tasks = [];
       const commits = new Map();
       const evidence = new Map();
       const list = (map, id) => {
           if (!map.has(id)) map.set(id, []);
           return map.get(id);
       };
       for (const p of src.plans) {
           const ranges = new Map();
           for (const c of p.done) if (c.range) ranges.set(c.n, [c.range]);
           for (const f of p.fixes) if (f.range && f.task) ranges.set(f.task, [...(ranges.get(f.task) || []), f.range]);
           for (const t of p.tasks) {
               const covers = new Set(plantasks.coversOf(t.body));
               for (const r of p.coverage) if (r.id && !r.struck && r.task === t.n) covers.add(r.id);
               const info = { n: t.n, name: (p.group ? p.group + ': ' : '') + t.name, why: purposeOf(t), covers, components: componentsOf(t) };
               tasks.push(info);
               for (const range of ranges.get(t.n) || []) {
                   for (const c of commitsIn(root, range)) {
                       for (const id of c.reqs.length ? c.reqs : [...covers]) {
                           const into = list(commits, id);
                           if (!into.some((x) => x.sha === c.sha)) into.push({ sha: c.sha, subject: c.subject, why: info.why, files: c.files });
                       }
                   }
               }
           }
           for (const e of evidenceOf(root, p.file)) {
               for (const id of e.ids) list(evidence, id).push({ claim: e.claim, proof: e.proof });
           }
       }
       for (const r of src.reqs) {
           if (r.struck) continue;
           const ts = tasks.filter((t) => t.covers.has(r.id));
           const cs = commits.get(r.id) || [];
           const es = evidence.get(r.id) || [];
           const gaps = [];
           if (!ts.length) gaps.push('task');
           if (!cs.length) gaps.push('commit');
           if (!es.length) gaps.push('evidence');
           out.reqs.push({
               id: r.id,
               text: r.text,
               components: [...new Set(ts.flatMap((t) => t.components))],
               tasks: ts.map((t) => ({ n: t.n, name: t.name, why: t.why })),
               commits: cs.slice(0, CAP),
               evidence: es.slice(0, CAP),
               gaps,
               more: { commits: Math.max(0, cs.length - CAP), evidence: Math.max(0, es.length - CAP) },
           });
       }
       return out;
   }

   module.exports = { threadOf, summaryOf };
   ```

6. Run it and watch it pass:

   ```
   node --test tests/thread.test.js
   ```

   Expected: 13 tests, 0 failures.

7. Commit. Write `.fankeel/build/task-20261127T225042/scratch/commit-c2.md`:

   ```text
   lib/thread.js
   tests/thread.test.js
   tests/fixtures/thread/evidence.md

   thread: threadOf follows each R to tasks, commits and evidence
   ```

   then:

   ```
   git add tests/fixtures/thread/evidence.md
   node scripts/commit.js .fankeel/build/task-20261127T225042/scratch/commit-c2.md --req R7,R8,R9,R10
   ```

## Coverage

| R | promise | task |
|---|---|---|
| R7 | `lib/thread.js` builds one task's thread from disk: the spec's `R` bullets, the plan's Coverage and `Covers:` lines, the ledger's ranges, `git log` trailers inside those ranges, and the evidence files. It writes nothing and keeps no cache file. | Task 2 |
| R8 | For each `R` it returns the tasks, the commits (subject, the plan task's purpose as 為什麼, changed `path:line`) and the evidence rows; a hop with nothing is `缺`. At most 20 commits and 20 evidence rows per `R`, then `還有 <n>`. | Task 2 |
| R9 | A component is a top directory the plan task's files sit in (`lib/`, `station-ui/`, `skills/`); a task in two directories shows two component tags on one row, and a task listing no files shows `未列檔案`. | Task 2 |
| R10 | A task before design has no thread: 「design 站之後才有需求線」. A spec with no `R` bullets gives one row, 「spec 沒有 R 編號」, marked `缺`. Tasks finished before this lands show 「舊格式，沒有需求線」. | Task 2 |
