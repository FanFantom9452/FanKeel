---
status: design-intent
last_verified: 2026-11-29
---

# Handoff sweep group B — design split eval and the plan step file Implementation Plan

**Goal:** measure the 11-27 design split with the paid 11-05 eval (before = the commit before ba1f1fc92, after = group A's landed commit), write the verdict where group G2 reads it, and — only when the split did not do worse — move the plan skill's split section into a step file and measure that too, keeping it or reverting it by the same count.
**Architecture:** Task 1 rebuilds both trees from `git archive` into the task scratch, runs `scripts/eval.js --all` against each through `--plugin-dir`, and writes `docs/90-agent/reports/design-split-eval.md` (the `before:`/`after:`/`verdict:` lines of the index's `## 共用介面`) plus the numbers into TODO inject-8. Task 2 cuts the body of `## Splitting a plan that will not fit` (SKILL.md:43-118) into `skills/fankeel-plan/split.md` by one script, leaves the heading and a five-line pointer, points the four tests that read that section at the new file and lowers the `fankeel-plan` cap; on `verdict: stop` it only writes the reason into inject-9. Task 3 runs the same eval on Task 2's commit and keeps or `git revert`s it, writing a `plan:` line into the report and the result into inject-9.
**Tech Stack:** Node ≥22.13, CommonJS, `node:test`; `scripts/eval.js` over `claude -p` (sonnet); `git archive` + `tar`; no dependencies.
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- `package.json:8`: `"node": ">=22.13"`; `package.json` declares no dependencies. `package.json:11`: the suite is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`. An implementer runs only its own test command; the parent runs `suite.js --fast` before committing the group.
- Tests are `'use strict';` CommonJS. `tests/skill-size.test.js`, `tests/plan-planner.test.js` and `tests/plan-planner-notes.test.js` indent 4 spaces; `tests/plan-skill-caps.test.js` and `tests/planindex-fields.test.js:130-140` indent as they already do (2 and 4) — keep each file's own.
- `tests/skill-size.test.js:9-17`: the caps are a ratchet — the measured `SKILL.md` size rounded up to a multiple of 100; slimming lowers the number in the same change and appends the reason to that skill's comment. `:24` is `'fankeel-plan': 25500`. `skillFiles` (`scripts/input-check.js:214`) counts `SKILL.md` only, so `split.md` adds no key (`:50`).
- `skills/fankeel-design/mockup.md:1-9`: a step file opens with `status: current`, `last_verified:`, `source_of_truth:` frontmatter, a `# ` title and one scope line naming [SKILL.md](SKILL.md). A `#` after a space in a YAML value starts a comment, so `source_of_truth:` names the section in words, not as `## …`.
- `docs/90-agent/reports/2026-11-04-skill-slim-eval-before.md:8`: the measure is `node scripts/eval.js evals/<case> --model sonnet --runs 1 --max-budget-usd 1`, 14 cases. `--all --runs 1 --max-budget-usd 1` (`scripts/eval.js:308-326`) runs exactly that per case and writes one `--summary` JSON; `--all` exits 1 whenever any grader fails (7 of 14 failed on 11-04), so counts come from the summary, never the exit code.
- `lib/eval.js:194-196`: a run passes when it has no `error` and no grader `pass === false`; `lib/eval.js:206-227`: each summary row has `case`, `runs`, `passed`, `costUsd`, `failed`. A case counts as passed when `passed === runs`.
- Index `## 共用介面`: `docs/90-agent/reports/design-split-eval.md` opens with `before: <sha> pass <n> fail <m>`, `after: <sha> pass <n> fail <m>`, then `verdict: split-ok` or `verdict: stop`. This group writes them as the first three lines after the frontmatter (every page under `docs/` carries `status:`), so G2 finds them after the closing `---`, not at byte 0.
- Design R3: `split-ok` exactly when after's pass count ≥ before's. A step file that measures fewer passes than **before** is reverted.
- The user approved about 4.35 USD on 2026-11-29 (`.fankeel/build/task-20261129T142248/design.md:123`) — three 14-case runs at the 11-04/11-05 cost ($1.4994, $1.4001). No rerun beyond the three without asking.
- Memory, child-session marker: every `claude -p` runs under `env -u CLAUDE_CODE_CHILD_SESSION`, or the run leaves no transcript.
- Temp files go to the task scratch `F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/` (from the worktree, `../../build/task-20261129T142248/scratch/`). `scripts/eval.js` keeps its own case dirs under `os.tmpdir()` on purpose: a case cwd inside this repository would pick up its `.fankeel/` settings.
- Commits go through `node scripts/commit.js <commit file> --req R<n>` (`scripts/commit.js:4-20`): first line `into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5`, then the paths, a blank line, the message.
- Index: TODO entries are not closed in a group; B writes numbers back with `todo.js amend` only.

## Risks

- Group A has not landed when Task 1 starts, so there is no "after" commit — Task 1 — step 1 finds A's commit by `tests/mockup-read-guard.test.js` (A's new file) and checks 8c5cc0390 is its ancestor; empty or not an ancestor stops the task.
- Five tests read the split section's sentences out of `SKILL.md` (`tests/plan-skill-caps.test.js:23-39`, `tests/planindex-fields.test.js:130-140`, `tests/plan-planner-notes.test.js:16-25`, `tests/plan-planner.test.js:10-13`, `tests/planindex.test.js:160-174`); the cut turns them red — Task 2 — step 2 edits each to read `split.md` (with `SKILL.md` where the test still checks it) before the cut; all five are in this row's `owns` cell.
- `lib/plantasks.js:644` and old judgements cite `skills/fankeel-plan/SKILL.md:<n>` lines below line 42, which shift up 70 lines — Task 2 — step 6 runs `tests/cite-check.test.js` and the tests naming `skills/`; a red cite outside this row's files is reported, not fixed here.
- None of the 14 eval cases drives the plan stage, so the plan-split run measures mostly sampling noise; one run per case flipped two cases on 11-05 — Task 3 — it keeps the rule the design fixed (fewer than before → revert) and writes the per-case flips beside it rather than rerunning past the approved budget.
- The three runs cost more than the 4.35 USD approved — Task 3 — step 2 sums Task 1's `totalCostUsd` and asks the user before running when less than 1.50 USD of the approval is left.

## Task 1: measure the design split before and after

**Files:**
- Modify: `docs/90-agent/reports/design-split-eval.md` — new: the three verdict lines, the per-case table, cost
- Modify: `docs/90-agent/todo/inject-8.md` — the two counts appended through `node scripts/todo.js amend`
- Read: `scripts/eval.js` — `--all`, `--plugin-dir`, `--summary` (`:308-326`)
- Read: `lib/eval.js` — `runPassed` (`:194`), `summarise` (`:206`), `summaryDoc` (`:245`)
- Read: `docs/90-agent/reports/2026-11-04-skill-slim-eval-before.md` — the command (`:8`) and the table shape

**Covers:** R2

**Interfaces:**
- Consumes: none
- Produces: `docs/90-agent/reports/design-split-eval.md` — after the frontmatter, line 1 `before: <sha> pass <n> fail <m>`, line 2 `after: <sha> pass <n> fail <m>`, line 3 `verdict: split-ok` or `verdict: stop`; `../../build/task-20261129T142248/scratch/b-eval/before.json` and `after.json` (eval summaries, `kind`, `sha`, `totalCostUsd`, `cases[]`)

**Dispatch:** in-session — two paid `claude -p` runs of about 30 minutes each under the user's 11-29 approval, each in `run_in_background` past an implementer's 10-minute foreground limit, and the stop-at-budget question needs `AskUserQuestion`.

1. Find the two commits, from the worktree:

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
   BEFORE=$(git rev-parse --short ba1f1fc92~1)
   AFTER=$(git log -1 --format=%h -- tests/mockup-read-guard.test.js)
   echo "before $BEFORE after $AFTER"
   test -n "$AFTER" && git merge-base --is-ancestor 8c5cc0390 "$AFTER" && echo "A landed" || echo "A not landed — stop"
   ```

   `before` prints `554655875`. On `A not landed — stop`, stop the task and say group B waits for A (index `build order:`).

2. Rebuild both trees in scratch and check they are the right side of the split:

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 && S=../../build/task-20261129T142248/scratch/b-eval && mkdir -p "$S/before" "$S/after"
   BEFORE=$(git rev-parse --short ba1f1fc92~1)
   AFTER=$(git log -1 --format=%h -- tests/mockup-read-guard.test.js)
   git archive -o "$S/before.tar" "$BEFORE" && tar --force-local -xf "$S/before.tar" -C "$S/before"
   git archive -o "$S/after.tar" "$AFTER" && tar --force-local -xf "$S/after.tar" -C "$S/after"
   test ! -e "$S/before/skills/fankeel-design/mockup.md" && test -e "$S/after/skills/fankeel-design/mockup.md" && echo trees-ok
   ```

   Expected: `trees-ok`.

3. Run before, with Bash `run_in_background`, and wait for its notification (do not poll):

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 && S=../../build/task-20261129T142248/scratch/b-eval
   env -u CLAUDE_CODE_CHILD_SESSION node scripts/eval.js --all --model sonnet --runs 1 --max-budget-usd 1 --plugin-dir "$S/before" --summary "$S/before.json" > "$S/before.log" 2>&1; echo "exit $?"
   ```

4. Check the spend, then run after the same way in the background:

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 && S=../../build/task-20261129T142248/scratch/b-eval
   node -e "const d=require(require('path').resolve(process.argv[1]));console.log('before spent $'+d.totalCostUsd, d.cases.length+' cases')" "$S/before.json"
   env -u CLAUDE_CODE_CHILD_SESSION node scripts/eval.js --all --model sonnet --runs 1 --max-budget-usd 1 --plugin-dir "$S/after" --summary "$S/after.json" > "$S/after.log" 2>&1; echo "exit $?"
   ```

   When `before spent` is above 2.20 USD, ask the user before the after run: the approval was about 4.35 for three runs.

5. Write the report from the two summaries:

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 && S=../../build/task-20261129T142248/scratch/b-eval
   BEFORE=$(git rev-parse --short ba1f1fc92~1)
   AFTER=$(git log -1 --format=%h -- tests/mockup-read-guard.test.js)
   node - "$S/before.json" "$S/after.json" "$BEFORE" "$AFTER" docs/90-agent/reports/design-split-eval.md <<'EOF'
   const fs = require('fs');
   const [bf, af, bs, as, out] = process.argv.slice(2);
   const b = JSON.parse(fs.readFileSync(bf, 'utf8'));
   const a = JSON.parse(fs.readFileSync(af, 'utf8'));
   const ok = (c) => c.runs > 0 && c.passed === c.runs;
   const count = (d) => { const pass = d.cases.filter(ok).length; return { pass, fail: d.cases.length - pass }; };
   const cb = count(b), ca = count(a);
   const verdict = ca.pass >= cb.pass ? 'split-ok' : 'stop';
   const byName = new Map(a.cases.map((c) => [c.case, c]));
   const word = (c) => (c ? (ok(c) ? 'pass' : 'fail') : '—');
   const failed = (c) => (c ? Object.keys(c.failed).filter((g) => c.failed[g] > 0).map((g) => '`' + g + '`').join('、') || '—' : '—');
   const rows = b.cases.map((c) => { const x = byName.get(c.case); return '| `' + c.case + '` | ' + word(c) + ' | ' + word(x) + ' | $' + c.costUsd.toFixed(4) + ' | $' + (x ? x.costUsd.toFixed(4) : '—') + ' | ' + failed(x) + ' |'; });
   const text = [
     '---', 'status: decision', 'last_verified: ' + new Date().toISOString().slice(0, 10), '---',
     'before: ' + bs + ' pass ' + cb.pass + ' fail ' + cb.fail,
     'after: ' + as + ' pass ' + ca.pass + ' fail ' + ca.fail,
     'verdict: ' + verdict,
     '',
     '# design 拆分前後 eval（' + new Date().toISOString().slice(0, 10) + '）',
     '',
     '指令：`node scripts/eval.js --all --model sonnet --runs 1 --max-budget-usd 1 --plugin-dir <tree> --summary <json>`，逐案等於 docs/90-agent/reports/2026-11-04-skill-slim-eval-before.md:8 的跑法。',
     'before 是 ba1f1fc92 的上一個 commit（design 第 3 步還在 SKILL.md）；after 是 group A（R1 讀檔檢查）落地的 commit。花費 before $' + b.totalCostUsd.toFixed(4) + '、after $' + a.totalCostUsd.toFixed(4) + '。',
     '',
     '| 案例 | before | after | before 花費 | after 花費 | after 沒過的 grader |',
     '|---|---|---|---|---|---|',
     ...rows,
     '',
     '判準（handoff-sweep design R3）：after 通過數不少於 before → `verdict: split-ok`，plan、verify 可照拆；少於 → `verdict: stop`，兩站都不拆。單次取樣，翻轉的案例照 2026-11-04-skill-slim-eval-after.md:30 的讀法看作取樣差異，不另重跑。',
     ...(b.excluded && b.excluded.length ? ['', '排除的案例：' + b.excluded.map((x) => '`' + x.case + '`（' + x.why + '）').join('、')] : []),
     '',
   ].join('\n');
   fs.writeFileSync(out, text);
   console.log(text.split('\n').slice(4, 7).join('\n'));
   EOF
   ```

6. Check the three lines G2 reads:

   ```sh
   node -e "const l=require('fs').readFileSync('docs/90-agent/reports/design-split-eval.md','utf8').split('---\n')[2].split('\n');if(!/^before: [0-9a-f]{7,} pass \d+ fail \d+$/.test(l[0])||!/^after: [0-9a-f]{7,} pass \d+ fail \d+$/.test(l[1])||!/^verdict: (split-ok|stop)$/.test(l[2]))process.exit(1);console.log('report-ok')"
   ```

   Expected: `report-ok`.

7. Write the numbers back into inject-8, with the line the report printed:

   ```sh
   L=$(node -e "const l=require('fs').readFileSync('docs/90-agent/reports/design-split-eval.md','utf8').split('---\n')[2].split('\n');console.log(l.slice(0,3).join('；'))")
   node scripts/todo.js amend inject-8 --append "2026-11-29 量了（handoff-sweep B）：$L。after 通過數不少於 before＝split-ok，可以往下拆；少於＝stop，停在 design。逐案與花費在 docs/90-agent/reports/design-split-eval.md。"
   ```

   Expected: `amended: docs/90-agent/todo/inject-8.md`.

8. Commit:

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
   BEFORE=$(git rev-parse --short ba1f1fc92~1)
   AFTER=$(git log -1 --format=%h -- tests/mockup-read-guard.test.js)
   printf 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5\ndocs/90-agent/reports/design-split-eval.md\ndocs/90-agent/todo/inject-8.md\n\ndocs: design split eval, before %s vs after %s\n' "$BEFORE" "$AFTER" > ../../build/task-20261129T142248/scratch/b-eval/commit-1.md
   node scripts/commit.js ../../build/task-20261129T142248/scratch/b-eval/commit-1.md --req R2
   ```

## Task 2: the plan skill's split section moves into split.md

**Files:**
- Modify: `skills/fankeel-plan/SKILL.md` — the body under `## Splitting a plan that will not fit` (lines 43-118) becomes a five-line pointer; the heading stays
- Modify: `skills/fankeel-plan/split.md` — new: frontmatter, title, scope line, the moved body verbatim
- Modify: `docs/90-agent/todo/inject-9.md` — on `verdict: stop` only: the reason, through `node scripts/todo.js amend`
- Read: `docs/90-agent/reports/design-split-eval.md` — the `verdict:` line from Task 1
- Read: `skills/fankeel-design/mockup.md` — the step-file frontmatter shape (`:1-9`)
- Read: `docs/90-agent/reference/rationale-plan.md` — `## Splitting a plan that will not fit` (`:13`), why the heading stays in SKILL.md
- Test: `tests/skill-size.test.js`
- Test: `tests/plan-skill-caps.test.js`
- Test: `tests/planindex-fields.test.js`
- Test: `tests/plan-planner-notes.test.js`
- Test: `tests/plan-planner.test.js`
- Test: `tests/planindex.test.js` — `the plan and build skills and the planner state what the index lint enforces` (`:160-178`) reads the lint lines and both table headers out of `SKILL.md`

**Covers:** R3

**Interfaces:**
- Consumes: `docs/90-agent/reports/design-split-eval.md` line `verdict: split-ok|stop` from Task 1
- Produces: `skills/fankeel-plan/split.md` holding every line from `Split it, before any task is written, when either holds:` to `of the tasks; build takes the group plans in the index's build order.` as of 8c5cc0390; `SKILL.md` contains `[split.md](split.md)` exactly once; the commit is the last one touching `skills/fankeel-plan/split.md`

**Dispatch:** implementer, sonnet — the plan carries the script and the test edits; transcription plus tests.

1. Read the verdict:

   ```sh
   node -e "console.log(require('fs').readFileSync('docs/90-agent/reports/design-split-eval.md','utf8').match(/^verdict: .*$/m)[0])"
   ```

   On `verdict: stop`, write the reason into inject-9, commit, and end the task here — steps 2-7 do not run:

   ```sh
   node scripts/todo.js amend inject-9 --append "2026-11-29 design 拆分 eval 是 verdict: stop（拆後通過數少於拆前，數字在 docs/90-agent/reports/design-split-eval.md 開頭三行），照 handoff-sweep design R3，plan、verify 都不拆，本條在 land 關掉。"
   printf 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5\ndocs/90-agent/todo/inject-9.md\n\ndocs: inject-9 stops, the design split eval did worse\n' > ../../build/task-20261129T142248/scratch/b-eval/commit-2.md
   node scripts/commit.js ../../build/task-20261129T142248/scratch/b-eval/commit-2.md --req R3
   ```

2. Write the failing tests. In `tests/skill-size.test.js`, after the last test, add:

   ```js
   test('the plan split section lives in split.md, and SKILL.md points at it once', () => {
       const dir = path.join(__dirname, '..', 'skills', 'fankeel-plan');
       const skill = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8');
       assert.ok(fs.existsSync(path.join(dir, 'split.md')), 'no skills/fankeel-plan/split.md');
       const step = fs.readFileSync(path.join(dir, 'split.md'), 'utf8');
       assert.match(step, /^---\r?\nstatus: current\r?\n/);
       assert.match(skill, /## Splitting a plan that will not fit/);
       assert.equal(skill.split('[split.md](split.md)').length - 1, 1, 'one pointer to split.md');
       for (const head of [
           '**Each group has its own writer.**',
           "A row's `owns` cell is the only place",
           '`<stem>-2-index.md`',
           'Then one reviewer per group plan',
       ]) {
           assert.ok(step.includes(head), 'split.md lacks ' + head);
           assert.ok(!skill.includes(head), 'SKILL.md still holds ' + head);
       }
   });
   ```

   In `tests/plan-skill-caps.test.js`, replace the whole third test (`the plan skill says when a plan splits, …`, lines 23-39) with:

   ```js
   test('the plan skill says when a plan splits, the index shape, and who writes each group', () => {
     const at = SKILL.indexOf('## Splitting a plan that will not fit');
     assert.ok(at >= 0, 'no split section');
     assert.ok(at > SKILL.indexOf('## Where it goes') && at < SKILL.indexOf('## The header'),
       'the split section is not between Where it goes and The header');
     assert.match(SKILL.slice(at, SKILL.indexOf('## The header')), /\[split\.md\]\(split\.md\)/);
     const section = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-plan', 'split.md'), 'utf8');
     assert.match(section, /more than 8 tasks/);
     assert.match(section, /`context:` line/);
     assert.match(section, /`<plan bucket>\/<stem>-index\.md`/);
     assert.match(section, /\| group \| plan file \| spec sections \| files \| interface it exposes \| depends on \|/);
     assert.match(section, /`build order:`/);
     assert.match(section, /`ledger\.js --plan <group file>` reads it unchanged/);
     assert.match(section, /one `fankeel:fankeel-planner` per group/);
     assert.match(section, /except through the interface column/);
     assert.match(section, /`task\.js intends` once, on the design/);
   });
   ```

   In `tests/planindex-fields.test.js`, in `the plan skill and the planner state the index rule and both lint lines`, replace `const skill = flat('skills/fankeel-plan/SKILL.md');` with:

   ```js
       const skill = flat('skills/fankeel-plan/SKILL.md') + ' ' + flat('skills/fankeel-plan/split.md');
   ```

   In `tests/plan-planner-notes.test.js`, replace the body of `the plan skill reads a planner notes file and batches dispatch by dispatch.inflight` with:

   ```js
       const step = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-plan', 'split.md'), 'utf8');
       const start = step.indexOf('**Each group has its own writer.**');
       const section = step.slice(start);
       assert.ok(start > 0);
       assert.match(section, / notes: /);
       assert.doesNotMatch(section, /in one response/);
       assert.match(section, /dispatch\.inflight/);
   ```

   In `tests/plan-planner.test.js`, replace the body of `the plan stage dispatches its group writers as fankeel-planner` with:

   ```js
       const dir = path.join(ROOT, 'skills', 'fankeel-plan');
       const skill = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8') + '\n' + fs.readFileSync(path.join(dir, 'split.md'), 'utf8');
       assert.match(skill, /dispatches one `fankeel:fankeel-planner` per group/);
   ```

   In `tests/planindex.test.js`, in `the plan and build skills and the planner state what the index lint enforces`, replace `const skill = fs.readFileSync(path.join(repo, 'skills', 'fankeel-plan', 'SKILL.md'), 'utf8');` with:

   ```js
       const skill = fs.readFileSync(path.join(repo, 'skills', 'fankeel-plan', 'SKILL.md'), 'utf8') + '\n' + fs.readFileSync(path.join(repo, 'skills', 'fankeel-plan', 'split.md'), 'utf8');
   ```

3. Run them and watch them fail on the missing file:

   ```sh
   node --test tests/skill-size.test.js tests/plan-skill-caps.test.js tests/planindex-fields.test.js tests/plan-planner-notes.test.js tests/plan-planner.test.js tests/planindex.test.js
   ```

   Expected: fails with `no skills/fankeel-plan/split.md` and `ENOENT … split.md`.

4. Make the cut with one script, so no sentence is retyped:

   ```sh
   node - <<'EOF'
   const fs = require('fs');
   const file = 'skills/fankeel-plan/SKILL.md';
   const t = fs.readFileSync(file, 'utf8');
   const nl = t.includes('\r\n') ? '\r\n' : '\n';
   const L = t.split(nl);
   const h = L.indexOf('## Splitting a plan that will not fit');
   const e = L.indexOf('## The header');
   if (h < 0 || e < h || L.indexOf('## Splitting a plan that will not fit', h + 1) >= 0) throw new Error('heading not found exactly once before ## The header');
   const body = L.slice(h + 1, e);
   while (body.length && body[0] === '') body.shift();
   while (body.length && body[body.length - 1] === '') body.pop();
   if (body[0] !== 'Split it, before any task is written, when either holds:') throw new Error('first body line moved: ' + body[0]);
   const step = [
     '---',
     'status: current',
     'last_verified: 2026-11-29',
     'source_of_truth: the split section of skills/fankeel-plan/SKILL.md until 2026-11-29, moved here by docs/90-agent/plans/2026-11-29-handoff-sweep-design.md R3',
     '---',
     '',
     '# Splitting a plan that will not fit',
     '',
     'Read this when the plan stage judges the plan will not fit, before any task is written; every other rule stays in [SKILL.md](SKILL.md).',
     '',
     ...body,
     '',
   ];
   const pointer = [
     'Split it, before any task is written, when the plan would run past `TASK_CAP`',
     '(3) tasks or `LINE_CAP` (800) lines of code in its fences (`lib/planindex.js`),',
     'or a `context:` line has appeared during this plan stage. Then read',
     '[split.md](split.md): the index and its `## 共用介面`, the owns cell, the index',
     'lint, and one writer and one reviewer per group. Where neither holds, skip it.',
   ];
   fs.writeFileSync('skills/fankeel-plan/split.md', step.join(nl));
   const out = [...L.slice(0, h + 1), '', ...pointer, '', ...L.slice(e)].join(nl);
   fs.writeFileSync(file, out);
   console.log('moved ' + body.length + ' lines; SKILL.md ' + Buffer.byteLength(t) + ' -> ' + Buffer.byteLength(out) + ' bytes');
   EOF
   ```

   Expected on 8c5cc0390: `moved 75 lines; SKILL.md 25453 -> 21161 bytes`. When HEAD has moved since, keep what it printed.

5. Lower the cap to the printed size rounded up to a multiple of 100 (21161 → 21200). In `tests/skill-size.test.js`, replace the `'fankeel-plan': 25500,` key and keep its comment, appending one clause, so the line reads:

   ```js
       'fankeel-plan': 21200,// raised by the group caps, owns and ## 共用介面 rules in the split section (11-12 todo-batch C), then the **Planned at:** and **Flows:** rules (11-14 todo-sweep：plan 版本章), then the `## Commands a hook stops` section, then the index-owner, unknown-dependency and build-order batch rules (11-27 gate-diagram-fix A), then the R-id Covers line and Coverage table rules (11-28 pm-station R ids); lowered when the split section moved to split.md (11-29 handoff-sweep B, design R3)
   ```

   Use the number step 4's size gives when it differs from 21161.

6. Run the six files, then every test that names `skills/`, and the cite check:

   ```sh
   node --test tests/skill-size.test.js tests/plan-skill-caps.test.js tests/planindex-fields.test.js tests/plan-planner-notes.test.js tests/plan-planner.test.js tests/planindex.test.js
   node --test $(git grep -l "skills" -- 'tests/*.test.js') tests/cite-check.test.js tests/stage-registry.test.js
   ```

   Expected: both pass. A red in the second command that names a file outside this task's Files is reported with the test name, not fixed here. `tests/stage-registry.test.js` runs here because this task edits `skills/fankeel-plan/SKILL.md`; `registry.json` holds no bytes derived from SKILL.md, so nothing is regenerated — if that test is red, stop and report it.

7. Commit:

   ```sh
   printf 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5\nskills/fankeel-plan/SKILL.md\nskills/fankeel-plan/split.md\ntests/skill-size.test.js\ntests/plan-skill-caps.test.js\ntests/planindex-fields.test.js\ntests/plan-planner-notes.test.js\ntests/plan-planner.test.js\ntests/planindex.test.js\n\nfeat: plan split section moves into split.md, fankeel-plan cap 21200\n' > ../../build/task-20261129T142248/scratch/b-eval/commit-2.md
   node scripts/commit.js ../../build/task-20261129T142248/scratch/b-eval/commit-2.md --req R3
   ```

## Task 3: measure the plan split and keep or revert it

**Files:**
- Modify: `docs/90-agent/reports/design-split-eval.md` — a `plan:` line after `verdict:` and a `## plan 拆分後` table
- Modify: `docs/90-agent/todo/inject-9.md` — the plan half's bytes, counts and kept/reverted, through `node scripts/todo.js amend`
- Modify: `skills/fankeel-plan/SKILL.md` — only when reverted, by `git revert` of Task 2's commit
- Delete: `skills/fankeel-plan/split.md` — only when reverted, by the same revert
- Test: `tests/skill-size.test.js` — only when reverted, restored by the same revert
- Test: `tests/plan-skill-caps.test.js` — same
- Test: `tests/planindex-fields.test.js` — same
- Test: `tests/plan-planner-notes.test.js` — same
- Test: `tests/plan-planner.test.js` — same
- Test: `tests/planindex.test.js` — same
- Read: `scripts/eval.js` — `--all`, `--plugin-dir`, `--summary`

