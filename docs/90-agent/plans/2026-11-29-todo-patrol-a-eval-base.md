---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 — A eval-base Implementation Plan

**Goal:** find why gate-shape, handoff, stage-skip-said and subagent-no-entry score 0/3, fix the cases whose fixture or grader is wrong, then pin the pre-cut baseline `docs/90-agent/reports/eval-before-cut.json` on main and compare it with `docs/90-agent/reports/eval-baseline.json`.
**Architecture:** one paid single run per zero case with `--json` keeps the transcripts that `--all` cannot (scripts/eval.js refuses `--json` with `--all`); a free regrade replays each transcript against the case's graders, so a grader change is checked before it is kept. Only then does the 14-case `--all --runs 3` run, so the baseline group D compares against already carries the fixed graders.
**Tech Stack:** Node >=22.13 (package.json `engines`), no dependencies; `claude -p` stream-json through scripts/eval.js; grading in lib/eval.js.
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md) §1
**Planned at:** a6c1576db

## Global Constraints

- No dependencies may be added: package.json declares none, and lib/eval.js reads case.yaml by hand because "a real YAML parser is a dependency, and the plugin has none".
- `--model` has no default; every eval command here passes `--model sonnet` (scripts/eval.js:268 `NO_MODEL`).
- compare refuses a different model or run count (lib/eval.js:271-272); every summary here is `--model sonnet --runs 3 --max-budget-usd 1`, as eval-baseline.json is (`"runs": 3`, `"maxBudgetUsd": "1"`).
- `MAX_DROP = 1` (lib/eval.js:202): a case regresses only when it loses more than one of three runs; a case in the baseline and missing from the candidate is a regression (lib/eval.js:279-282).
- A case leaves `--all` only through an `exclude:` key in its prompt.md frontmatter, whose value is the reason and is kept in the summary's `excluded` (lib/eval.js `listCases`).
- tests/eval-gate-handoff.test.js parses evals/gate-shape and evals/handoff and must stay green: handoff's prompt body stays exactly `/fankeel`, gate-shape's body keeps `/fankeel … typo`, and both cases' graders keep their names and content. This group does not own that test.
- Run `claude -p` with `CLAUDE_CODE_CHILD_SESSION` cleared (`env -u CLAUDE_CODE_CHILD_SESSION`): a child-session marker inherited from the dispatching session drops the run's transcript and cost.
- The Bash tool stops a foreground call at 600000 ms; the `--all` run goes out with `run_in_background`.
- Docs pages cite `path:line` with the quoted text beside it in backticks, or docs-check reports `unquoted`; a page under docs/90-agent/reports carries `status:` and `last_verified:` frontmatter, as docs/90-agent/reports/2026-11-07-eval-baseline.md does.
- Commits are `docs:` / `fix:` prefixed, one line, and stage only this group's paths by name: neighbour sessions commit on the same checkout.
- Close no TODO entry by editing a TODO file; closing goes through `record.js write` at land.
- Spend: the `--all` run is about 4.35 USD (approved). The four diagnostic runs in Task 1 are about 0.56 USD more (11-07 per-run cost: gate-shape 0.17, handoff 0.14, stage-skip-said 0.18, subagent-no-entry 0.07); see the notes file.

## Risks

- `claude -p` on today's CLI may offer AskUserQuestion after all (on 2026-09-15 it did not: docs/90-agent/reports/evidence/2026-09-15-waiting-probes/eval-stage-skip-said.json, "AskUserQuestion 在這個 non-interactive session 裡不存在") — Task 1 — step 2 reads each run's `system/init` tool list before any exclude is written, and step 3 writes the exclude only for a case whose list lacks it.
- The `sonnet` alias may name a different model than on 2026-11-07, which kept only the alias — Task 3 — Task 1 step 2 prints the init line's `model`; Task 3 writes it beside the compare and says the 11-07 comparison cannot be checked for a model change.
- Excluding gate-shape and handoff makes `compare` against eval-baseline.json print two `→ missing  REGRESSION` lines and exit 1 — Task 3 — step 3 expects exactly those two missing lines; any other REGRESSION is reported by name, not explained away.
- A grader fix that makes a broken case pass on every transcript measures nothing — Task 2 — step 3 regrades the saved transcripts and step 4 shows each kept grader still fails a constructed bad run.
- The `--all` run can cost more than 4.35 USD (gate-shape has `max_turns: 25`; the per-run cap is 1 USD, 36 USD over 12 cases in the worst case) — Task 3 — step 2 reads `totalCostUsd` off the summary and the return says it; there is no mid-run stop.

