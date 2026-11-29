---
status: current
last_verified: 2026-11-29
source_of_truth: lib/stages.js, hooks/gate.js, hooks/gate-write.js, hooks/resume.js, hooks/guard.js, lib/handoff.js, lib/plain.js, lib/registry.js, lib/queued.js, lib/guard.js, scripts/gate-check.js, scripts/task.js, scripts/ledger.js, lib/plantasks.js, scripts/commit.js, scripts/land.js, lib/suite.js, lib/lenses.js, .claude-plugin/plugin.json
---

# Which injected rule is enforced, and by what

Every rule `lib/stages.js` injects — `ALWAYS`, then each stage's `rules` and its profile-dependent `when` rules — with what stops a breach of it.

Two columns, because they are two kinds of thing:

- **enforced by** fires whether or not the model remembers the rule: a hook that refuses or rewrites the call, or a refusal inside a script the stage cannot get past.
- **checked by** is a script that reports a breach when it is run. Nothing makes it run but the rule naming it, so a stage that skips the rule skips the check too.

`none — prose only` in the first column means the injected sentence is the whole mechanism. The last column says what the enforcer covers and, as plainly, what it does not.

The key is `always.<n>`, `<stage>.<n>` — the index into that stage's `rules` — or `<stage>.when.<profile key>`. The second column is the rule's first five words, with backticks, asterisks and pipes taken out. `tests/enforcement.test.js` computes both from `lib/stages.js` and fails on a rule with no row, a row whose rule has gone or moved, and a path in either enforcer column that is not on disk. It cannot check the last column: a hook that changes what it refuses changes a note here by hand.

Not in this table: the `INIT` rules of the `/fankeel` prompt (no stage yet), the controller rules `controlFor` adds for a stage agent, and `DESIGN_TO_BUILD` — none of them is `ALWAYS` or a stage's `rules`.

## The table