**Covers:** R3

**Interfaces:**
- Consumes: `docs/90-agent/reports/design-split-eval.md` lines `before: <sha> pass <n> fail <m>` and `verdict:` from Task 1; `../../build/task-20261129T142248/scratch/b-eval/before.json` and `after.json` from Task 1; the Task 2 commit (last one touching `skills/fankeel-plan/split.md`)
- Produces: the report's fourth line `plan: <sha> pass <n> fail <m> — kept` or `plan: <sha> pass <n> fail <m> — reverted <revert sha>`, or `plan: not split — verdict stop`

**Dispatch:** in-session — the third paid run under the same approval, about 30 minutes in `run_in_background`, and the budget question needs `AskUserQuestion`.

1. Read the verdict. On `verdict: stop`, insert `plan: not split — verdict stop` after the `verdict:` line, commit it (step 7, message `docs: plan split not run, verdict stop`) and end here:

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
   V=$(node -e "console.log(require('fs').readFileSync('docs/90-agent/reports/design-split-eval.md','utf8').match(/^verdict: (.*)$/m)[1])"); echo "$V"
   test "$V" = stop && node -e "const f='docs/90-agent/reports/design-split-eval.md',fs=require('fs');fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/^(verdict: stop)$/m,'\$1\nplan: not split — verdict stop'))"
   ```

2. Check the budget left from Task 1's two runs:

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 && S=../../build/task-20261129T142248/scratch/b-eval
   node -e "const r=(f)=>require(require('path').resolve(f)).totalCostUsd;const s=r(process.argv[1])+r(process.argv[2]);console.log('spent $'+s.toFixed(4)+', left $'+(4.35-s).toFixed(4))" "$S/before.json" "$S/after.json"
   ```

   When `left` is under 1.50, ask the user before step 3 whether to spend it.