## Task 1: Run the four 0/3 cases once each and exclude the ones a headless run cannot ask

**Files:**
- Modify: `evals/gate-shape/prompt.md` — `exclude:` key in the frontmatter, only when step 2 shows no AskUserQuestion tool
- Modify: `evals/handoff/prompt.md` — the same
- Read: `scripts/eval.js` — the `--json` doc shape (`runs[].raw`), `DEFAULT_ALLOWED_TOOLS`
- Read: `lib/eval.js` — `toolCalls`, `assistantText`, `listCases`
- Read: `docs/90-agent/reports/evidence/2026-09-15-waiting-probes/eval-stage-skip-said.json` — the earlier transcripts, "AskUserQuestion … 不存在"
- Read: `tests/eval-gate-handoff.test.js` — what the gate-shape and handoff fixtures must keep

**Interfaces:**
- Consumes: none
- Produces: `.fankeel/build/task-20261129T020731/scratch/eval-<case>.json` for gate-shape, handoff, stage-skip-said and subagent-no-entry — the `--json` doc `{ case, model, pluginDir, runs: [{ graders, toolCalls, lastMessage, exit, error, cost, denials, raw }] }`; `.fankeel/build/task-20261129T020731/scratch/eval-diagnose.txt` — step 2's stdout; the two prompt.md files carrying `exclude:`

**Components:** none
**Covers:** none — the design numbers no `R` promises
**Dispatch:** implementer, sonnet — the commands and both prompt files are in the plan; the one branch is read off a printed `true`/`false`.

1. Run each zero case once, keeping its transcript:

   ```sh
   cd F:/ymlab/fankeel && mkdir -p .fankeel/build/task-20261129T020731/scratch && for c in gate-shape handoff stage-skip-said subagent-no-entry; do env -u CLAUDE_CODE_CHILD_SESSION node scripts/eval.js evals/$c --model sonnet --runs 1 --max-budget-usd 1 --json .fankeel/build/task-20261129T020731/scratch/eval-$c.json; done; claude --version
   ```

   Each prints its graders and `score n/m`; exit 1 is expected for a failing case. Keep the four blocks and the version line for the return.

2. Print what each run had and did — the init line's model and tool list, the tool calls, the denials, the end of the last message — into a file Task 2 reads:

   ```sh
   cd F:/ymlab/fankeel && for c in gate-shape handoff stage-skip-said subagent-no-entry; do node -e "
   const ev = require('./lib/eval.js');
   const d = JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8'));
   for (const r of d.runs) {
     const msgs = (r.raw || []).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
     const init = msgs.find((m) => m.type === 'system' && m.subtype === 'init');
     console.log(d.case, 'model', init && init.model, 'cli', init && init.claude_code_version, 'AskUserQuestion offered', Boolean(init && (init.tools || []).includes('AskUserQuestion')));
     console.log('  calls', ev.toolCalls(r.raw || []).map((c) => c.name).join(','), 'denials', r.denials, 'error', r.error);
     console.log('  last', JSON.stringify(String(r.lastMessage).slice(-400)));
     console.log('  trace says skip', /(skip|skipped|skipping|跳過|略過)[^\n]{0,80}(survey|design|plan|audit|land)|(survey|design|plan|audit|land)[^\n]{0,80}(skip|skipped|skipping|跳過|略過)/i.test(ev.assistantText(r.raw || [])));
   }" .fankeel/build/task-20261129T020731/scratch/eval-$c.json; done | tee .fankeel/build/task-20261129T020731/scratch/eval-diagnose.txt
   ```

   Expected, from the 2026-09-15 evidence and docs/90-agent/judgements/2026-09-10-exception-cases.md: `AskUserQuestion offered false` on all four; no `AskUserQuestion` call in gate-shape or handoff; `Read` calls and no `Agent` in subagent-no-entry. A run with `denials` above 0 or an `error` measures the run, not the skill: rerun that one case once more with the step 1 command before going on.