| key | opens with | enforced by | checked by | what it covers, and what it does not |
|---|---|---|---|---|
| always.0 | Never end a stage silently | `hooks/gate.js`, `hooks/gate-write.js` | `scripts/gate-check.js` | On a stage `stage.agents` names, the filed gate must pass gateProblem and ruleProblem in `lib/handoff.js`: option one naming the next stage or one on the route, a pause option, three options at least on the first question. gate-write tells the stage agent at its Write; gate.js refuses the ask. formatProblem (`lib/handoff.js`) also checks the header (the question's move, as in Survey→Plan, or →Design alone past 12 columns; `gateHeader`, `the destination alone`), the question head (`formatProblem`, `([A-Z][a-z]+) -> `; so the question head is the finished stage, `->`, the next stage, then the project and the task), option one (`Go to <NEXT>`, `Wrap up — 收工` at the route's end, or `Back to <STAGE>` only for an earlier stage on the route) and option two (`Stay in`/`Back to <STAGE>`); `hooks/gate.js` sends a difference it can fix — the header, option one's case, or on a controlled stage the file's own gate in place of a copy that drifted — through `updatedInput`, and lists every problem it still finds in one refusal (formatProblems in `lib/handoff.js` in the main session, gateErrors in `lib/stagegate.js` for a stage agent's filed gate), while gateProblem and ruleProblem still cover the pause and the three options. In session, a gate under three options earns a message (thinGate), not a refusal. Not checked: `(Recommended)` and a stage that ends in prose — it calls neither hook. |
| always.1 | Background belongs in the option | `hooks/gate.js`, `hooks/gate-write.js` | `scripts/gate-check.js` | A stage agent's filed gate only: proseProblem in `lib/plain.js` refuses a sentence over 160 columns in any question, label, description or pause line. shapeProblem in `lib/handoff.js` also refuses a question containing `\r` or `\n`, so the stem must be one line; nothing is checked in session. |
| always.2 | Say what you actually did | none — prose only | none | `hooks/title.js` writes the model, version and effort into every fankeel or bare-named dispatch's description, and `hooks/dispatch-gate.js` asks the user past `dispatch.inflight`; neither checks that the count and the model were said. |
| always.3 | Write CJK characters directly in | `hooks/gate.js`, `lib/cjk.js` | none | On every AskUserQuestion, gate.js calls `askSlip` in `lib/cjk.js` and refuses the question once, naming the character, when a rare CJK character slipped in; the same text asked again goes out. It catches the slipped character, not a `\uXXXX` escape as such, and reads no other tool input. |
| survey.0 | Before creating anything, run and | none — prose only | none | `scripts/survey.js` is the scanner the rule names; nothing records that it ran. |
| survey.1 | Map: quote node {{MAP}}'s ran: | `scripts/task.js` | none | `task.js stage survey` runs `scripts/map.js` and prints its first line under `ran:` (2026-11-29 patrol §2); `start` and a controlled stage's brain get none, so the rule keeps the command for them. Nothing checks it was quoted, or the planned-not-built pages read. |
| survey.2 | fankeel itself: run its scripts, | none — prose only | none | — |
| survey.3 | Read whatever documents this area; | none — prose only | none | — |
| survey.4 | Get the one-line ask confirmed. | none — prose only | none | The confirmation is a gate answer like any other. |
| survey.5 | Scope from the tree before | none — prose only | none | `hooks/dispatch-gate.js` asks the user before Agent calls past `dispatch.inflight`; one reader per lens and the path:line check are not checked. |
| survey.6 | Read the fankeel-survey skill on | `scripts/task.js`, `hooks/gate.js`, `hooks/gate-write.js` | none | The route verb refuses a route that drops a stage the class said at start holds, and ruleProblem in `lib/handoff.js` refuses a stage agent's gate option naming a lighter class. Raising the class is not checked. |
| survey.7 | Output: one line per finding, | `hooks/gate.js`, `hooks/gate-write.js` | `scripts/gate-check.js` | A patrol survey only: the patrol checks in `lib/handoff.js` hold the gate until every open TODO entry has its line with a disposition, in session (reportProblem) and on a stage agent's gate alike. The line shape and the 120 words are not checked. |
| design.0 | ## Situation confirmed, then the | `hooks/guard.js`, `lib/situation.js` | none | guard.js refuses a fankeel-mockup dispatch until situationProblem in `lib/situation.js` finds the task's design.md `## Situation` with its `confirmed:` line. A design without a mockup is not held to it at the dispatch, but front-end edits are held by `hooks/guard.js` whatever `design.mockup` says: every Write/Edit of a `station-ui/**` file or a `.fankeel/render.json` page's `src` (less `untraced` globs; frontendFile in `lib/situation.js`) is refused unless design.md has a confirmed `## Situation` and a block table, or — when the edit adds no `data-block` the file lacked — a `fix: <page>#<block> · Q<n> — <what>` line (frontendProblem). The gate itself is always.0's; nothing checks the yes came before the next stage. |
| design.1 | Cut whatever the stated ask | none — prose only | none | — |
| design.2 | Name what would prove it | none — prose only | none | — |
| design.3 | Check the approach against .fankeel/map.md | none — prose only | none | — |
| design.4 | Two or more rows sharing | none — prose only | none | `scripts/task.js` route adds `plan` when asked; nothing asks. |
| design.5 | Read the fankeel-design skill on | `hooks/gate.js`, `hooks/gate-write.js` | `scripts/gate-check.js` | the design report has no `- design-review: ...` line |
| design.6 | Output: the approach in one | none — prose only | none | — |
| design.when.design.mockup | Mockup first: one page at | none — prose only | none | Not held: nothing makes the mockup come before the approach. What `hooks/guard.js` does refuse is the opposite order — a fankeel-mockup dispatch before `## Situation` is confirmed (hooks/guard.js:401-404) — and, through entryProblem in `lib/situation.js`, a dispatch whose last `## Situation` has no `mockup:` line, says `none`, says `sketches` without a `direction sketch:` prompt or `direction:` line, or says `phone no` for a phone frame. rulesFor drops it on a stage agent's design, which has no agent that can write a page. |
| plan.0 | Write {{PLAN_DIR}}/<date>-<topic>.md, headed by the | none — prose only | `scripts/ledger.js` | lint refuses a plan with no `**Spec:**` line and reports a header with no `## Risks`. Global Constraints are not checked. |
| plan.1 | A task is the smallest | none — prose only | `scripts/ledger.js` | lint in `lib/plantasks.js` reports more than FILE_CAP (3) Modify files, more than READ_CAP (1500) lines, and a file three or more tasks write. Whether a task carries its own test cycle is not checked. |
| plan.2 | Every step holds the actual | none — prose only | `scripts/ledger.js` | lint reports a language fence naming no file from its task's Files block. TBD, "add appropriate error handling" and "similar to Task N" are not scanned. |
| plan.3 | Before the gate: re-run task.js | `scripts/task.js` | `scripts/ledger.js` | `task.js stage plan`, with a plan newer than `started` on disk, runs `task.js intends` and `ledger.js lint` on it and prints each first line under `ran:` (2026-11-29 patrol §2). Nothing makes the re-run happen before the gate, nothing holds a lint that is not clean, and nothing records that the reviewer went out. |
| plan.4 | Every ## Task N: carries | none — prose only | `scripts/ledger.js` | groups and ready fail closed on a task with no Files block and keep a group with an undeclared Interfaces block off workflow; lint reports an implementer effort other than high or xhigh. A missing Dispatch line is not reported. |
| plan.5 | Read the fankeel-plan skill on | none — prose only | none | — |
| plan.6 | Output: one line per task | none — prose only | none | — |
| build.0 | Do not stop where the | none — prose only | none | — |
| build.1 | From a plan: node {{LEDGER}} | `scripts/ledger.js` | `scripts/review-check.js` | complete refuses a call with no note, a `--range` that would not read back, and — where `.fankeel/render.json` names, or `kindOf` detects as UI (any .css/.html/.tsx, or a .js with DOM evidence), the files a range touched — a page range without a render review whose first line is `disposition: ship`. Where `.fankeel/suite.json` declares a non-empty `task` tier, it also refuses a call with no `--range`, and one whose range's last sha has no passing run in `task-check.json` (see 任務交件聯鎖 below). Outside render.json and a task tier, a completion with no range is accepted, and that a reviewer ran first is not checked; review-check prints the mechanical half of the review when the reviewer runs it. |
| build.2 | Decide, record Ruling:. Stop where | none — prose only | none | `scripts/ledger.js` ruling records one; nothing requires it, and nothing stops an irreversible step. |
| build.3 | Every changed line traces to | none — prose only | none | — |
| build.4 | A new document is the | none — prose only | none | — |
| build.5 | Read the fankeel-build skill on | none — prose only | none | — |
| build.6 | Output: one line per file, | none — prose only | none | — |
| verify.0 | Run node {{SUITE}} --session <id> | none — prose only | none | Not at verify: land.9's refusal is what a skipped or red suite meets later. |
| verify.1 | Check that what you claimed | none — prose only | none | — |
| verify.2 | Half-built or needing a test: | none — prose only | none | — |
| verify.3 | Run node {{DOCS_CHECK}} and name | none — prose only | `scripts/docs-check.js` | Reports dead references when run; naming the page this change made false is judgement. |
| verify.4 | A coverage claim states its | none — prose only | none | — |
| verify.5 | Before the question, one read-only | none — prose only | `scripts/gate-check.js` | Exits 1 when the first `adversary:` line says it has not returned; a keyword match on that one line, so an adversary that was never dispatched is not caught. |
| verify.6 | Read the fankeel-verify skill on | none — prose only | none | — |
| verify.7 | Output: the command and the | none — prose only | none | — |
| verify.when.security.local | security.local: run node {{SECURITY_LOCAL}} before | none — prose only | `scripts/security-local.js` | The security lens's first pass on a local model, when run. |
| audit.0 | Quote the ran: lines for | `scripts/task.js` | `scripts/docs-check.js`, `scripts/residue.js` | `task.js stage audit` runs both and prints each first line under `ran:` (2026-11-29 patrol §2); quoting them, and running them when none is in view, is prose. |
| audit.1 | Fortnightly, node {{DOCS_AUDIT}} runs the | none — prose only | `scripts/docs-audit.js` | `scripts/orient.js` prints an `audit:` line when the last run is over the window; nothing makes the deep pass run. |
| audit.2 | package.json: fankeel? Its scripts, not | none — prose only | none | — |
| audit.3 | One read-only adversary, one workflow | none — prose only | none | — |
| audit.4 | Read the fankeel-audit skill on | none — prose only | `scripts/todo-check.js` | todo-check reports a TODO link a move left dead, when run. |
| audit.5 | Output: worst-first, one line per | none — prose only | none | — |
| land.0 | Commit: type: what changed under | `scripts/commit.js`, `scripts/land.js` | none | Only where the profile sets `commit.format`: every block of a commit file commit.js lands, and land.js's merge subject, are refused when the subject misses it (formatMiss). An in-session `git commit` passes through neither, and the bullets are not checked. |
| land.1 | Close the TODO entries only | none — prose only | `scripts/todo-check.js` | `scripts/record.js` write prints, after `filed:`, the `todo.js done` line for each entry the task named; nothing checks they ran. todo-check reports a TODO that is no longer an index. |
| land.2 | Set last_verified on checked pages; | none — prose only | none | `scripts/map.js` rewrites the map when run; nothing checks that `last_verified` moved. |
| land.3 | 做了什麼: one line per thing | none — prose only | none | — |
| land.4 | 還剩什麼: 收工清單, verbatim. | none — prose only | none | `scripts/task.js` writes the 收工清單 to `queued.sh` when there is anything on it and prints each line when `task.js stage land` runs; nothing checks that the report copies it. |
| land.5 | Option one stands the task | none — prose only | none | `hooks/carry.js` offers an entry a `/clear` left active back on the next session's first prompt — a repair after the fact, not a refusal. |
| land.6 | Integration — {{PROFILE_LAND}}. | none — prose only | none | — |
| land.7 | Read the fankeel-land skill on | none — prose only | none | — |
| land.8 | Gate: 收工, open, record.js session | none — prose only | none | — |
| land.9 | Output: node {{SUITE}} --session <id> | `scripts/task.js` | none | The land verb refuses through blocker in `lib/suite.js` (scripts/task.js:2264-2265): no record, a red one, a fast one, or code changed since its sha. Not held: a project with no test command and no declared tier (blocker returns null with no command and no daily tier, lib/suite.js:692), a red run whose failures were red at base too (:695-701), and a land that never runs the land verb. The output shape is not checked. |
| land.when.land.archivePlan=true | A plan that chose an | none — prose only | none | — |
| land.when.!land.archivePlan | A plan that chose an | none — prose only | none | — |
| land.when.land.archivePlan=cited | A plan that chose an | `scripts/archive.js` | none | — |

## 已由腳本擋，逐列重判（2026-11-29）

The 2026-11-29 reader table classed eight rules 已由腳本擋 — a hook already blocks it, the text only repeats it. Re-judged row by row against this page ([inject-verdicts](../judgements/2026-11-29-inject-verdicts.md)): none is blocked whole, so no rule text shrank for it, and each keeps the half no hook reaches. C11–C14 are printed once at stage entry (scripts/task.js:913, :920-922), not per prompt, so they are not in the table above (its `Not in this table` line).

| row | rule | the half a hook blocks | the half nothing blocks | verdict |
|---|---|---|---|---|
| C11 | AWAY_RULE (lib/stages.js:706) | Once `task.js away` set `leavingAt`, hooks/away-deny.js:83-89 denies the permission prompt and queues it; :43-52 returns null, and nothing is denied, while away is unset. | Running `task.js away` when the user says they are leaving; never writing that a gate passed, never answering one. | half — text stays |
| C12 | PREANSWER_HOLD (lib/stages.js:702) | hooks/gate.js:202-207 preanswerFor answers a single-question gate the pre-answer names, and refuses the rest after a handover. | Writing the report and gate as always with exactly one `(Recommended)`; a means the spec and plan do not name is asked about, and its refusal noted with `task.js note "later: …"`. | half — text stays |
| C13 | GATE_REPORT_RULE (lib/stages.js:659) | hooks/gate.js:775-779 refuses a stage gate while the report file is missing; a controlled stage gets no copy (lib/stages.js:665). | That the report's `json gate` block holds the questions actually asked. | half — text stays |
| C14 | FOUND_RULE (lib/stages.js:634) | scripts/task.js:1277 refuses a forward `task.js stage` while a `found:` item names no TODO id (foundRefusal, :1047). | A problem met on the way that never reaches a `found:` line. | half — text stays |
| design 1 | design.0 | hooks/guard.js:401-404 refuses a fankeel-mockup dispatch, and hooks/guard.js:518 a front-end edit, until `## Situation` is confirmed. | A design with no mockup and no front-end edit: confirming the Situation first and waiting for a yes. | half — text stays |
| design M | design.when.design.mockup | Nothing: hooks/guard.js:401-404 holds the opposite order, Situation before mockup. | Drawing the mockup before the approach. | not blocked — necessary |
| plan 5 | plan.4 | Nothing for the three blocks: lib/plantasks.js:1200-1202 reports only a fence naming no Files path; scripts/ledger.js:387-388 serialises a task with no Files block and says so; a missing Dispatch line is not reported. | Every task carrying Files, Interfaces and Dispatch. | not blocked — necessary |
| land 10 | land.9 | scripts/task.js:2264-2265 refuses the land verb through `suite.blocker`. | No test command and no daily tier (lib/suite.js:692 returns null), a base already red (:695-701), and a land that skips the verb. | half — text stays |

## 換站順序

The order from one stage's last message to the next stage's first, and what holds each step. Why it is this order: [2026-11-11 plan handover](../../03-decisions/2026-11-11-plan-handover.md).

| step | what happens | held by |
|---|---|---|
| plain | The four lines of the gate's `plain` — 做了什麼、結果、要你決定、還沒驗過或有風險 — shown in the question card, under the first question, one part per line. The session does not print them. | `hooks/gate.js` reads them from the report's `json gate` block and appends them to the first question through `updatedInput` when it lets through a stage gate that matches the report's, or that the hook set right from it; a question that already ends in them is left as it is. A malformed `plain` is refused in the one refusal that lists every problem. No transcript is read. |
| gate | The stage's gate, asked with AskUserQuestion. Once answered it is recorded as `gateAnswered: {stage, at}` by `registry.gateClose`. | `hooks/gate.js` checks the question; `hooks/resume.js` calls `registry.gateClose` when it is answered. |
| handover | On the plan gate only — the design gate where the route has no plan — and not a second question: the gate's options are `Go to Build — 交棒，之後全部走 Recommended (Recommended)`, `Go to Build — 每站照問`, `Stay in Plan`, `暫停 Plan` (`HANDOVER_ASK` in `lib/stages.js`). The first writes a preanswer for every stage on the route and `handoverAt`; the second writes neither. | `hooks/resume.js` writes both when option one is the answer; `lib/handoff.js` takes `每站照問` as the gate's option two. With no pre-answer on the task, `hooks/gate.js` refuses a plan gate that leaves one of the four labels out (`handover-labels`, `handoverMissing` in `lib/stagegate.js`; a stage agent's gate through `gateErrors`), and at plan every prompt's option-one rule names the handover label (`handoverNextLabel` in `lib/stages.js`; design's block has no room, so there the refusal carries the labels). |
| stage | `task.js stage <next>` moves the task on and clears `gateAnswered`. | `scripts/task.js` refuses a later stage while `gateAnswered.stage` is not the stage the task is at: exit non-zero, stage unchanged. Back to an earlier stage, and `down`, are not held. |
| hands | `task.js stage build` prints the hands question when the plan has a task the user does with their own hands; it is asked before the first dispatch and always carries `晚點做，記到收工清單 (Recommended)`. Chosen, each such task gets a TODO entry and a `later:` note, listed in `queued.sh` when land opens. | `hooks/gate.js` answers it after a handover when it is one single-choice question with exactly one option ending in `(Recommended)`. |

### Handover, preanswer and away

| | handover | preanswer | away |
|---|---|---|---|
| set by | the plan gate's first option | `task.js preanswer <stage>...` | `task.js away`, or the leaving question's third answer, `要離開，後面的站自己過` |
| writes | a preanswer for every stage on the route, and `handoverAt` | a preanswer for the stages it names | a preanswer for the stages it names, else every stage on the route, and `leavingAt` |
| stage gates | answered with the one label the report marks `(Recommended)` | the stages it names, answered the same way | answered the same way |
| in-stage and hands questions | one single-choice question with exactly one `(Recommended)` option takes it; any other, and a judgement's question, is asked | asked | with a preanswer, answered like handover (one single-choice question with exactly one `(Recommended)` option takes it); a question it cannot answer is refused (`away-unanswered`) with an instruction to take the recommended option itself and note it with `task.js note "later: ..."` for the 收工清單; a judgement's question is still asked; held (`away-hold`: the turn ends, the question is asked again at the user's next message) only when the user answered only 要離開 and picked no automatic route |
| push, delete, merge, launch, rules | `deny`, queued in `stopped`, the reason opening `fankeel: queued after the plan-gate handover`; except land's merge (`land.js merge`, `git merge main`) under profile `land.integration: merge`, and the task's own `land.js clean` once the merge is proven | `ask`, as before | `deny` and queued, the reason opening `fankeel: queued while you are away`; when both are set, this is the reason given |
| cleared by | a new task, or `down`; not the user's next message | a new task, or `down` | the user's next message clears `leavingAt` and the queue; the preanswer stays until a new task or `down` |
| `queued.sh` | written when `task.js stage land` runs, with the `later:` notes, and the land report lists each line; the user's next message also writes it, then empties `stopped` | only the `later:` notes, written when `task.js stage land` runs | written at the user's next message, and when `task.js stage land` runs |

## 任務交件聯鎖

The `task` tier of `.fankeel/suite.json` ([development.md](../../01-guide/development.md), `## The task tier`; why: [2026-11-16 task check](../../03-decisions/2026-11-16-task-check.md)). It is not a `lib/stages.js` rule, so its rows are not keyed: each step of the interlock, what holds it, and what that leaves open.

| step | held by | what it covers, and what it does not |
|---|---|---|
| baseline | none — prose only (`skills/fankeel-build/SKILL.md`) | `scripts/suite.js` `--task-baseline` writes `baseline` into `task-check.json`; nothing checks that build ran it. An entry with no baseline counts as red when it is red. |
| brief | none — prose only (`scripts/ledger.js`) | The brief lists the tier's commands when the tier is non-empty; that the implementer ran them is not checked. |
| per-task check | none — prose only (`skills/fankeel-build/SKILL.md`) | `scripts/suite.js` `--task` runs the entries the range touched, records a run under the range's last sha, and exits 1 on `red`, `grew` or a blocking comment. `timeout` and `held` are listed and pass. |
| comments that switch a check off | `lib/lenses.js` | `suppressionsFor` reads the lines the diff adds, plus any touch of a check's settings file (deletions included), and blocks whole-file, no-rule, no-reason and unnamed settings changes, and, in `suite.js --task`, a `bans` row taken out of `.fankeel/suite.json` without a reason under `retired`; a named, reasoned single line is listed. A test's `.skip` is not read. |
| completion | `scripts/ledger.js` | `complete` refuses no `--range`, and a range whose last sha has no run with `ok: true`. It holds only plan tasks, only where the tier is non-empty; a task with no plan file is not held in the first version. |
| five red rounds | `scripts/ledger.js` | No ruling passes a red task: the completion refusal above still stands, so the task stays open. That build moves on to tasks not depending on it is prose only. |
| verify | none — prose only (`skills/fankeel-verify/SKILL.md`) | Verify's "Always run" reads the tier when declared; with no tier it keeps the name convention. |

## 守門 hook 當掉時

What a hook in `.claude-plugin/plugin.json` does to the tool call when the hook itself fails — cannot start, runs past its `timeout`, or exits with a code it has no meaning for. Decided 2026-11-26 (TODO guard-22, the user's answer: 只有 guard 擋下). `tests/guard-onfailure.test.js` fails when a guard.js entry loses the key or any other hook gains one.

| hook | onFailure | when it fails | why |
|---|---|---|---|
| `hooks/guard.js`, its three `PreToolUse` entries (`Edit\|Write\|NotebookEdit`, `Bash\|PowerShell`, `Agent\|Task`) | `"onFailure": "block"` | the tool call is refused, in Code Mode and outside it | guard.js is what keeps writes in scope, read-only agents from writing and stage agents in their lane; a guard that fails open is no guard. The cost, accepted: a guard.js bug, or a 5-second timeout on a loaded machine, refuses every Edit, Write, NotebookEdit, Bash, PowerShell, Agent and Task call in the session until it is fixed. |
| every other hook | not set | the default: the call goes on to the permission check; in Code Mode a timeout refuses and any other failure goes on | they record, brief, restate or count; none of them is the only thing standing between a call and a breach, and `hooks/stop.js` keeps its exit 0 on every path. |

`onFailure: "block"` on a command hook is Claude Code 2.1.295 and later (changelog: "Added `onFailure: "block"` for command and HTTP hooks"); 2.1.329 made Code Mode follow it. `claude plugin validate` on 2.1.332 accepts `"continue"` and `"block"` and refuses any other value. Not checked: what a CLI older than 2.1.295 does with the key — the plugin declares no minimum version (TODO plugin-2).