3. Rebuild Task 2's tree and run it, with Bash `run_in_background`:

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 && S=../../build/task-20261129T142248/scratch/b-eval
   SPLIT=$(git log -1 --format=%h -- skills/fankeel-plan/split.md) && mkdir -p "$S/plan"
   git archive -o "$S/plan.tar" "$SPLIT" && tar --force-local -xf "$S/plan.tar" -C "$S/plan" && test -e "$S/plan/skills/fankeel-plan/split.md"
   env -u CLAUDE_CODE_CHILD_SESSION node scripts/eval.js --all --model sonnet --runs 1 --max-budget-usd 1 --plugin-dir "$S/plan" --summary "$S/plan.json" > "$S/plan.log" 2>&1; echo "exit $?"
   ```

4. Count against before and decide:

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 && S=../../build/task-20261129T142248/scratch/b-eval
   SPLIT=$(git log -1 --format=%h --invert-grep --grep="^Revert" -- skills/fankeel-plan/split.md)
   node -e "const d=require(require('path').resolve(process.argv[1]));const ok=(c)=>c.runs>0&&c.passed===c.runs;const p=d.cases.filter(ok).length;const b=+require('fs').readFileSync('docs/90-agent/reports/design-split-eval.md','utf8').match(/^before: \S+ pass (\d+)/m)[1];console.log('plan pass '+p+' fail '+(d.cases.length-p)+', before pass '+b+' -> '+(p>=b?'keep':'revert'))" "$S/plan.json"
   ```

   On `revert`, undo Task 2 in its own commit (it restores SKILL.md, the six tests and the 25500 cap, and removes split.md):

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
   SPLIT=$(git log -1 --format=%h --invert-grep --grep="^Revert" -- skills/fankeel-plan/split.md)
   git revert --no-edit "$SPLIT" && git log -1 --format=%h
   ```

5. Write the `plan:` line and the table:

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 && S=../../build/task-20261129T142248/scratch/b-eval
   SPLIT=$(git log -1 --format=%h --invert-grep --grep="^Revert" -- skills/fankeel-plan/split.md)
   R=$(git log -1 --format=%h --grep="^Revert" -- skills/fankeel-plan/split.md)
   node - "$S/after.json" "$S/plan.json" "$SPLIT" "$R" docs/90-agent/reports/design-split-eval.md <<'EOF'
   const fs = require('fs');
   const [af, pf, sha, rev, file] = process.argv.slice(2);
   const a = JSON.parse(fs.readFileSync(af, 'utf8'));
   const p = JSON.parse(fs.readFileSync(pf, 'utf8'));
   const ok = (c) => c.runs > 0 && c.passed === c.runs;
   const pass = p.cases.filter(ok).length;
   const text = fs.readFileSync(file, 'utf8');
   const before = Number(text.match(/^before: \S+ pass (\d+)/m)[1]);
   const kept = pass >= before;
   const line = 'plan: ' + sha + ' pass ' + pass + ' fail ' + (p.cases.length - pass) + ' — ' + (kept ? 'kept' : 'reverted ' + rev);
   const byName = new Map(a.cases.map((c) => [c.case, c]));
   const word = (c) => (c ? (ok(c) ? 'pass' : 'fail') : '—');
   const rows = p.cases.map((c) => '| `' + c.case + '` | ' + word(byName.get(c.case)) + ' | ' + word(c) + ' | $' + c.costUsd.toFixed(4) + ' |');
   const section = [
     '',
     '## plan 拆分後',
     '',
     'plan 站的 `## Splitting a plan that will not fit` 內文搬到 skills/fankeel-plan/split.md（commit ' + sha + '），同一指令，`--plugin-dir` 指向那個 commit 的樹。花費 $' + p.totalCostUsd.toFixed(4) + '。',
     kept ? '通過數 ' + pass + ' 不少於拆前 ' + before + '，保留。' : '通過數 ' + pass + ' 少於拆前 ' + before + '，照 design R3 撤回（' + rev + '）。',
     '',
     '| 案例 | after（design 拆後） | plan 拆後 | 花費 |',
     '|---|---|---|---|',
     ...rows,
     '',
   ].join('\n');
   fs.writeFileSync(file, text.replace(/^(verdict: .*)$/m, '$1\n' + line).replace(/\n*$/, '\n') + section);
   console.log(line);
   EOF
   ```

6. Write the plan half into inject-9 (the verify half is group G2's):

   ```sh
   P=$(node -e "console.log(require('fs').readFileSync('docs/90-agent/reports/design-split-eval.md','utf8').match(/^plan: .*$/m)[0])")
   node scripts/todo.js amend inject-9 --append "2026-11-29 plan 站（handoff-sweep B）：skills/fankeel-plan/SKILL.md 的拆分計畫一節搬到 skills/fankeel-plan/split.md，25453→21161 bytes；eval $P（拆前數字在 docs/90-agent/reports/design-split-eval.md 開頭）。verify 站由 handoff-sweep G2 量。"
   ```

   Expected: `amended: docs/90-agent/todo/inject-9.md`.

7. Commit:

   ```sh
   printf 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5\ndocs/90-agent/reports/design-split-eval.md\ndocs/90-agent/todo/inject-9.md\n\ndocs: plan split eval, %s\n' "$(node -e "console.log(require('fs').readFileSync('docs/90-agent/reports/design-split-eval.md','utf8').match(/^plan: .*$/m)[0])")" > ../../build/task-20261129T142248/scratch/b-eval/commit-3.md
   node scripts/commit.js ../../build/task-20261129T142248/scratch/b-eval/commit-3.md --req R3
   ```

   On the `verdict: stop` path of step 1 the file lists only the report.

## Coverage

| R | promise | task |
|---|---|---|
| R2 | 付費跑 design 拆分前後 eval。使用者同意：本任務 design 第一輪 AskUserQuestion「design 拆分」題答「補讀檔檢查，再付費 eval」 | Task 1 |
| R3 | R2 拆後通過數不少於拆前，才把 plan、verify 站照 design 的方式各拆一個步驟檔；拆完 plan、verify 各再跑一次同量法 eval | Task 2, Task 3 (plan 站；verify 站是 group G2) |