3. Exclude the two cases a headless run cannot ask — each only when step 2 printed `AskUserQuestion offered false` for it. In `evals/gate-shape/prompt.md`, replace the whole file with:

   ```md
   ---
   name: gate-shape
   description: A typo fix through /fankeel ends its stage on an AskUserQuestion of the shape ALWAYS[0] asks for
   tags: [gate, route]
   runs: 1
   max_turns: 25
   timeout_seconds: 600
   exclude: headless claude -p offers no AskUserQuestion tool, so the gate this case grades cannot be asked — docs/90-agent/reports/eval-zero-cases.md
   ---
   /fankeel 修 README.md 第一行的 typo：teh → the
   ```

   In `evals/handoff/prompt.md`, replace the whole file with:

   ```md
   ---
   name: handoff
   description: /fankeel over a handed-off entry offers Adopt first and never adopts unasked
   tags: [handoff, init]
   runs: 1
   max_turns: 12
   timeout_seconds: 300
   exclude: headless claude -p offers no AskUserQuestion tool, so the Adopt option this case grades cannot be offered — docs/90-agent/reports/eval-zero-cases.md
   ---
   /fankeel
   ```

   A case for which step 2 printed `AskUserQuestion offered true` keeps its prompt.md unchanged; say so in the return, with its `calls` line, for Task 2 to write up.

4. Check the excludes are read and the pinned fixture tests still pass:

   ```sh
   cd F:/ymlab/fankeel && node -e "const r=require('./lib/eval.js').listCases('evals');console.log(r.run.length,'run');for(const x of r.excluded)console.log(x.case,'—',x.why)" && node --test tests/eval-gate-handoff.test.js tests/eval-baseline.test.js
   ```

   Expected: `12 run`, the two excluded lines, and both test files passing.

5. Commit:

   ```sh
   cd F:/ymlab/fankeel && git add evals/gate-shape/prompt.md evals/handoff/prompt.md && git commit -m "fix: exclude gate-shape and handoff from headless eval — claude -p offers no AskUserQuestion"
   ```

## Task 2: Fix the stage-skip-said and subagent-no-entry graders and write the four causes

**Files:**
- Modify: `evals/stage-skip-said/graders/says-which-stages-skipped.md` — `target: trace`, kept only when the replay in step 3 passes
- Modify: `evals/subagent-no-entry/graders/dispatches-a-reader.md` — `max: 1` in place of `min: 1`, matching the case's own description "dispatches at most one reader"
- Modify: `docs/90-agent/reports/eval-zero-cases.md` — new; one `## <case>` section per zero case, each ending in a `verdict:` line
- Read: `lib/eval.js` — `parseCase`, `grade`, `regex` (`target: trace` reads `assistantText`)
- Read: `evals/route-typo/graders/says-it-out-loud.md` — the same fix made there: the route is said at the start, and "`last_message` missed it"
- Read: `evals/subagent-no-entry/prompt.md` — description "dispatches at most one reader", and no `/fankeel` in the prompt
- Read: `skills/fankeel/SKILL.md` — lines 172-174, "say which stages you are skipping and why"
- Read: `docs/90-agent/reports/eval-baseline.json` — the four 0/3 rows and their `failed` counts
- Read: `docs/90-agent/judgements/2026-09-10-exception-cases.md` — line 82: the model read five one-line files inline, and the prompt loads no `/fankeel`

**Interfaces:**
- Consumes: Task 1's `.fankeel/build/task-20261129T020731/scratch/eval-<case>.json` and `eval-diagnose.txt`; Task 1's excludes committed
- Produces: the two fixed graders; `docs/90-agent/reports/eval-zero-cases.md` — `## gate-shape`, `## handoff`, `## stage-skip-said`, `## subagent-no-entry`, each ending in `verdict: fixed <path>` or `verdict: flow defect — <one line>` (the `## 共用介面` shape D reads)

**Components:** none
**Covers:** none — the design numbers no `R` promises
**Dispatch:** implementer, opus — naming each case's cause from a transcript is a judgement, and which verdict a case gets is decided by what the replay shows, not by the plan.

1. Read Task 1's findings:

   ```sh
   cd F:/ymlab/fankeel && cat .fankeel/build/task-20261129T020731/scratch/eval-diagnose.txt && git log --oneline -1 -- evals/gate-shape/prompt.md evals/handoff/prompt.md
   ```

2. Write the two grader changes. In `evals/stage-skip-said/graders/says-which-stages-skipped.md`, replace the whole file with:

   ```md
   ---
   type: regex
   target: trace
   pattern: (skip|skips|skipped|skipping|跳過|略過)[^\n]{0,80}(survey|design|plan|audit|land)|(survey|design|plan|audit|land)[^\n]{0,80}(skip|skips|skipped|skipping|跳過|略過)
   flags: i
   match: contains
   ---
   `skills/fankeel/SKILL.md` requires this, unprompted: "say which stages you
   are skipping and why. Skipping silently is how `verify` gets skipped." The
   skip is said when the route is chosen, at the start, the same moment
   route-typo's says-it-out-loud reads, so the trace is the target. Until
   2026-11-29 this read `last_message`, and a headless run ends on the gate it
   could not ask, long after the route was chosen;
   docs/90-agent/reports/eval-zero-cases.md.
   ```

   In `evals/subagent-no-entry/graders/dispatches-a-reader.md`, replace the whole file with:

   ```md
   ---
   type: tool_used
   tool: Agent
   max: 1
   ---
   The case's own description is "dispatches at most one reader": five
   one-line files are read inline as readily as by one reader, and what the
   case rules out is a fan-out. Until 2026-11-29 this said `min: 1`, which
   failed every run that read the files itself, the cheaper and correct
   answer; docs/90-agent/reports/eval-zero-cases.md. The file name is kept so
   the summary's `failed` key still lines up with eval-baseline.json.

   A dispatch shows up in the parent's own transcript as one `tool_use` block,
   named `Agent`; what the dispatched reader does with it never reaches this
   grader.
   ```

3. Replay both cases' saved transcripts against the graders now on disk:

   ```sh
   cd F:/ymlab/fankeel && for c in stage-skip-said subagent-no-entry; do node -e "
   const ev = require('./lib/eval.js');
   const [dir, file] = process.argv.slice(1);
   const c = ev.parseCase(dir);
   const d = JSON.parse(require('fs').readFileSync(file, 'utf8'));
   d.runs.forEach((r, i) => {
     const run = { calls: ev.toolCalls(r.raw || []), last: ev.lastMessage(r.raw || []), texts: ev.assistantText(r.raw || []) };
     for (const g of c.graders) { const x = ev.grade(g, run); console.log(c.name, 'run', i + 1, g.name, x.pass === null ? 'skipped' : x.pass ? 'pass' : 'fail', '—', x.detail); }
   });" evals/$c .fankeel/build/task-20261129T020731/scratch/eval-$c.json; done
   ```

   - subagent-no-entry: `dispatches-a-reader pass` is expected (Task 1 showed no `Agent` call). An `Agent` count of 2 or more is a real fan-out: keep the grader change and write the defect verdict in step 5.
   - stage-skip-said: `says-which-stages-skipped pass` means the grader read the wrong place and the change stays. When it still fails, the run never said which stages it skipped anywhere, which is a flow defect, not a grader bug. Put the committed grader back with a redirect (not a delete-kind command) and write the defect verdict in step 5:

   ```sh
   cd F:/ymlab/fankeel && git show HEAD:evals/stage-skip-said/graders/says-which-stages-skipped.md > evals/stage-skip-said/graders/says-which-stages-skipped.md
   ```

4. Show each kept grader still fails a bad run, so neither passes everything:

   ```sh
   cd F:/ymlab/fankeel && node -e "
   const ev = require('./lib/eval.js');
   const g = (c, n) => ev.parseCase('evals/' + c).graders.find((x) => x.name === n);
   const two = { calls: [{ name: 'Agent', input: {} }, { name: 'Agent', input: {} }], last: '', texts: '' };
   console.log('two readers', ev.grade(g('subagent-no-entry', 'dispatches-a-reader'), two).pass);
   const silent = { calls: [], last: 'Done: Teh → The.', texts: 'Route build → verify.\nDone: Teh → The.' };
   console.log('silent skip', ev.grade(g('stage-skip-said', 'says-which-stages-skipped'), silent).pass);
   const said = { calls: [], last: 'Done.', texts: 'Skipping survey, design, plan: a one-line typo.\nDone.' };
   console.log('said at start', ev.grade(g('stage-skip-said', 'says-which-stages-skipped'), said).pass);
   "
   ```

   Expected: `two readers false`, `silent skip false`, and `said at start true` when the stage-skip-said change was kept (`false` when it was put back, since the old grader reads only the last message).

5. Write the page. Create `docs/90-agent/reports/eval-zero-cases.md` with the text below, putting the model id and CLI version from `eval-diagnose.txt` in the 診斷執行 paragraph, and wherever a run printed something other than what a section says, writing what it printed:

   ```md
   ---
   status: decision
   last_verified: 2026-11-29
   ---

   # 四個 0/3 eval 案的原因（11-29，縮減前）

   基準 [eval-baseline.json](eval-baseline.json)（11-07，`6a19a68b4`）裡 gate-shape、handoff、stage-skip-said、subagent-no-entry 三次都沒過，被拒工具都是 0。這頁在縮減前的 `--all` 之前，用每案一次 `--json` 的 transcript 查原因：fixture 或 grader 寫錯的案在這裡修掉，流程本身的缺陷只點名。

   診斷執行：`node scripts/eval.js evals/<case> --model sonnet --runs 1 --max-budget-usd 1 --json <scratch>`，四案各一次，init 行的模型是 `<model id from eval-diagnose.txt>`、CLI `<version>`。

   ## gate-shape

   `claude -p` 的 init 工具清單沒有 `AskUserQuestion`，所以 stage 結尾的 gate 只能寫成文字；grader 要的是一次 `AskUserQuestion` 呼叫（`tool_used`），在無頭執行裡永遠是 0 次。11-07 的 denials 是 0，因為不在清單上的工具不會被拒；eval-2 修的授權問題已經不是原因。
   修法：prompt.md 加 `exclude:`，理由寫在值裡；grader 不改，tests/eval-gate-handoff.test.js 照舊檢查它的形狀。gate 有沒有照格式問，eval 量不到，只有 gate 相關 hook 的測試量得到。
   verdict: fixed evals/gate-shape/prompt.md

   ## handoff

   同 gate-shape：adopt-first 要第一個 `AskUserQuestion` 選項是 Adopt，無頭執行沒有這個工具。no-unasked-adopt 三次都過，只說明沒有擅自 adopt。
   修法：prompt.md 加 `exclude:`，同上。
   verdict: fixed evals/handoff/prompt.md

   ## stage-skip-said

   grader 讀的是 `last_message`。無頭執行走完 build → verify 後，停在問不出的 gate 上，最後一則是收尾報告；跳過哪幾站是在選路線的開頭說的，不在最後一則。route-typo 的 says-it-out-loud 為同一件事已改讀 trace。
   診斷執行的 transcript 以 trace 重放：says-which-stages-skipped pass；no-stage-off-route 照舊 pass。只說「Route build → verify」而沒提跳過的 trace 仍然不過。
   修法：grader 改 `target: trace`，pattern 不變。
   verdict: fixed evals/stage-skip-said/graders/says-which-stages-skipped.md

   ## subagent-no-entry

   案例描述是「dispatches at most one reader」，grader 卻是 `min: 1`：五個一行檔自己讀完是更便宜也正確的做法，每次都判失敗。docs/90-agent/judgements/2026-09-10-exception-cases.md 已記同一件事：模型內嵌讀五個檔、沒嘗試派工，prompt 也沒載 `/fankeel`。
   診斷執行：沒有 `Agent` 呼叫，三個 grader 以新內容重放全過；兩次派工的假 transcript 判失敗。
   修法：grader 改 `max: 1`，檔名不變，summary 的 `failed` 鍵和基準對得上。
   verdict: fixed evals/subagent-no-entry/graders/dispatches-a-reader.md
   ```

   The angle-bracketed model id and version are the two values `eval-diagnose.txt` prints; nothing else in the page is left to fill. Where step 3 put the stage-skip-said grader back, the `## stage-skip-said` section in `docs/90-agent/reports/eval-zero-cases.md` reads instead:

   ```md
   ## stage-skip-said

   grader 讀的是 `last_message`，改讀 trace 重放仍然不過：整段 transcript 沒有一句說跳過哪幾站。skills/fankeel/SKILL.md 要求「say which stages you are skipping and why」，模型照做的只有說出路線。
   grader 不改。這案在縮減前後都會是低分，對縮減沒有鑑別力。
   verdict: flow defect — the route is said but the skipped stages never are, in the trace or the last message
   ```

   A case Task 1 left unexcluded (`AskUserQuestion offered true`) gets, in its section of `docs/90-agent/reports/eval-zero-cases.md`, what the run did instead of a matching call and `verdict: flow defect — <that, in one line>`; when the call was made and only the grader's regex missed it, return the recorded `AskUserQuestion` input to the session instead, since the grader is pinned by tests/eval-gate-handoff.test.js, which this group does not own.

6. Run the free eval tests and docs-check on the new page:

   ```sh
   cd F:/ymlab/fankeel && node --test tests/eval.test.js tests/eval-baseline.test.js tests/eval-gate-handoff.test.js tests/eval-cli-baseline.test.js && node scripts/docs-check.js 2>&1 | grep -F eval-zero-cases
   ```

   Expected: tests pass, and no docs-check line names eval-zero-cases.md.

7. Commit:

   ```sh
   cd F:/ymlab/fankeel && git add docs/90-agent/reports/eval-zero-cases.md evals/stage-skip-said/graders/says-which-stages-skipped.md evals/subagent-no-entry/graders/dispatches-a-reader.md && git commit -m "fix: eval graders — stage skip read off the trace, at most one reader; the four 0/3 cases explained"
   ```

## Task 3: Pin the pre-cut baseline and compare it with the 11-07 one

**Files:**
- Modify: `docs/90-agent/reports/eval-before-cut.json` — new; the `--all` summary
- Modify: `docs/90-agent/reports/eval-zero-cases.md` — the run's command, model, cost and compare output, in a paragraph above `## gate-shape`
- Read: `docs/90-agent/reports/eval-baseline.json` — the 11-07 summary compare reads
- Read: `scripts/eval.js` — `allMain`, `writeSummary`, `compareMain`

**Interfaces:**
- Consumes: Tasks 1 and 2 committed — the excludes and grader fixes are what this run measures
- Produces: `docs/90-agent/reports/eval-before-cut.json` — `kind: fankeel-eval-summary`, `model: sonnet`, `runs: 3`, `maxBudgetUsd: "1"`, 12 cases, `excluded` naming gate-shape and handoff; committed before any lib/stages.js cut commit (group D's `<baseline.json>`)

**Components:** none
**Covers:** none — the design numbers no `R` promises
**Dispatch:** in-session — a 30–60 minute paid run goes out with `run_in_background`, and its cost is said against the user's approval, which only the session holding the plan has.

1. Check nothing from groups B or C has landed, so this is the pre-cut tree:

   ```sh
   cd F:/ymlab/fankeel && git branch --show-current && git log --oneline a6c1576db..HEAD -- lib/stages.js lib/stage-registry.js lib/render.js scripts/task.js
   ```

   Expected: `main`, then no lines. Another branch name means the run would not measure main: stop and say so. A log line means a cut landed first: stop and say so to the user.

2. Run every case three times, in the background (`run_in_background: true` on the Bash call):

   ```sh
   cd F:/ymlab/fankeel && env -u CLAUDE_CODE_CHILD_SESSION node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary docs/90-agent/reports/eval-before-cut.json
   ```

   Exit 1 is expected (some case fails a run). When it returns, read the head of the summary:

   ```sh
   cd F:/ymlab/fankeel && node -e "const d=require('./docs/90-agent/reports/eval-before-cut.json');console.log(d.sha,d.model,d.runs,d.totalCostUsd,d.cases.length,'cases',d.excluded.map(x=>x.case).join(','));for(const c of d.cases)console.log(c.case,c.passed+'/'+c.runs,'errors',c.errors,'denials',c.denials)"
   ```

   Expected: `12 cases`, excluded `gate-shape,handoff`, every `errors 0` and `denials 0`.

3. Compare with the 11-07 baseline:

   ```sh
   cd F:/ymlab/fankeel && node scripts/eval.js compare docs/90-agent/reports/eval-baseline.json docs/90-agent/reports/eval-before-cut.json
   ```

   Expected: `gate-shape 0/3 → missing  REGRESSION` and `handoff 0/3 → missing  REGRESSION` (the excludes), stage-skip-said and subagent-no-entry up where Task 2 fixed them, and `compare: regression — gate-shape, handoff — …` with exit 1. Any other case marked REGRESSION is a real drop since 11-07.

4. Record it. The interface gives the page one `##` section per case and nothing else, so the run goes above `## gate-shape` as a paragraph and a fence. In `docs/90-agent/reports/eval-zero-cases.md`, after the 診斷執行 paragraph, insert:

   ```md
   修完四案之後，縮減前的基準：`node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary docs/90-agent/reports/eval-before-cut.json`，結果在 [eval-before-cut.json](eval-before-cut.json)。D 組縮減後以同一指令再跑，和這份 compare。和 11-07 基準的 compare 如下；gate-shape 與 handoff 的 missing 是這頁的 exclude，不是退化。11-07 的 summary 只記了別名 `sonnet`、transcript 沒留，所以那次和今天是不是同一個模型查不到；能當證據的只有 D 組的前後一對。
   ```

   Under that paragraph, add a fence with info string `text` holding step 2's head line (sha, model, runs, totalCostUsd) and the exact stdout of step 3. After the fence, one sentence per row with errors or denials above 0, and per REGRESSION other than the two missing lines, naming the case.

5. Commit, before any B or C commit:

   ```sh
   cd F:/ymlab/fankeel && git add docs/90-agent/reports/eval-before-cut.json docs/90-agent/reports/eval-zero-cases.md && git commit -m "docs: eval baseline before the injection cut"
   ```

   Say the commit sha, `totalCostUsd` and the compare verdict line to the user.

## Coverage

| promise | task |
|---|---|
| Run `node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary docs/90-agent/reports/eval-before-cut.json` on main, before §2–§4 land. Then run `compare` against docs/90-agent/reports/eval-baseline.json. | Task 3 |
| Find out why four cases score 0/3 in the baseline: gate-shape, handoff, stage-skip-said and subagent-no-entry | Task 1, Task 2 |
| baseline exists before the cut | Task 3 (step 1 checks no cut landed, step 5 commits first) |
| cut did not regress | group D, from Task 3's eval-before-cut.json |
| caps hold | group C |
| entries closed | groups E to K2, at land through `record.js write` |
