---
status: current
last_verified: 2026-11-29
source_of_truth: hooks/brief.js, lib/render.js, lib/stages.js, hooks/carry.js, lib/plantasks.js, lib/requires.js, lib/usage.js, lib/prices.js, scripts/judge.js, scripts/await.js, scripts/commit.js
---

# Subagents

What a subagent is told when it starts, and why the return value is the expensive half.

A subagent starts with its own context and none of the parent's. The per-prompt
injection never reaches it — that rides on the user's prompt, and a subagent does
not have one. So a `SubagentStart` hook hands it a brief instead: the task,
the files that task has touched, and what its return value costs. A build
implementer receives a second brief beside it, a file `ledger.js brief <n>`
writes from the plan; the hook's brief says which task and which files, the
task brief says what to build.
Background subagents get the same brief. One started with an isolated context
does not, which is Claude Code's decision rather than something to work around.
A **Workflow** agent gets it too, byte for byte, and its `agent_type` reads
`workflow-subagent` — a value no test here had ever seen. That the brief arrives
at all was assumed until 2026-09-04 and is measured now: `tests/brief.test.js`
asserts the hook process's stdout and stops there, so two cells were asked to
reproduce whatever had been put in front of them, with no needle in the prompt to
find — a third never launched, and a cell that did not run is not a result
([reports/2026-09-04-subagent-brief-probe.md](../reports/2026-09-04-subagent-brief-probe.md)).

## The eighteen agents this plugin defines

Eighteen subagent types are not just described in prose — they are declared as
`agents` in `.claude-plugin/plugin.json` and shipped as files under `agents/`:
`fankeel-reader`, `fankeel-judge`, `fankeel-reviewer`, `fankeel-verifier`, `fankeel-fixer`, `fankeel-brain`, `fankeel-render-reviewer`, `fankeel-mockup`, `fankeel-slimmer`, `fankeel-init-scout`, `fankeel-writer`, `fankeel-implementer`, `fankeel-mutator`, `fankeel-mover`, `fankeel-retro`, `fankeel-researcher`, `fankeel-planner` and `fankeel-todo-writer`.
`fankeel-researcher` is the one that reaches the web: `tools: [WebSearch, WebFetch, Read, Write]`, and its one write is the research file it returns the path of.
Four of them — `fankeel-render-reviewer`, `fankeel-slimmer`, `fankeel-init-scout` and `fankeel-retro` — carry `tools: [Read, Grep, Glob, Bash]`; `fankeel-reader` and `fankeel-reviewer` list those four plus `LSP`, the read-only language-server lookup that finds definitions, references and callers across files where a language-server plugin is installed; `fankeel-judge` lists those four plus `Agent`. Edit, Write and
NotebookEdit are simply absent from every one of those lists, so calling any of them to change
a file is refused by the harness rather than left to a rule somebody has to
remember. Bash stays on the list for `git` — and, for the reader and the
reviewer, this plugin's own read-only scripts, the reviewer's `node --test` on the
one file its prompt names included — a named residual rather than a claim that
any of them cannot write anything.

`fankeel-verifier` is no longer the only agent carrying `Write` —
`fankeel-fixer` does too, with `Edit` beside it and no `Bash` at all,
for reference-page corrections and small fixes that need no test run. The
verifier adds `Write`, because verify's per-task verifier writes its evidence rows
to a file and returns the path — what that keeps the rows out of is a
Workflow's join, not this session's context, which a return value never
reaches anyway. `fankeel-brain` carries `Write` for its handoff — and on `build` its commit file, and on `design` and `plan` the one plan bucket file — `docs.json`'s `role: plan` bucket, `docs/plans/` where none is declared — its brief names and that file's commit file:
the report and gate block a controller hands on by path rather than retyping
(the `stage.agents` section below). `Write` is matched by `guard.js`'s `PreToolUse` hook,
whose matcher is `Edit|Write|NotebookEdit`. `Bash` is matched now too:
`.claude-plugin/plugin.json` registers `hooks/guard.js` a second time,
matcher `Bash|PowerShell`, and it denies a command that writes files —
`lib/guard.js`'s `writesFiles` — when `agent_id` is set **and** `agent_type` is
`fankeel-reader`, `fankeel-reviewer`, `fankeel-judge`, `fankeel-render-reviewer`, `fankeel-slimmer`, `fankeel-init-scout` or `fankeel-retro`; it also denies the main thread's writing command (no `agent_id`) while the task's stage is a controlled one. The id is the half that
says this is a subagent at all: the main thread of a session started with
`--agent` carries the type without it and must be able to write, so the id is
checked in the same condition as the type (`hooks/guard.js:183`, `if (payload.agent_id && readOnlyAgentType(payload.agent_type) && writesFiles(command) && !scratchOnly(command)) {`); a command that writes only under the subagent's own scratch directory is allowed (`hooks/guard.js:150`).
Before any of that, `hooks/guard.js` stops unless the dispatching session has an
active registry entry (`hooks/guard.js:197`, `if (!mine || mine.active !== true) {`; the block only lets a commit through).
The return applies only to a session with no active entry at all, one that never
sent `/fankeel`; a session that has sent it has an active `init` entry
(`hooks/inject.js` writes it), so its read-only subagents are denied.
[collisions.md](collisions.md)
carries what that denylist actually matches, not restated here. Sixteen of
the eighteen agents hold `Bash`; `fankeel-fixer` and `fankeel-researcher` are the two that do not —
the fixer because it edits the file itself rather than returning something for the
parent to run a test against, the researcher because the web and its one file are all it needs. `tests/agents.test.js` names every writer as an
exemption, each with its argument beside it, rather than dropping the assertion.
`fankeel-mockup` carries `Edit` and `Write` for the mockup page it draws under
`.fankeel/build/` and the one block a tuning request names, and `Skill`, to
load the design skill its prompt names.

`Edit|Write|NotebookEdit` carries a second check besides the collision guard
just described: when `agent_id` is absent — the main thread, read the same
way the `Bash|PowerShell` matcher above reads it — and the task's own stage
is on `stage.agents`'s list, an `Edit`, `Write` or `NotebookEdit` from the
controller is denied outright (`hooks/guard.js:302`, `if (!payload.agent_id && WRITE_TOOLS.has(payload.tool_name) && !asksBrief(root, targetOf(payload)) && !inScratch(root, scratch, targetOf(payload))) {`),
ahead of both `guard` mode and the collision guard below it. That ordering is
deliberate: the check runs before `guardMode(mine)` is even read
(`hooks/guard.js:418`, `if (!guardMode(mine)) return;`), so a controller set
to `guard: off` is not exempt from it. `Bash` and `PowerShell` are
deliberately left out of the set it tests, since a read-only command must pass (`hooks/guard.js:30`, `const WRITE_TOOLS = new Set(['Edit', 'Write', 'NotebookEdit']);`):
the controller still has to run `scripts/task.js` to dispatch, relay a path
and ask — and, on `build`, `design`, `plan` and `verify`, `scripts/commit.js` — and those run through `Bash`;
the matcher above, not this one, governs them, and refuses the controller's command only when it writes.
A `fankeel-brain` `Write` or `Edit` under `.fankeel/build/task-*/` is checked too
(`hooks/guard.js:307`, `if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') {`): when the task directory it targets is not the
one `handoff.dirFor` gives for its own session's record, it is denied, and the
reason names both directories (`lib/guard.js:1591`, `return 'fankeel: a fankeel-brain writes only under its own session\'s task directory. '`).
Inside a task, a `Write` or `Edit` of a front-end file — `station-ui/**`, or a `.fankeel/render.json` page's `src` that its `untraced` globs do not exclude (`lib/situation.js:209-216`, `if (f.startsWith('station-ui/')) return true;`) — is refused too (`hooks/guard.js:370-379`, `if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') {`, then `frontendSituationReason` at `hooks/guard.js:518-550`), unless design.md has a confirmed `## Situation` with a block table, or a `fix: <page>#<block> · Q<n> — <what>` line (`lib/situation.js:186`, `const FIX = /^fix:\s*([A-Za-z0-9_.-]+)#([A-Za-z0-9_-]+)\s*[·・]\s*(Q\d+)(?![A-Za-z0-9])\s*—\s*\S/;`); the Situation and table are needed only when the edit adds a `data-block` the file did not have. It runs before `guardMode(mine)`, so `guard: off` does not exempt it; it tests no `agent_id`, so it reaches subagents too; and it does not check `NotebookEdit`.

A fourth entry, matcher `Agent|Task` — both names, because which one the
host sends for the subagent tool was not verified when it was added — sends
every subagent dispatch through `hooks/guard.js`
as well. It denies two kinds. One is a dispatch with no named `model` (missing, empty or
`inherit`) whose type is `general-purpose`, `claude` or none at all (`MODEL_LESS`,
`hooks/guard.js:44`; the check is at `hooks/guard.js:360`), while a task is in
progress — an active entry with a non-empty `task`, so the `/fankeel-ask` and
init placeholders pass: such a call runs on the session's own model. The other is a `fankeel-brain` (with or without the
`fankeel:` prefix) dispatched while the task's own stage is not on
`stage.agents`'s list. A stage agent run for a stage nobody handed to one
writes a gate the running session never reads: that session is not the
controller for the stage, so it never opens the handoff file at all and asks
its own question directly instead — what happened at `design` on 2026-09-23.
The reason it gives names the stage and the list and says to do the stage in
this session. Every other subagent type passes (a `fankeel-mockup` is checked
for its own situation), and a profile that cannot be
read lets the dispatch through.

`fankeel-writer`, `fankeel-implementer`, `fankeel-mutator` and `fankeel-mover`
are a stage's hands, one per kind of write, and each replaces a
`general-purpose` implementer its stage used to send (`lib/stages.js`,
`STAGE_AGENTS`; `docs/99-archive/2026-10-02-docs-writer-design.md`). The
writer rewrites one page under `docs/01-guide/` or `README.md` for a person.
The implementer builds one plan task. The mutator applies one mutation, runs
one `node --test` command and restores the file, with `Read`, `Edit` and `Bash`
only. The mover runs a `git mv`, a merge or a deletion it is given, with `Read`
and `Bash` and no `Edit` or `Write`. All four record what they read with
`context.js add` when the prompt names a session id.

`fankeel-todo-writer` files one problem a stage met as a TODO entry the
moment it is met. A stage report ends with a `found:` block, one `- ` item
per problem, and `task.js stage` refuses to leave a stage while an item names
no TODO id (`foundGaps` in `scripts/record.js`); the refusal names this agent.
For a task whose TODO cites judgements or the user's words it also refuses to
leave survey while `reads:` misses a judgement, design while `upstream:` is
missing or disagrees with a re-run `tally` of its reply file, and verify without a
`| 上游 path:行 | 證據 |` table (`upstreamRefusal` in `scripts/task.js`).
A stage agent or the controller sends one writer per problem, with its
`path:line` and the project root. It lists the open entries with
`todo.js list`, returns `dup: <id>` when one already says it, and otherwise
runs `todo.js new` — with `--from <judgement>` for each judgement the problem
cites, fixing every `MISSING:` line it prints and running it again — and returns
`filed: <id>`; `refused: <why>` is the third answer. It carries `tools: [Read, Grep, Glob, Bash]` at `model: sonnet`,
effort `low`, and its `Bash` runs those two commands and nothing else. It is
not on `guard.js`'s read-only list (`READ_ONLY_AGENTS` in `lib/guard.js`),
because `todo.js new` writes the entry file.

Effort for one dispatch is the call's own `effort` parameter. A probe on
2026-10-15 sent two `fankeel:fankeel-reader` dispatches on opus, one with
`effort: "high"`: its `agent-*.prefix.json` carried `effortValue: "high"`,
and the control's carried `medium`, its agent file's own. So an implementer
and its reviewer go out with `effort: "<the field>"` when the task's
`**Dispatch:**` line names one, and a brain with `effort: "high"` or
`"xhigh"` when the controller, judging that the stage needs deep thought,
asked the user first and the user said yes (`controlRules` in
`lib/stages.js`). The six `-high` and `-xhigh` copies of the brain,
implementer and reviewer files that stood in for the parameter were deleted
that day, with the script that wrote them. A transcript written before then
still names them, and `baseAgent` in `lib/agentfile.js` still reads such a
name as its base.

Three of the eighteen are dispatched only by a stage agent: `fankeel-mover`,
`fankeel-mutator` and `fankeel-writer`. They exist because a stage agent
cannot `Edit`. A stage run in the session does that work itself: audit and
land move their own files, verify there has no mutation step, and build and
audit write their pages for a person directly — so a project that keeps
every stage in the session never sends them. `fankeel-init-scout` and
`fankeel-slimmer` are sent by `fankeel-init` alone. The ruling on each is
[the 2026-10-15 decision](../../03-decisions/2026-10-15-unused-agents.md). `fankeel-retro` is sent at `land` after every export, the user picking `匯出並回顧` being the one yes it needs (land-8), and by `/fankeel-retro-all`, one per bundle with no retro filed.

`fankeel-reader` runs at `model: sonnet` by default — the profile's
`dispatch.floor`, which the survey, verify and audit skills ask their reader
fan-outs to use (verify's go out on `opus` at least for an architectural task; survey's stage rule names the type, no
model) — a `subagent_type`
that is structurally read-only standing in for what those dispatches used to
send as `general-purpose`.

`fankeel-researcher` runs at `model: sonnet` and is sent for a question only
the web answers: by survey and design (`STAGE_AGENTS` in `lib/stages.js`, the
stage agent's `## Tools`, and each stage's skill) and by the judge, for one
checklist line. It writes its sources and analysis to one file and returns the
conclusion and that path — the length stays out of the parent's context.

`fankeel-judge` runs at `model: fable` by default — the profile's
`judge.model` — and answers a different kind of
question: the in-stage question that would otherwise stop the stage to ask a
person — design's one question at a time, survey's class, plan's split,
build's stop-and-ask — and its reading is done by the readers it sends, not by
itself. No
stage carries a rule for it any more: it runs when the user types
`/fankeel-ask`, and [the skill](../../../skills/fankeel-ask/SKILL.md) carries
the whole procedure from there. `lib/render.js`'s `renderBrief`, which
`hooks/brief.js` calls, gives it one line the reader's brief does not carry,
when `payload.agent_type` is `fankeel-judge`: *answer once; the parent will
not message you again.* When profile `dispatch.workflow` is true, the judge instead pipes its readers as a JSON array to `scripts/fanout.js ask`, returns `workflow: <path>`, and the controller messages it once `Workflow returned:` with the readers' results (`lib/render.js:1005`, `scripts/fanout.js`). It leaves out two return rules for the judge only. One is "You do not
dispatch subagents of your own" (`RETURN_RULES[2]`), because
the judge aims for three rounds: it writes a checklist and, in that same
response, sends as many `fankeel:fankeel-reader` as `dispatch.inflight` allows (the cap is passed in the brief; unlimited means no cap of its own: the platform cap minus one, 19 by default),
giving related lines to one reader (sonnet, or opus when one
figure or sentence decides the pick); it opens one cited `path:line` per reader
in one more response; and it returns seven fields, `delegated:`, `checklist:`
and `ask human:` among them, then a short plain-language `## 白話` that `judge.js record` prints back to the session, then a `## Summary` of any length.
`ask human:` is the one place it may put a question, 0–4 of them, and only for a
fact that decides `pick:` and that no file, command or reader can produce — the
user's preference, or what the user sees on their own screen. Each question
carries 2–4 options, one marked `(assumed)`, and each other option names the
branch `pick:` takes under it. The controller asks those once with
`AskUserQuestion` and files the answer with `judge.js answered`. The other is "findings and conclusions, not a narration of what
you read" (`RETURN_RULES[0]`), because it pulls against the judge's `## Summary`
of what each reader found and what the spot-checks showed. It sends no
`Workflow`: a subagent's tool list has none.

Its answer does not stay in the judge's own context: the parent files it
verbatim with `scripts/judge.js record`, and [the fankeel-ask
skill](../../../skills/fankeel-ask/SKILL.md) owns that command, every flag on it
and what it writes.

`fankeel-reviewer` runs at `model: sonnet`, and answers neither kind of
question above: it is the shared contract behind plan's reviewer, build's
per-task reviewer, verify's adversary and audit's code half, all four of which
dispatch `subagent_type: fankeel:fankeel-reviewer` instead of writing a model by hand. What tells it apart
from `fankeel-reader` is not the tool list — both carry the same five — but
the shape of the question: a reader is asked what a file says, a reviewer
is asked what a diff, a table or the tree gets wrong — or, when the brief asks
for cuts, what it could lose — and it returns only what it defeats and those
cuts. It is one of several dispatches where nobody types a model at all —
`fankeel-verifier` is another: `skills/fankeel-verify/SKILL.md:187`, `not typed by hand`,
and it was added on the same branch as this sentence; the stage agent `fankeel-brain` and `fankeel-fixer` type none either —
so the file's pin is the only floor — the literal `sonnet`, not `dispatch.floor`,
which no reader or reviewer agent file and no hook reads to pin a model — only the
stage agent's brief carries it, for the implementers the stage agent sends itself: `SubagentStart`'s payload
carries no model (`agent_id`, `agent_type`, `session_id`, `cwd`), so a hook
cannot see, and cannot check, what a dispatch asked for — the agent file's
`model:` is the one pin the harness itself reads before launch.

## Why this is the best-value text in the plugin

The arithmetic is lopsided in a way nothing else here is.

Everything a subagent **reads** costs input tokens in a context that is thrown
away the moment it finishes. What it **returns** costs output tokens — five times
the price — and then sits in the parent's context for the rest of the session,
competing for the window and pulling compaction forward.

So spending 280 tokens on a brief to take a thousand off a return value is worth
it every single time, and it is worth it even when nothing else about the
delegation changes.

The brief is capped, and the cap is a test rather than a habit:
`tests/brief.test.js:279`, `assert.ok(text.length < 1400` (the first of three such assertions in that file). Measured 2026-09-11
against that test's own seed, the rendered brief is 1,098 characters — 823 before
the working-tree rule was added to `RETURN_RULES`. A `TODO.md` entry carried 777
as the figure until it closed on 2026-09-11; it matched nothing, in the code or
in the test, and two independent measurements put the pre-rule brief at 823 and
830 depending on the task line and the claim count. The figure moves with those,
which is why it is quoted here with the fixture it came from and not on its own.

## When to dispatch one

The section below says what a subagent is *not*. This is the other half.

| | |
|---|---|
| **dispatch** | by default. Anything that would leave files, output or dead ends in the parent's context, where they are re-read on every later turn. The payoff is concentrated in questions that have to **find** things; measured, a named question still joining across files bought 2.55× where the same question unnamed bought 9.23× |
| **do not** | only two cases — a pipe already removes the residue, or it is a single tool call. `npm test` is tens of thousands of characters and the two lines that decide it are 24; `grep` does that for nothing |

A user who has said, this session, not to dispatch is neither case: nothing
removes the residue, and the work stays in the parent — for that session, and
written down as that session's. The plan's `**Dispatch:**` lines read
`in-session — the user said so this session` on Task 1 and `same reason as
Task 1` after it, the build reviewer runs in the session as a ruling recorded
once, and the fankeel-build skill's [rationale-build.md](rationale-build.md), under its task loop, says
what that costs and how half of it is bought back. Nothing else settles it that
way. The host opens one tool,
**Workflow**, on five things: `ultracode` in the prompt, ultracode on for the
session, the user asking for a workflow in their own words, a skill the user
invoked whose instructions say to run one, or a saved workflow by name; the
**Agent** tool has no gate. A session that read *only when the user has opted
in* off the wrong tool and stopped sending Agent readers had forbidden itself
— 2026-09-01, and two builds ran in-session over it.

Measured on 2026-08-26, one fan-out of four readers with a lens each: 240,881
tokens spent inside them, about 4,000 characters returned, and 121 seconds rather
than 352 because all four went out in one response. A second fan-out, measured the
same day during this branch's own verify stage, sent four readers out in one
response for 614 seconds of combined agent time against 235 seconds of wall-clock
— the slowest one.

Neither of those had a control: they counted what readers spent and compared it
to nothing. Measured on 2026-09-03, one pair that did — the same wide question
put to two fresh sessions, one dispatching four `sonnet` readers and one with the
`Agent` tool taken away. Dispatch left 57,652 tokens in the parent against
532,322, and paid for that with $2.23 against $1.21, 2.5 million tokens against
543,000, and 280 seconds of wall-clock against 160. Dispatch is not cheaper and
not faster. It buys residue, and that is the price of it:
[reports/2026-09-03-dispatch-vs-inline.md](../reports/2026-09-03-dispatch-vs-inline.md).

A second pair the same day changed one thing about that question: it named the
seven files it wanted read, so neither arm had to search for them — one
dispatch, one joint question, the inline arm asked the same. The residue
advantage fell from 9.2× to 1.5× — 74,603 tokens in the parent against 113,518 —
while the money stayed at 1.59× and the wall-clock got worse, 2.77×:
[reports/2026-09-03-dispatch-vs-inline-named.md](../reports/2026-09-03-dispatch-vs-inline-named.md).

A third pair filled the middle — the first pair's question with its eight files
spelled out, so the join stayed and the searching went. Three points now, each
one variable from its neighbour:

| the question | residue advantage |
|---|---|
| unnamed, cross-file join | 9.23× |
| **named, cross-file join** | **2.55×** |
| named, per-file classification | 1.52× |

Naming with the join held drops it 3.62×; the join with naming held raises it
1.68×. **Both are real, and naming is the larger** — so what decides whether a
dispatch pays is mostly whether the question has to **find** things, but it is a
gradient and not a step: a named question that still has to join across files
buys 2.55×, which is not nothing.

`num_turns` is the mechanism, and all three pairs had it in hand from the start
without using it. The inline arms ran 8, 9 and 13 turns for 113,518, 160,728 and
532,322 tokens of residue — turns rise 1.63× where residue rises 4.69×, because
every turn re-reads the accumulated context. Searching adds turns, and turns
compound. That also retires the second pair's own argument for its conclusion:
*no amount of reading 106KB costs 532,322 tokens* ignores turn count, and 106KB
across thirteen turns reaches it with no searching at all. The conclusion held;
the reasoning under it did not:
[reports/2026-09-03-dispatch-vs-inline-join.md](../reports/2026-09-03-dispatch-vs-inline-join.md).

Dispatch was dearer and slower in every one of the first three, without exception —
1.85×, 1.59× and 2.12× the money, 1.75×, 2.77× and 2.70× the wall-clock; a fourth
pair (join-pair) went the other way, cheaper and faster for dispatch, and
[sources.md](sources.md) is the ledger for all the figures.

Six things that fail silently when missed: several dispatches must be in **one
response** to run concurrently; the **model must be passed explicitly**, since an
omitted one inherits the parent's, unless the `subagent_type` is an agent file
that pins its own (while a fankeel task runs, `hooks/guard.js` denies a general-purpose, `claude` or untyped one sent without it, so mid-task this one is no longer silent) — inside a Workflow script too, where every
`agent` call carries `model` and the floor the brief names (`dispatch.floor`, `opus` at least if architectural) is the floor,
and the authoring
reference's omit-and-inherit is the host's default, not this plugin's — and
`subagent_type: "fork"` inherits the whole context and ignores `model`
regardless, which is why fankeel never dispatches one; the
**count and the model must be said out loud**, in the response that sends
them, because a fan-out nobody announced is spend the user is paying for and
could not see coming; the **description is the title alone**, and `hooks/title.js` opens it with
the model (call `model`, agent file `model:`, `CLAUDE_CODE_SUBAGENT_MODEL`,
then the session's), the version — parsed from a full id, else read off the
newest subagent transcript `agent-<id>.jsonl` of that family in the project's subagent
directories whose own line `version` equals the session transcript's `version`
(never `prefix.json`), so an alias that moved between Claude Code builds shows no stale version — and the effort off the call's `effort`, else the agent file's `effort:`, else `CLAUDE_CODE_SUBAGENT_EFFORT`, else `inherit`, and
writes nothing for another plugin's agent or an unreadable agent file,
because it is the title a background agent runs under and the
one place the user sees what is spending while it runs — computed, since a
version the model inferred read `sonnet 5` for claude-sonnet-5-5 on
2026-09-29 — and when `subagent_type` is `fankeel:<name>` and a generated override exists
(`.claude/agents/<name>.md` or the config dir's `agents/<name>.md` carrying `generated_by: fankeel …`,
which `task.js profile set agent.<name>.model|effort` writes), the hook also rewrites `subagent_type`
to the bare `<name>`, because only the bare name reaches that file, and reads the prefix from the
override (`hooks/title.js:34`, `const next = bare ? { ...input, subagent_type: bare } : { ...input };`),
and where that override pins a model of its own — one that differs from the plugin file's — it also
replaces a `model` the dispatch named, because the Agent tool's explicit model beats the file's; an
override set for the effort alone leaves the named model alone (`overrideModel` in `lib/title.js`);
a dispatch already under the bare `<name>` whose file carries that mark gets the same model
replacement, and a same-name file without the mark is the user's own and keeps the named model;
an override whose file is newer than this session's process — its mtime later than the session's
`startedAt` in Claude Code's `sessions/<pid>.json`, read by `runningSessions` in `lib/live.js` — is left
alone, name and model both, because Claude Code reads agent files only when it starts: the hook sends
the dispatch under `fankeel:<name>` and tells the user a new terminal is needed, and
`task.js profile set agent.<name>.*` says the same when it writes the file;
the returns must be
**compared against each other**, because agents dispatched from one prompt style
make correlated mistakes that per-agent reading will not catch; and the **return
contract must state why it costs**, because naming the shape without the reason
is a preference, not a contract, and a subagent told the reason returns the
shape.

## The one thing four dispatches cannot do

Eight in one response is the default, not a cap (profile `dispatch.inflight`), and the reason is that past eight you
are guessing at the split rather than deciding it. A script does not guess. It
holds the list, and it holds the join.

The number is profile `dispatch.inflight`, a whole number from 1 to 20 (or `unlimited`) with a
builtin of 8, held to the platform cap minus one (19; `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` moves it, and a station agent takes one slot itself; `unlimited` is that number), and `hooks/dispatch-gate.js` reads it: the call past it asks the
user. Where the mod is loaded, `hooks/mod.ts` hands that ask to the person
(`tool.check` with `decider: "person"`, Claude Code 2.1.304) — not re-measured on CLI 2.1.332 (2026-11-30): the decider path needs the mod loaded in an auto-mode session with a person to answer, which `claude -p` is not —, so the auto-mode
classifier cannot answer it and a session with nobody to ask refuses the call
with the gate's reason; without the mod it is a plain ask. It guards API spend, the main context's residue and collisions in a shared
checkout, not CPU. 20 is the key's maximum, by decision. Measured 2026-10-16
on a 64-core machine: 24 readers took 167 seconds at 4 and 118 at 8, for the
same cost. Agents that each run the whole suite are a different limit: four
suites at once already fail a few timing tests, and eight hang unless each runs
with `--test-concurrency=8`
([reports/2026-10-16-inflight-4-6-8.md](../reports/2026-10-16-inflight-4-6-8.md)).

So there is exactly one shape the default cannot cover: **a fan-out whose output
feeds another fan-out.** Review six dimensions, then verify each finding the
review returned. Run as dispatches, that is two round-trips through the parent's
context, and every intermediate finding lands there permanently even though only
the verified ones survive. Run as a `pipeline` in Claude Code's **Workflow**
tool, the intermediates stay inside the script and what returns is the join.

## The other threshold, which is size

The shape above is one question. **How many independent tasks are in front of
you** is a different one, and `plan` answers it durably: `lib/plantasks.js`
groups a plan's tasks by disjoint `**Files:**` and by whether one consumes what
another produces, and `surfaces()` gives each group its dispatch surface — one
task is `agent`, two are `agents` in one response, three or more are one
`workflow`.

A group carrying a prose `Consumes:`, or a task with no `Interfaces:` block, never reaches `workflow`, whatever its size; a require-edge diagnostic is printed beside the group and leaves it where it is, because it says a file may be wrong and the pipeline's reviewer reads each task's own diff.
`conflict()` reads only a backticked identifier out of `Consumes:`, so a
dependency written as prose declares nothing for the other side to match and
the pair looks independent. Two Agents survive that: the parent reads both
returns and the grouping's mistake is in front of it. A Workflow does not come
back between its steps, so it wants a group shown to be disjoint rather than one
merely not refuted.

A `workflow` group, which exists only on the plan path, is not written by hand. `workflowScript` in
`lib/plantasks.js` turns one into a Workflow script — one pipeline item per
implementer task, implement then review, every `agent` call carrying its
`agentType`, the model its task's Dispatch line names or the reviewer's
pinned `sonnet`, and the line's effort when it names one — and
`node scripts/ledger.js --plan <f> workflow --group <N>` writes it beside the
ledger, after every implementer's brief, and prints its path for the session
holding the Workflow tool to open with `scriptPath`. A stage agent has no
Workflow tool, so under a brain build `groups` still prints `agents`; a brain
whose row has three or more runs the same command and puts
`workflow: <path>` in its group report, `workflowOf` in `lib/handoff.js`
reads it, and `scripts/await.js` tells the controller to open it and message
the result back, keeping the brain's in-flight mark meanwhile.
On 2026-11-30 a verify report (`.fankeel/build/task-20261129T142248/verify.md`, lines 25 and 29) came back carrying both a render review result and an adversary result; that shows the verify fan-out returned both, and it does not by itself show a Workflow script run.

The two thresholds meet in `build`, which is the only stage that has groups at
all: a group of implementers whose output feeds a reviewer each is the shape
rule and the size rule naming the same run.

**`/fankeel` is the fourth of those five.** Where a stage's rule names a chain
as one workflow, that rule is the opt-in, and the host's own run dialog is where
the spend is authorised — it lists the phases and the agent count before
anything runs. A shape no rule names is offered, not launched: the plugin's part
is to name it and roughly what it would cost, and to let the user say so. This
is not the foreordained gate the pipeline removes elsewhere — reading never
needs authorising, and a dozen agents always does. One is work; the other is
spend.

Nor does it become a way to run a stage. A workflow's `phases` are its own,
declared in its script; they are not the route, and none of them is a gate.

**This is unmeasured against a control.** Chains have run as workflows on this
repository — one task's own build and verify, written up in
[reports/2026-09-04-chains-as-workflows.md](../reports/2026-09-04-chains-as-workflows.md)
— with no four-dispatch arm beside either. The argument above is still
structural — it turns on where the intermediate output lands — and the
figures live in the report, dated, which is why none is quoted here.

That report describes the run json as holding three fields, because three were
what that day's run was checked for — a dated snapshot being accurate about its
own date. The file on disk holds 18 keys in the two chain runs (some run files also carry `args`, after `scriptPath`): `runId, timestamp, taskId, script,
scriptPath, result, agentCount, logs, durationMs, summary, workflowName,
status, startTime, phases, defaultModel, workflowProgress, totalTokens,
totalToolCalls`. `agentCount` **does** exist — how many agents the run held.
`phases` carries each phase's `title` and `detail`. `defaultModel` is not the model
the script asked for: in both chain runs it reads `claude-fable-5-1` while every agent ran `claude-sonnet-5`. Each `workflow_agent` row in `workflowProgress`
carries `tokens`, `toolCalls`, `durationMs` and `model`, but `tokens` is one undivided
number: there is still no split by category in that file. A directory sits beside it that the report never names:
`subagents/workflows/<run id>/`, holding one `agent-<id>.jsonl` transcript per
agent the run spawned — `AGENT_FILE` in `lib/usage.js` is what matches them, and
`lib/prices.js` is what puts a figure on them —
and a `journal.jsonl` of `started` and `result` events, one line each, which is
what a resume replays from rather than a transcript.

How much a workflow run wakes the parent is its own measurement:
[reports/2026-09-04-agent-wakeups.md](../reports/2026-09-04-agent-wakeups.md).

## The unit of independent work, per stage

Two dispatched implementers used to be a flat no. They share one checkout,
`hooks/guard.js` does not protect a task from its own dispatches — both carry
the same parent `session_id` — and an implementer used to commit, so two
commits in one checkout would interleave and no review range would mean
anything afterward.

[collisions.md](collisions.md) owns the blind spot itself — `lib/guard.js` is
in its `source_of_truth` and not in this page's. The link runs the other way:
that page points back here for the four predicates, which is the mitigation
rather than the fact. This is the short form, not the only copy.

The commit moved to the parent, one task at a time, as each implementer
returns — or, for a build stage agent, each time none of its implementers is
still running, one block per task that returned since the last one — never the implementer itself, which now returns paths, never a diff.
That is what makes overlap in wall-clock safe even though the index still has
one writer. What decides whether a *pair* may overlap is four predicates,
computed from the plan rather than judged. A task that declared no
`Files: Modify` at all conflicts with everything, because nothing declared is
not the same as nothing shared. Past that, tasks in one group have disjoint
`Files:` lists, `Modify` and `Test` compared every way round; one task's
`Read:` colliding with a neighbour's `Modify:`, `Delete:` or `Test:` also conflicts —
serialized rather than run in parallel; and neither's
`Consumes` names anything the other `Produces` — the half file overlap alone
cannot see. The two halves fail opposite ways on purpose, and `conflict()` in
`lib/plantasks.js` carries why:
an empty `Files:` is a task nobody finished writing, where an empty `Consumes`
or `Produces` is an answer plans give constantly — the first task of one
consumes nothing and the last produces nothing.
`node scripts/ledger.js --plan <file> groups` computes all four over a whole plan
and prints the groups they make. The build loop sends from `ledger.js ready`
instead, which asks the same four per task; [the build
skill](../../../skills/fankeel-build/SKILL.md) carries when a task leaves, what
does not count as a shared file, and how many go out at once.
It prints a fifth thing that is not a predicate and moves no
task: a `Consumes:` entry whose text names a task in its own group or a later one.
Prose declares no identifier for a `Produces` to match, so the fourth predicate
cannot see such a dependency at all, and the literal `Task <n>` is the only part
of the line a command can read. A report carrying that flag withholds its
closing line about disjoint files — for the whole report rather than the flagged
group.

A sixth: a task's own `Files` requiring another task's `Files` in the
same group or a later one with no `Consumes` naming what it took — `requireConflicts()`
reads the edges `lib/requires.js` finds among tracked `.js` files rather
than the plan's prose, so it catches what the fourth predicate cannot see
from either direction: code that already depends on a file the plan
never said it consumed. `scripts/ledger.js groups` downgrades a group
carrying this diagnostic off `workflow` the same way it does for a group
with no Interfaces block, and it only ever reads a `Modify:` file already
on disk — a file a task is about to create does not exist yet at plan
time, so a dependency on it is invisible here too.

A task whose `**Dispatch:**` line reads `user — <what the user does>` is not
dispatched at all: `ledger.js ready` leaves it out, and [the build
skill](../../../skills/fankeel-build/SKILL.md) says who asks the user and when.

That is `build`'s unit. Every stage has one or has none, and the rows with none
are the ones worth reading: they are where a fan-out does not belong.

**`unit` here is not the `slice` of the next section.** That one divides one
tree among several readers and loses the findings a fan-out is for. This one is
how many independent pieces of work a stage's own product breaks into.

| stage | unit | computed by |
|---|---|---|
| `survey` | a lens over the whole tree | judged — see the next section for why not a slice |
| `design` | **none.** One approach for one gate; N approaches do not compose | — |
| `plan` | **none.** The stage's own check is global consistency — a name a later task uses is one an earlier task defined — which parallel authors break precisely | — |
| `build` | a group of tasks | `scripts/ledger.js --plan <f> groups` |
| `verify` | one row's pinned range, a task's or a fix round's, qualified by the report's last paragraph: what to send where rows are not independent, and the ranges it could not check | `scripts/ledger.js --plan <f> ranges` |
| `audit` | a pair of documents describing one source file | `scripts/docs-audit.js` |
| `land` | **none.** Moving files, then `todo-check.js`, then `map.js` is a dependency chain, not an ordering. Only the suite is free, and it cannot overlap the edits before it | — |

## Split it by lens, not by slice

Once you have decided to fan out, there are two ways to divide the work and they
are not equivalent.

| | |
|---|---|
| **by slice** | reader one gets `lib/`, reader two gets `scripts/`, reader three gets `hooks/`. Each sees a third of the tree |
| **by lens** | every reader gets the whole tree and one question. One looks for dead code, one for reinvented standard library, one for duplication |

**Slicing loses exactly the findings a fan-out is for.** "Nothing calls this" and
"this abstraction has one implementation" are answers no reader holding a third
of the tree can give: the caller it is looking for is in somebody else's slice,
so every reader reports a maybe and the parent has to redo the join. Measured on
this repository: `lib/dirty.js` has exactly one production caller,
`hooks/inject.js`, and a reader holding only `lib/` would have reported none —
seeing it takes `lib/` and `hooks/` at once.

A lens costs more per reader — each reads the whole tree — and it buys an answer
that does not need reassembling. The reading is thrown away either way; what
survives is the answer, and a narrow answer from a wide read is the trade the
whole mechanism is making.

Slice only where the question is genuinely local. "Does this file's own logic
agree with itself" is per-file and splits cleanly; "is this used" never does.

## Say the denominator

A fan-out reads part of something. **Say what the part is out of.** Four readers
over four pages of forty-three is four readers over 9% of the documents, and a
report that says "four readers found nothing" without the forty-three reads as a
clean sweep of the whole thing.

This is the rule `lib/map.js` states for its own caps — the count of what was
dropped is still printed, because a silent cap reads as "that is all there is".
A fan-out is a cap somebody chose, and it fails the same way.

`PostToolUse` fires inside a subagent under the **parent's** session id — measured,
not assumed — so a dispatched implementer's edits are claimed for the task that
dispatched it and the collision warning keeps covering them.

## Asking a stronger model, when you decide it is worth it

`/fankeel-ask` interrupts whatever stage you are in, puts one question to a
one-shot judge running on whatever `judge.model` says — Fable unless the
profile says otherwise — files the answer verbatim under the `docs/<judgements bucket>/` (`docs/90-agent/judgements/` here),
and hands it back to the stage. It never opens the gate; that stays yours, at
the end of the stage, as always.

**Nothing in fankeel ever suggests it.** No rule mentions the judge, on any
stage, and that absence is deliberate rather than an oversight: a line riding
every prompt to say a stronger model is available is an invitation to defer to
it, and the model running your session is not weak enough to need the crutch.
The command exists for the times *you* decide it is worth the money.

Fable 5.2 bills $8/$40 per million input/output tokens, twice Opus 5.5's $4/$20 and 1.6 times opus-5's $5/$25 — `lib/prices.js`
carries the table this repository bills against, rather than a second copy of
it here. That ratio is why a single bounded question is still the only shape that
pays, and an ask buys the judge plus its readers: the checklist report
(`docs/90-agent/reports/2026-10-18-judge-checklist.md`) measured that at about
2.1 times a judge that reads for itself. You are buying one judgement at that
cost, not running a session at twice the rate. Worth typing when

- the question spans subsystems and the answer is a judgement rather than a
  lookup — no amount of grepping settles it;
- being wrong is expensive later, because something else gets built on top —
  an interface, a data shape, a migration;
- the deciding unknown is in you — a preference, or what you see on your own
  screen; the judge then puts it to you once through `ask human:`;
- or the stage has genuinely stalled and the alternative is stopping to ask
  you, which costs a round of your attention either way.

Not worth typing when the answer is somewhere in the repository and nobody has
looked yet, when the scope is already pinned and only the typing is left, or
when what you want is a second opinion on something you have already decided.

## A stage agent, behind `stage.agents`

Everything above holds with the profile's `stage.agents` at its default,
`false` — nothing is controlled (`lib/profile.js:96`, `'stage.agents': { values: ['false', 'true', 'all'], builtin: 'false',`).
`parseStageAgents` in `lib/profile.js` reads the key as one of four forms:
`false` controls no stage (`lib/profile.js:252`, `if (s === 'false' || s === '') return { value: [] };`);
`true` controls `survey` alone — kept for that one meaning rather than "the
route's first stage" because every existing doc and the 2026-09-20 A/B
already mean survey by `true` (`lib/profile.js:257`, `if (s === 'true') return { value: ['survey'] };`);
`all` controls every stage in `lib/stages.js`'s `FULL_ROUTE`
(`lib/profile.js:259`, `if (s === 'all') return { value: canon.slice() };`);
and anything else is a comma-separated list of stage names, lowercased,
deduped and reordered to `FULL_ROUTE`'s own order regardless of what order or
how many repeats they arrived in, so two profiles naming the same set always
compare equal — an unknown name in that list is refused with the one message an
empty list is refused with, in the shape every other bad profile value takes
(`lib/profile.js:265`, `'stage.agents is one of: false, true, all, or a comma-separated list of: '`).
`controlling()` and `controlFor()` in `lib/stages.js` read that array
straight off the profile's `values` rather than off a fixed list only that
file could change (`lib/stages.js:965`, `const raw = values && values['stage.agents'];`),
so which stages are controlled is a profile answer, not a constant. Put a
stage on that list and it is run by a stage agent instead of by the session:

| piece | where | what it does |
|---|---|---|
| controller's block | `controlFor` in `lib/stages.js`, injected by `rulesLines` in `lib/render.js` and printed by `task.js start`, `task` and `stage` (after its one-line move) in place of the stage's rules, each ending on the same-turn line | replaces the stage's rules and shape: dispatch one `fankeel:fankeel-brain`; on a stage in profile `station.link` (builtin: all seven stages, `survey,design,plan,build,verify,audit,land`, `lib/profile.js:63`) print only the `gate page:` and `phone:` lines await printed under the handoff, else the injected ones, or its one `station 沒開` line when no station answers (`LINK_RULE`, `lib/stages.js:896`); on a stage off that list, the report's text above its gate block too (`REPORT_RULE`, `lib/stages.js:897`); the handoff path is never printed; then read the handoff's last `json gate` block and ask (on `build`, `design`, `plan` and `verify`, first relay each `commit <file>`); a return that is not a path is not relayed; after the dispatch, each `SendMessage` and a notification that the agent finished with no path, the controller runs `scripts/await.js` in the background and does what its one line says (below), whose handoff line says to open its `gate page:` line in a browser pane first where there is one; option one advances the stage, sends it back to any other stage on the task's own route, or stands the task down where the route ends |
| the stage agent | `agents/fankeel-brain.md` | sonnet at `effort: medium` (the controller's dispatch passes `model: opus` for `survey`, `design` and `plan`); `Write` for its handoff (and, on build, design, plan and verify, its commit file (on verify written only when a fixer fixed a docs page); on design and plan also one `docs/plans/` file), `Agent` for its readers and reviewers, and on build a render reviewer, a fixer and implementers, on verify a render reviewer, a verifier, a fixer and an implementer, on audit a fixer and an implementer, on land an implementer — which of them, and when, its stage's own rules decide |
| its brief | `renderBrief` in `lib/render.js` | the stage's rules and shape, the skill's path, the handoff path, the gate's shape, the newest `docs/plans/` file written since the task started when no earlier stage left a report, on `verify` the `subagents/` directory, what replaces AskUserQuestion and Workflow, one Bash call for independent commands and for the lines it cites, and the output rule's word count as the file's — under Claude Code's 10,000-character cap on one `additionalContext` |
| the handoff | `handoffPath`, `answerPath`, `readGate` and `writeAnswer` in `lib/handoff.js` | `.fankeel/build/task-<started>/<stage>.md`, ending in a `json gate` block; the answer beside it as `<stage>-answer.md` — `survey.md` and `survey-answer.md` when `survey` is the stage on the list; a stage's n-th visit (n ≥ 2, counted from the record's `moves`) is `<stage>-<n>.md`, `<stage>-<n>-answer.md` and `<stage>-<n>-commit.md`, so a return to `build` never overwrites its first lap; a renamed task keeps the directory and numbers on from the laps the old task used (`lapped` on the record, written by `task.js task`), so it never reads the old task's gate |
| the gate | `hooks/gate.js` | validates, then substitutes through `updatedInput` alone, with no `permissionDecision` (measured in the desktop app under auto mode on 2026-11-13: the user sees the rewritten questions and answers them keyed by the rewritten text): the controller reads the handoff file's last `json gate` block and copies its `questions` array into its own `AskUserQuestion` call; the hook appends the report's four `plain` lines under the first question (`withPlain`, `lib/plain.js`), so nobody prints them above the gate, and a botched copy goes out as the file's own `questions` instead. `hooks/gate.js` checks the file's own gate is sound with `readGate`: at most 4 questions, every question with `header` (12 columns at most), `question` and 2–4 `options` (the first question at least three, `MIN_FIRST_OPTIONS`, where a pause is required — `gate-write.js` and `gate-check.js` pass `pause: true`) each carrying a `label` and a `description` — and, where an option carries a `preview`, a non-empty string on a question that is not `multiSelect` (no label-width cap: the hook's `updatedInput` adds lines under the first question, sets a header and option one's case right, or sends the file's own already-checked `questions`, and never widens a label), and option one naming the next stage, another stage on the task's own route to send the work back to, or standing down at the route's end; one option whose label says pause (`暫停`, `pause`, `停下` or `先停`); no option naming a class below the task's `floor`; a `short`, where a question carries one, of 1–20 characters (a CJK character counts one; it is the gate board's diamond text, and `gateMatches` ignores it when it compares the asked copy to the filed one); and a non-empty `next`; on a patrol at survey (the route `survey,plan,build,verify,land`), a line above the gate block for every open TODO entry, naming it by id or title beside `do now`, `needs the user`, `waiting on` or `keep` (`patrolProblem`, fed by `patrolEntries`; a hand-written `TODO.md`'s bullets, which have no id, by title). Every stage run in the session must write its report at the handoff path before its gate: the hook denies the gate question while that file is missing (`reportMissing`), and on a patrol survey whose option one names `plan` also while the report skips an entry (`reportProblem`). `hooks/gate-write.js` runs the same `readGate` when the agent writes its handoff and hands it the problem as `additionalContext`, and the agent runs `scripts/gate-check.js` on the file before it returns the path, so most bad gates are rewritten before anyone asks them. A file gate that fails this is denied with the field named, and the controller sends it back to its agent. Once the file's gate is sound, `gateMatches` compares it against what the controller actually asked: a match whose hash equals the one last asked (`gateAsked`), with an answer written since, is denied as unchanged since the user answered it; any other match clears the in-flight mark and sends the file's `questions` with the four plain lines under the first — unless `gate.station` is set and the station's answer arrived in time, in which case it allows the call with `updatedInput.answers`, keyed by that rewritten question, the one the station's pending file holds (docs/station.md, "Answering a gate from the page"); a mismatch whose first question is headed with the stage's name or with the file gate's own first header (either in any case — gate-17: a gate headed `build 完成` went out on 2026-10-21 with an option dropped) is not enough by itself to convict it: `looksLikeAttempt` also runs `charOverlap` — a normalized (lowercased, whitespace-stripped) character-overlap ratio between the asked question's text plus option labels and the file's own gate's first question — and only treats it as a botched copy (a paraphrase, a typo, a stale draft) once that ratio passes `ATTEMPT_THRESHOLD` (0.5) — the file's own `questions` then go out in its place, with the four plain lines and no `permissionDecision`, and its `gate-pass` row carries `fixed: true`; a header-matching question whose content overlap stays below that threshold — a genuinely different question the controller is legitimately asking during a controlled stage — goes out untouched — unless it repeats a question an earlier stage already had answered (overlap past 0.8, `REPEAT_THRESHOLD`; stale answers, the stage's own earlier laps and each gate's opening routing question skipped), which is denied as already answered — the same as one headed with something else entirely. When nothing is confirmed and nothing is denied either, it writes a `systemMessage` naming which condition failed — a stage agent for a stage `stage.agents` does not name, a question that does not copy the handoff's gate word for word, no handoff file, or no readable gate in it — from `skipReason` in `lib/handoff.js`. With profile `gate.away` `hint` or `ask` and over 200000 tokens in play it adds a `/compact` line to that `systemMessage`; with `ask`, on a question that is the stage's gate, it appends a `離開` question through `updatedInput` alone, no `permissionDecision`. Every stage gate it lets out (`isGate` or `backGate`), controlled or not, writes one `gate-pass` row to the intercept log (`decision: pass`, `fixed: true` when the hook set something right or sent the file's questions instead), which `scripts/sessions.js --intercepts` counts as `stage gates N, first try M (P%)`. A `fankeel-brain` dispatched for a stage `stage.agents` does not name never gets this far: `hooks/guard.js` denies the dispatch itself (matcher `Agent\|Task`) |
| the answer | `hooks/resume.js` | drops the `離開` question (`gate.away` = `ask`) before comparing, and sets `leavingAt` on the record when it was answered 要離開 — the work goes on, and `hooks/gate.js` holds the next question that needs the user, setting `awayAt` so `hooks/compact.ts` compacts when that turn ends; writes it to the answer file when the questions answered have the handoff gate's question count and, per question, its option count (`answersGate` in `lib/handoff.js`; wording is not compared, so a controller's reworded gate still lands), whether or not `inflight` still stands, since `SubagentStart` re-marks it on every `SendMessage` delivery; a controller's own question of the same shape as the gate on disk is written too, and `<stage>-answer.miss.json` holds the ones that differ; the controller's `SendMessage` names the path |
| a pause | `task.js next --from-gate` | reads the block's `next` line |
| a commit (`build`, `design`, `plan`) | `scripts/commit.js`, `commitPath` in `lib/handoff.js` | the agent writes `.fankeel/build/task-<started>/<stage>-commit.md` — the paths, a blank line, the message — and returns `commit <path>`; the controller runs the script on it and messages back its one line, `<base>..<sha>` or `commit.js: <why>`; on build, one file each time none of its implementers is still running, never one per task — blocks separated by a `---` line, one `<paths>: <base>..<sha>` line back per block, or `<base>..<sha>` for a one-block file; after them, one `profile: <file> does not parse — its values were skipped` line per profile layer that does not parse, the commit made regardless (commit-3); once every block has landed, `commit.js` renames the file to `<stage>-commit.done.md`, so a `-commit.md` on disk is always a commit still to make; a block whose first line is `worktree <path>` is committed in that worktree and cherry-picked onto the controller's HEAD, and the worktree and its branch removed — a conflict is aborted and comes back as `conflict <paths>`, exit 1, the worktree kept |

### How the controller waits

A stage agent's hand-back is not guaranteed to arrive. On 2026-09-23 a
`SendMessage` to a stopped brain showed `queued` and was lost, twice, and one
brain's `commit` hand-back never reached its controller. So the controller
does not wait on delivery: after it dispatches the stage agent, after every
`SendMessage` to it, and when a notification says it finished with no path,
it runs `node <plugin>/scripts/await.js --session <id>` with Bash
`run_in_background` and ends its turn. The script reads the stage, the
handoff and commit paths and the agent's id (`inflight`, written by
`hooks/brief.js`) off the record, and exits on the first of five lines (a
gated `handoff` line is followed by `gate page:`, then an optional `phone:`, or
by one station-down line instead):
`commit <file>`, a `<stage>-commit.md` newer than `--since`; `handoff <file>`,
the report rewritten after `--since`, which defaults to the stage's answer
file, and the brain must also have handed back: `handedBack` (`lib/handoff.js:804-813`) needs a successful `SubagentHandback` in its transcript after `since`, polled every 2 s (`HANDBACK_POLL_MS`, `lib/handoff.js:657`); a workflow report, a transcript quiet past the idle limit, or no transcript to read skips it (`lib/handoff.js:837-843`); `lost <id>`, neither, and no `agent-*.jsonl` in the session's
`subagents/` directory has moved for three minutes, unless a transcript ends
in an unanswered `tool_use`, or in a shell result saying the command still runs in the background (`backgroundedShell`, `lib/handoff.js`), which is not lost until 11 minutes (`BUSY_MS`); or, after thirty, `busy <id>` when a file it watches was written since the wait began (its subagents are still working: no failure handoff, run await again) and `timeout` when none was. The fifth, `stalled <id>`, is the same idle with the brain's own transcript having launched background children (`launched`, `lib/handoff.js` — only a background `Agent` launch counts: a foreground result also ends in `agentId:` and is not a child still running, so a brain that ran only a foreground implementer reads `lost`): it says it waits and nothing moves. The line names the children and their `.claude/worktrees/agent-<id>` directories, and the fixed response — SendMessage once; stalled again, stop it and dispatch a fresh one listing the commits since the stage began and those worktrees (await-16). Its mark stays. A sixth, `parked <id>`, is a brain whose own stop `hooks/agent-end.js` recorded after its mark, whose background shells have all ended and nothing has moved for `--park` seconds (300): it ended its turn on a shell and the wake never came; the line says to dispatch a fresh stage agent naming the last handoff path, its mark is cleared like a lost one, and `<handoff>-failed.md` records `mode: parked`. On `survey`, `design`, `plan`, `build`, `verify`, `audit` and `land`, a `handoff` line is followed by `gate page: <url>f/<id>/gate` and, when the record names a remote, `phone: <remote url>m#/s/<id>/gate` — the two url lines `gateLinks` (`lib/render.js`) builds, printed by `pageLine` (`scripts/await.js`) — when the station recorded in `<configDir>/fankeel/serve.json` answers `lib/serve.js`'s `probe` within half a second: that session's gate page on the station (docs/90-agent/reference/station.md), and the `handoff` line itself then ends `` Open its `gate page:` line below in a browser pane first, if you have one. `` No station answering, one line takes their place, `station 沒開，啟動：` and the `node <plugin>/scripts/station.js serve` command that starts it. A group brain's report, a workflow or a fan-out hand-over gets no link line with the station up (`lib/render.js` injects the links at every stage) and the same station-down line when it is down. When the handoff file's last `json gate` block passes `stageGate` (`lib/stagegate.js` — `readGate` with the rules `hooks/gate.js` applies: next stage, route, pause, floor, TODO ids and patrol; a session with no stage gets the plain `readGate`), a last line follows, `questions: <the gate's questions as one line of JSON>` — CRLF gone, `multiSelect` filled the way `hooks/gate.js` compares it — and the `handoff` line also says `` Its `questions:` line below is the gate in that file now, as AskUserQuestion takes them. ``; a group brain's report and a workflow hand-over get none. A gate that is missing or fails `stageGate`'s checks is read once more after `GATE_SETTLE_MS` (300 ms), since `fs.watch` can fire while the file is still being written; still not, and the last line is `no questions: <why> — read the last \`json gate\` block in that file yourself and ask its questions exactly as written.` instead, never nothing (await-13). Every controlled block prints those link lines, or the station-down line, beside the path. A second await on the same handoff while the first still waits prints `already awaiting <id>` and exits 0 at once: the first writes `<handoff>.await` with its pid and removes it when it exits, and a marker whose pid is dead counts as none (controller-1). A waiter whose
agent already handed back (`waiterOf`, `lib/handoff.js`) no longer makes a
second await print `already awaiting`. `await.js` also prints
`returned <agent> — it handed back with no newer report or commit file: …`
when the agent has handed back with nothing newer written. `hooks/guard.js` also refuses a second `node .../await.js` for the same agent before it runs (`AWAIT_CMD`, `liveAwait`, `hooks/guard.js:40,149-160`). Two more lines can end it: `stale <id> — that agent already reported`, an old waiter timing out after its agent already reported, which writes no failure handoff; and `stale <handoff> — already asked`, a handoff whose gate was already asked, with no link line. A `lost`, `stalled` or `timeout` writes `<handoff>-failed.md`, and a later `handoff` deletes it.
The whole directory rather than the agent's own file, because a brain waiting
on a child makes no tool call — 52 seconds in
[the 2026-09-23 run](../reports/2026-09-23-brain-wakeup.md). A second, different
gap can read as lost the same way: one ordinary foreground Bash call the
stage agent itself runs, not a child it dispatches, leaves its own transcript
unwritten until the harness returns the tool_result, and that can land up to
about 121-125 wall-clock seconds after a call this long hits the harness's
own default foreground-Bash timeout (120 seconds) — a two-minute idle mark
used to sit right on that ceiling, so one ordinary call near it could read as
lost 1500ms before the real result arrived, even though the agent made a
tool call and was never idle. The mark is three minutes now, clear of that
ceiling with margin. Each line says what
to do next, so the controller's rule only says to run it: with that rule a
controlled build block is within 40 characters of its 2400. Nothing loops: `awaitHandoff` in
`lib/handoff.js` wakes on `fs.watch` of the handoff directory and on a timer
set for the moment the agent would count as lost, which re-arms every `idleMs`
(or until `busyMs` falls due) while a tool call is out. Observed on 2026-11-02, Claude Code 2.1.316: a background Bash exit starts a
controller turn by itself, so the line `await.js` prints on exit is the wake
it was built to be. A foreground call that reached its timeout came back as
`Command did not complete within its 5s timeout and was moved to the background (ID: <id>).`, and the shell went on.
Re-measured on CLI 2.1.332 (2026-11-30) under `claude -p`: a background Bash exit started a controller turn by itself (the `<task-notification>` arrived after the turn had ended and a new assistant turn followed), but a foreground call that reached its 5s timeout came back as `Exit code 143` / `Command timed out after 5s`, the shell killed and its task `failed`, not moved to the background; the 2.1.316 wording above no longer holds.

The unit tests above were all this had until the first live run: on `build`
the brain wrote every commit file to `.fankeel/build/<plan file's basename>/`
— the directory `lib/ledger.js`'s `ledgerPath` already keys `progress.md` and
every task brief under, and the one its own skill points it at all through
the task loop — instead of the exact `commitPath()` path its brief named,
three real commits in a row, and `commit` never fired once; the only wake was
`handoff` when `build.md` was written at the very end
([the 2026-09-23 run](../reports/2026-09-23-brain-wakeup.md)). `commit` in
`awaitState`/`awaitHandoff` now takes either a bare path or a list of
candidates, and on `build` `await.js` watches both `commitPath()` and
`ledgerCommitPath()` (the same plan-stem directory) at once — whichever one a
stage agent actually writes to still wakes the controller.

**Monitor does not replace the background Bash (await-18, decided 2026-11-02).**
Claude Code 2.1.310 added a `Monitor` tool: a `command` whose every stdout
line is an event, a `timeout_ms` capped at 1800000, and a notification to
Claude when it exits or expires.
Re-measured on CLI 2.1.332 (2026-11-30): `Monitor` is in `claude -p`'s tool list, and a `timeout_ms` of 1900000 was accepted (the tool answered `expires in 10m`; no refusal at 1800000 was observed). `await.js` already is that until-loop and
prints one line, then exits, so a Monitor would carry the same single event
with a deadline equal to `await.js`'s own thirty minutes and a re-arm step
added; the states are decided in `awaitState` and `awaitHandoff`
(`lib/handoff.js`), not by whatever launches the script. Nothing in the changelog says a Monitor event wakes the
controller better than a background Bash exit; a background Bash exit has been
observed to wake the controller (above) while a Monitor event has not been
observed, so the switch buys nothing. What 2.1.314 did change is that a
hook matching `Bash` also runs on a Monitor's shell command and can only
block or ask: `hooks/guard.js` takes `Monitor` as a shell call for its two
refusals (a read-only agent's write, and the controller's write in a
controlled stage) and skips its commit scan. Re-measured on CLI 2.1.332 (2026-11-30) under `claude -p`: a `PreToolUse` hook matching `Bash` ran on the Monitor call, but with `tool_name: "Bash"` and the shell command as `command`, not `tool_name: "Monitor"`, `.claude-plugin/plugin.json:161` still matches `Bash|PowerShell`, and `tests/guard-monitor.test.js` feeds a hand-made Monitor payload. Reopen this if the observation
above finds that a background Bash exit does not start a controller turn.

A stage agent's or a judge's own readers go the other way: each goes out
with `run_in_background: false` (`agents/fankeel-judge.md`'s `## Reading`,
`agents/fankeel-brain.md`'s `## Tools`), so its result comes back as the
dispatching agent's own tool result. Claude Code 2.1.302 made that the
default for a subagent's own `Agent` calls in `claude -p`, the Agent SDK,
the desktop app and VS Code
(re-measured on CLI 2.1.332 (2026-11-30) under `claude -p`: a subagent's own `Agent` call came back as its tool result, inner reply inline; the desktop app and VS Code halves were not re-measured, they need those hosts), and in the same release made the desktop app and
VS Code run every subagent the main conversation dispatches in the
background: a `run_in_background` on the controller's dispatch changes
nothing there, the dispatch returns at once and the result arrives as a
notification. On 2026-10-19 a judge sent a reader in the background, and the
reader's hand-back reached the top session rather than the judge, which was
left with nothing to judge; a nested call is foreground by default, so that
reader went to the background only because the judge asked for it. The
design-stage judge of the same day sent six readers in the foreground and all
six returned to it. Observed on 2026-11-02: the `/fankeel-ask` judge of that
day ran in the background, as the desktop app runs every subagent of the main
conversation, and its eight foreground readers all returned to it. So a
background judge with foreground readers does get them back.

**A hand-back waits for the agents it sent.** `hooks/budget.js` refuses a
subagent's `SubagentHandback` while an agent that subagent dispatched has not
stopped, and tells it to end its turn with `waiting`. `outstanding` in
`lib/children.js` reads the parent's id off each `.fankeel/build/spawn/<id>.json`
(`hooks/mod.ts` writes one per Agent call) and the stops `hooks/agent-end.js`
writes, and lets a child go once neither its transcript nor its spawn record
has moved for 11 minutes, the `BUSY_MS` above. It refuses the hand-back call
rather than blocking `SubagentStop`. Claude Code
lets `SubagentStop` block (`decision: "block"`), and a subagent that ends its
turn with `waiting` does fire it: measured on CLI 2.1.332 on 2026-11-26 with a
foreground `general-purpose` subagent under `claude -p`, whose `SubagentStop`
payload carried `last_assistant_message: "waiting"`. The agent measured was not
a stage agent whose hand-back `hooks/budget.js` had refused, and the refusal
stays where it is; moving it to `SubagentStop` is not part of this measurement. With no mod there are no
spawn records, and nothing is held. Seen: on 2026-10-19 a verify gate went out
before its adversary and render review returned
([brain-1](../todo/brain-1.md)).

### What a stage agent is told to read, and what it may write

`renderBrainBrief` prints a `read first:` rule: the newest earlier stage's report
(`previousHandoff` in `lib/handoff.js` walks the record's `moves` back to the first
stage whose report is on disk) and the lines that report left under its `reads:`
block, at most 12 lines and 1,000 characters, with what was left out counted. The
report's own author wrote that block — it is the agent that had read the content —
and `hooks/brief.js` copies it, so the controller opens neither file. A stage with no
earlier report gets pointed at the newest plan-bucket file (`docs.json`'s `role: plan` bucket, `docs/plans/` where none is declared) written since the
task started, if one exists (`newestPlan` in `lib/render.js`). Before either, a
first stage whose task carries a TODO that cites judgements or the user's own words
gets those upstream paths, judgements first and the TODO last, under
`判決與原話是上游原文，整份讀；TODO 是索引` (`upstreamReads` in `lib/render.js`); only
when none of the three exists does it get `read first: none`.

A stage run in the session writes its report before its gate too (`lib/stages.js`,
enforced by `hooks/gate.js`), so a controlled `build` right after an in-session
`design` reads `.fankeel/build/task-<started>/design.md`, the file
`previousHandoff` finds first.

Every brain is told to end its report with that block.

A `design` or `plan` brain may also write one file under the plan bucket, named in an
`artifact:` rule, and commits it through a commit file as `build` does; an `audit`
or `land` brain has no Edit and no git write, so `STAGE_AGENTS` gives them
`fankeel-fixer` (audit only) and an implementer. `land` was run this way in the five
controlled tasks of 2026-10-03/04 (see the last section).

A brain's `Write` is only ever its handoff, `build`'s/`design`'s/`plan`'s commit
file, and `design`'s/`plan`'s one plan bucket file (`docs/90-agent/reference/subagents.md:48`
above) — never the `mockup.html` a frontend `design` task's `design.mockup` rule
asks for, and `agentsFor('design')` gives a controlled design station a
reader, a reviewer and a researcher (the researcher writes only its own research
file), still no agent that can write a page. So a controlled design
station has that rule filtered out rather than handed to a brain that cannot
follow it; an implementer path for it waits on an actual frontend task landing
under a controlled design station (the `下一個前端任務` entry in `docs/90-agent/todo/design-2.md`).

The agents a stage agent dispatches — readers and reviewers, on `survey` and `design` also a researcher, and on `build` also a render reviewer, a fixer and implementers, on `verify` a render reviewer, a verifier, a fixer and an implementer, on `audit` a fixer and an implementer, on `land` an implementer — are a second layer down, but their transcripts land
in the same `subagents/` directory as the stage agent's, each `.meta.json`
naming its `parentAgentId` at `spawnDepth` 2 — so `agentFiles()` in
`lib/usage.js` counts them, flat, beside the agent that sent them (a run on
2026-09-20: one stage agent and five readers in one directory).

The station reads the same directory to say which of them are running now
(`runningAgents` in `lib/usage.js`; the `live-subagents` row is gone with the deleted `Live.tsx` — no component in `station-ui/src` draws subagent rows now, only `agentsOf` in `station-ui/src/lib/live.ts:98` still reads `subagents`). A subagent is finished when the last assistant or user line of its `agent-<id>.jsonl` is an assistant line with text and no tool_use — `agent-<id>.meta.json` is written once, at spawn, and carries no end, so the end is read off the transcript; measured 2026-09-27 on 290 finished agents in one project, 288 ending `end_turn` and 2 ending `stop_reason: null` with text alone. A file that has not moved in 20 minutes is a stopped agent and is dropped. Only a live row is read: `gather()` leaves `subagents` empty otherwise.

`survey` was the only stage this had been run for when the builtin was left at
`false` rather than moved to `true` or `all`, for three checkable reasons (five
tasks have since run every stage controlled — see the last section).

The one stage that was measured then came back a tie, not a win.
[reports/2026-09-20-survey-brain-ab.md](../reports/2026-09-20-survey-brain-ab.md)'s
last round — after four rounds of fixing the stage agent's brief — found the
controlled arm's cost within 1.05× and 0.97× of the uncontrolled one and its
time within 1.44× and 1.57×. Every pair in that report whose context was
recorded shows the controller with *more* context at the gate under the
controlled arm than under the uncontrolled one, including the tied round —
except §5's, where the stage agent dispatched no reader at all, and the
controller came out with less.

The stage a tie was measured on is also the cheapest one to get wrong. Over
this registry's long tasks, `survey` is 7.0% of the spend where `build` and
`verify` together are 63.9%
([reports/2026-09-21-controller-budget.md](../reports/2026-09-21-controller-budget.md) §3,
landed on this same branch) — `stage.agents` can now name `build` or
`verify`, but nothing has measured either one there, and those are the two
stages a default would actually move the number on.

And `build` could be tried then, before any run end to end: `STAGE_AGENTS` in
`lib/stages.js` gives its stage agent readers, reviewers, a render reviewer, a
fixer and implementers, all through the `Agent` tool. The guard above locks the
*controller* out of `Edit`, `Write` and `NotebookEdit`, and out of a shell command that writes; the stage agent has no
`Edit` and no `Workflow`, and gets its edits made by the implementers it sends
(`agents/fankeel-brain.md:4`, `tools: [Read, Grep, Glob, Bash, Write, Agent]`,
where `Write` is for its handoff file). It is refused `git commit` too, so it
asks for each one through a commit file and the controller runs
`scripts/commit.js`, in the repository the controller is standing in
(each implementer builds in its own `isolation: "worktree"` worktree, and the
block naming it is cherry-picked in — see **Where it commits** below) — a Bash call and a message
back each time none of its implementers is still running, never per task, in the controller's
own context, which is a cost the A/B has to count rather than assume away. `verify` gets an implementer for the one thing its agent cannot do,
applying a mutation and restoring the file. A default should wait for that
measurement.

### The task's context.md

`.fankeel/build/task-<started>/context.md` (`contextPath` in `lib/handoff.js`)
holds what a subagent verified, one fact a line: the fact, `path:line`, the
short sha it was read at and, since 2026-11-12, the stage that added it, as
`- <fact> — <path:line> @ <sha> [<stage>]`. The stage is read off the
registry, never typed by the agent. `scripts/context.js add "<fact>" --at
<path:line> --session <id>` is the only writer (any subagent may call it), and
keeps the newest 40, dropping an exact duplicate and replacing a fact read
again at a new sha. `context.js show` marks a line whose sha is not HEAD `(舊)`.

No brief gets the whole file. `slice(entries, { stage, paths })` in
`lib/facts.js` keeps a line when its stage is the brief's own, when its stage
is upstream of it (design takes survey's; plan takes survey's and design's;
verify takes build's; survey, build, audit and land take none), when its path
is one the brief works on, or when it has no stamp at all, which is every line
written before 2026-11-12 until the cap of 40 pushes it out. It then cuts to
the stage's byte cap, oldest first: survey 2,000, design 2,000, plan 1,200,
build 600, verify 800, audit 600, land 200. The brain brief and the ordinary
brief (`pushContext` in `lib/render.js`) take the task's claims as `paths`;
`ledger.js brief --prefix` takes the group's `Files:`. Whatever the cap or
`fit()` drops is counted on one line naming the file, so the agent can open
the rest. The controller gets none of the lines: its prompt block says only
`facts: <path> (<n>)`. Every stage and every dispatched agent writes its
verified facts there.

Build now dispatches one `fankeel:fankeel-brain` per disjoint `ledger.js
groups` group, in parallel, each ending with its own group rather than one
brain working every task in turn; `markInflight`/`clearInflight` in
`lib/registry.js` key each entry by `agentId` so more than one can be in
flight under the same session at once, and the handoff and commit files each
group writes carry that group's number so two brains never write the same
one.

A subagent-only budget hook (`hooks/budget.js`, any subagent — it needs only
`agent_id`) nudges the agent at `SOFT` tokens of its own context (read from its
own transcript) to write a relay file under `.fankeel/build/` and hand off, and
once it reaches `HARD` refuses every tool but a `Write` or `Edit` under
`.fankeel/build/` and `SubagentHandback` — which it still holds back while a
child that agent dispatched is outstanding — the brain that receives a relay path dispatches a fresh
agent with the shared prefix (`ledger.js brief --group <N> --prefix`) plus
that relay file, rather than letting one agent's own context run past either
line. A plan's task size is capped the same way, at read: `lint()` refuses a
task whose declared `Modify:` files add up past `READ_CAP` lines or that name
more than `FILE_CAP` of them.

### Which model a stage agent runs on, what lets it write, and what comes before the switch

`agents/fankeel-brain.md` pins `model: sonnet`. The controller's dispatch rule
(`controlRules` in `lib/stages.js`) passes `model: opus` for `survey`, `design` and `plan`, the
three stages whose product is a judgement, and no model for the other four. A set `stage.model.<stage>` profile key replaces both cases (it puts `model: <value>` on the line). So a stage agent
uses Opus on those three stages and nowhere else unless that key is set (a build implementer runs on the model
its task's Dispatch line names, or on the floor model the brief names when that line says in-session; a
verify, audit or land implementer runs on that floor — `dispatch.floor`, `opus` at least if architectural). Every measurement in this
repository before 2026-09-22 ran an Opus stage agent; a Sonnet one has not been
measured. [decisions/2026-09-22-brain-on-sonnet.md](../../03-decisions/2026-09-22-brain-on-sonnet.md)
records the choice.

On 2026-09-22 the auto mode classifier answered "no verdict" to a stage agent's and an
implementer's Write and Edit into `.fankeel/build/`, six times or more in one session,
so a handoff file could not be written. The remedy tried is a permission and not code:
`.claude/settings.local.json`, per machine and ignored by git, holds
`{"permissions": {"allow": ["Edit(/.fankeel/build/**)"]}}`, and the session wrote it there after the user agreed.
An allow-rule probe found the rule's effect still unproven: no verdict could not be
reproduced on this machine either with or without the rule, so the two outcomes could
not be compared ([2026-09-28-allow-rule-probe.md](../reports/2026-09-28-allow-rule-probe.md)).
No stage agent and no implementer is to write any settings file: that is a rule from
the spec, and no hook enforces it. The fallback an earlier TODO entry asked about, a
report returned in the message when the write fails, is not built.

The installed 0.74.0 had no `STAGE_AGENTS` (it exists now, `lib/stages.js:725`),
and `profile show` read the list as `false` there, so the order then was a release first and the switch after: the user released (see
`Releasing` in [development.md](../../01-guide/development.md)), and only once the installed copy
carried `STAGE_AGENTS` set the profile with
`node scripts/task.js profile set stage.agents all`, which writes the project's profile.
The builtin stays `false`.
What the switch costs is read afterwards from the run it enables, with
`node scripts/ctx.js <session> --by-stage` and that run's `modelUsage`, against the
thresholds the design set (a controller of at most 60 turns and a last gate below
200k — [2026-09-22-all-stages-brain-promoted.md](../../03-decisions/2026-09-22-all-stages-brain-promoted.md)
has the current record). That run happened as the five tasks of 2026-10-03/04 below.

## A user's own sentence, behind `prompt.*`

`stage.agents`, `dispatch.floor` and the rest above are all from a fixed
list of values. `prompt.*` and `security.local` are the profile keys that
are free text; `prompt.*` takes a sentence, `security.local` an ollama
model name or `false`. Set `prompt.all` and any of `prompt.survey`, `prompt.design`, `prompt.plan`,
`prompt.build`, `prompt.verify`, `prompt.audit` or `prompt.land` with
`node scripts/task.js profile set prompt.<key> "<sentence>"` and that sentence
is appended as the rules block's last line, `  - <sentence>`, on every prompt
that block reaches — `prompt.all` first, then `prompt.<the current stage>`,
so a task with both set carries two extra rule lines, not one
(`lib/render.js:159`, `function promptRules(values, stage) {`). `parsePrompt`
in `lib/profile.js` holds it to one line and 200 characters — trimmed but not
lowercased, and refused if it is empty, carries a newline, or runs long
(`lib/profile.js:402`, `key + ' is one line of 1 to ' + PROMPT_MAX + ' characters' };`).
`promptRules` is called once, inside `rulesLines`
(`lib/render.js:278`, `.concat(promptRules(values, data && data.stage))`),
and by `controlBlock` for a controlled stage's own block
(`lib/render.js:176`, `return control && Object.assign({}, control, { rules: control.rules.concat(promptRules(values, stage)) });`),
so `render`, `renderResume` and `renderBrainBrief` — every path that calls
`rulesLines` — all carry it, controlled stage or not. `renderBrief`, the brief
a reader, reviewer, fixer or implementer gets, never calls `rulesLines` and so
never reaches `promptRules` — that return goes to the controller, not to
whoever typed the sentence
(`lib/render.js:157`, `never reaches this — a reader's return is`).

Setting the key prints what it costs: the estimated tokens the injected line
adds per prompt, and each stage's remaining room under the reference-root
2990-byte block cap (header 360, ALWAYS 880 and the stage's own rules 1750
bytes) with the profile as it now reads — a warning, never a
refusal, since the cap belongs to the tests and the sentence belongs to the
user (`scripts/task.js:1770`, `set anyway; this is a warning, not a refusal`)
— computed in `cmdProfile`'s `set` branch off `input-check.js`'s
`estimateTokens` and `lib/render.js`'s `blockSizes`
(`scripts/task.js:1763`, `const n = estimateTokens('\n  - ' + out.value);`).

## What a controlled `build` and `verify` were run through

Five finished tasks ran every stage controlled (2026-10-03/04), and
[the measurement report](../reports/2026-10-04-controlled-stages.md) reads
their transcripts and handoffs seam by seam. Each bullet below keeps how the
seam works and ends with what those runs showed; a second agent, the profile
moving mid-stage and claims were run by hand afterwards, and that report's last
section records them.

- **What the stage agent cannot do.** It has no `AskUserQuestion`, `Edit` or
  `SendMessage`. `skills/fankeel-build/SKILL.md` tells whoever runs the stage to ask
  consent before building on `main`, to use a worktree, to add a `TODO.md` line and
  to resume the same implementer for a fix round. The brief covers `in-session` rows
  (they go to an implementer) and questions (they go in the gate at the end); consent
  at the start, a worktree, a `TODO.md` line and a resumed implementer are not covered.
  Seen: across nine build brains none asked consent (the plan gate did), implementers ran in worktrees, and one brain resumed its implementer with `SendMessage`, which `fankeel-brain.md` does not list yet it succeeded ([report](../reports/2026-10-04-controlled-stages.md#站-agent-做不到的事)).
- **A second agent.** Every user prompt re-injects the controller's "dispatch one
  agent" line. `hooks/brief.js` now writes `inflight` — one mark `{ stage, at,
  agentId?, lap?, group?, kind? }` ([registry.md](registry.md) has the field), or, once a
  build's groups run more than one brain at once, an array of them, one per
  concurrently-running group — on the session's record when a `fankeel-brain`
  starts, skipping one it knows is nested (depth 2+). `await.js` appends the
  `-g<n>` suffix only on `build`, the one stage whose brief names a group
  handoff, and only for a mark carrying a group number unless its `kind` is
  `close`; a `close` mark watches the plain file whatever its `group`. Every other stage's brain writes the plain file, group or not.
  `controlFor` in `lib/stages.js` reads every mark for the current stage
  (`marksOf`) and puts one "already running" line before the dispatch line per
  mark — naming its group when the mark carries one — telling the controller to
  SendMessage that agent and dispatch another for that group only if SendMessage
  says it is gone. `hooks/gate.js` clears every mark on the record — no `agentId`
  scoping — once a real gate arrives, because by then every group's brain for
  that stage has already reported and nothing else is left standing to spare;
  `scripts/await.js`'s `main()` also clears one agent's mark — not the whole
  record, so a sibling's survives — when it judges that brain `lost`, or, for a
  `group` mark, once that group's handoff arrived (a `close` mark is left for `hooks/gate.js`).
  Nothing else does: the one `SubagentStop` hook, `hooks/agent-end.js`, writes
  only `.fankeel/build/agents-<session>.json` for the Pane's agent tree and
  never reads or writes `inflight`. `SubagentStart` fires again on
  every `SendMessage` delivered to a running or resumed agent — ten times for one
  survey agent on 2026-09-27 — and each re-marks it, so a mark says an agent was
  reached since the last matching gate, not that one is working, and
  `hooks/resume.js` does not read it. An agent that died leaves its mark until the
  next gate or the SendMessage fallback.
  Seen: a message sent while the brain was working was absorbed and the brain returned as usual; a survey agent resumed by `SendMessage` after a typed gate answer was re-marked with the same `agentId` and `lap`, and after the user stopped it the mark stayed until `await.js` judged the agent lost, about 11 minutes after its transcript stopped against a 3-minute idle; a group mark is cleared only when `await.js` reports that group's handoff, and one whose handoff reached the controller another way was left standing ([report](../reports/2026-10-04-controlled-stages.md#第二個-agent)).
  Decided on 2026-10-05: the eleven minutes are `BUSY_MS` in `lib/handoff.js`.
  A stopped agent's transcript ends in a tool call that never got its result,
  and `awaitState` waits ten minutes and one more for such a call before it says
  `lost`, because a foreground Bash call may run that long with nothing written.
  Since Claude Code 2.1.311 a foreground call that reaches its timeout is
  answered with the output so far and a line saying it still runs in the
  background; `backgroundedShell` (`lib/handoff.js`) reads such a result, until
  the shell's `<task-notification>` arrives, as a call still out, so `lost`
  waits the same eleven minutes for it (await-17).
  Re-measured on CLI 2.1.332 (2026-11-30): the timeout answer is `Exit code 143` / `Command timed out after 5s` (see "How the controller waits"), and `BACKGROUNDED` in `lib/handoff.js` does not match it: under `claude -p` the call is killed, not moved to the background.
  That wait stays. No `SubagentStop` hook clears a mark: whether it fires when a
  stage agent ends its turn with `waiting` has not been measured, and clearing
  the mark of an agent that is only waiting would let the controller send a
  second one. A group mark whose group handoff reached the controller by any
  path is no longer shown: `lib/render.js` reads the marks through `liveMarks`
  in `lib/handoff.js`, which leaves out a build group mark whose `build-g<n>.md`
  is newer than the mark. A close mark never names a group in the controller's
  line any more (`inflightRule` in `lib/stages.js`); `markInflight` still gives
  it the next free number, and nothing reads it.
- **The profile moves under a running stage.** `hooks/inject.js` re-reads it on every
  prompt, `hooks/brief.js` on every subagent start, `hooks/gate.js` and
  `hooks/resume.js` on every call, `hooks/guard.js` on every main-thread `Edit`,
  `Write` or `NotebookEdit`, and a session record now stores `stage.agents` in the `profile`
  field `task.js start` snapshots — the same mechanism as the rest of that field, present
  whenever its source is not `builtin`; a preset applied
  from the station mid-stage changes what those hooks do to that session's next call.
  The presets also write `guard: ask`, which lowers the project's stored `deny` for the
  sessions that start after it; a running session keeps the guard mode its record holds.
  Seen: a mid-stage flip made `hooks/resume.js` read the new file while the guard kept the session's own recorded mode, and inject, brief and gate could not be told apart because the flip kept survey on `stage.agents` ([report](../reports/2026-10-04-controlled-stages.md#profile-中途翻轉)).
  Seen again on 2026-10-17, with the running stage taken off: a session at a controlled `design`, its record's `profile` snapshot still naming all seven stages, the project file flipped from `survey,design` to `false`, and each hook fed a hand-built copy of the stdin Claude Code sends, once before and once after — a probe of the hooks, not the session triggering them; the snapshot sits in the session record, the flip in the project file. All five read the new file on their next call and none read the snapshot — inject dropped `You are the controller for design` for the plain stage rules, brief went from `you are the stage agent for` to `you are a subagent of`, gate went from a silent pass to `gate not confirmed`, resume stopped writing `design-answer.md`, and guard let the controller's own `Edit` through while refusing a fresh `fankeel:fankeel-brain` dispatch with `is not on stage.agents`. The same live read reaches every other session in the project: flipping to `all` made this patrol's own build a controlled stage on its next prompt, and its next `Write` was refused.
- **Accounting.** A controlled build's commits run as `scripts/commit.js`, not as
  `git commit` in the main transcript, so the station's replay shows none of them, and
  the agents' own edits are sidechain and not replayed either. `scripts/ctx.js` prints
  the controller's series and one summed figure for the agents by default; given a
  single agent's transcript file, `node scripts/ctx.js <agent 檔>` now prints that
  agent's own series directly, which covers the trigger in `docs/90-agent/todo/` for a stage
  agent's own context past 400k. Of 24 resumed agents, 21 had one notification per dispatch (3 had one fewer),
  a resume never re-injected the brief into the agent's context, and the
  transcript keeps the dispatch-time title.
  Seen: the three answers above ([report](../reports/2026-10-04-controlled-stages.md#記帳)).
- **Claims.** A subagent's mutation edit carries the session id of the session that
  dispatched it, so the mutated file lands on that session's claims and stays there
  after the mutation is restored; the ordinary `verify` has the same effect from the
  parent's own mutation. A second live session is not told: the file is not on its own
  claims, so its block lists it only under the other task's touched paths. It meets the
  collision when it edits the file, and under `deny` that edit is refused.
  Seen: a mutator dispatched from a second window put `lib/live.js` on that session's claims for the rest of its task, and an edit from this session was then refused under `deny` ([report](../reports/2026-10-04-controlled-stages.md#claims)).
- **Where it commits.** `scripts/commit.js` commits in the repository at the
  controller's working directory, and does not consult the task's `project`. A
  build brain sends every implementer with `isolation: "worktree"` and puts
  `worktree <path>` — the path the Agent result names — first in that task's
  block; `commit.js` commits the listed paths there with `commit -o`,
  cherry-picks the commit onto HEAD, prints `<base>..<sha>`, and removes the
  worktree and its branch, or prints `kept <path> — <why>` when git will not.
  Before removing, it cleans untracked scratch in the worktree (only when no
  tracked file is edited) and retries the removal once on Windows. A `kept ...
  unregistered` line means git dropped the worktree but its directory is still
  on disk because a shell remains in it.
  A cherry-pick conflict is aborted — HEAD and the working tree unchanged,
  earlier blocks kept, the worktree kept — and printed as `conflict <paths>`
  with exit 1; the brain re-dispatches that task once on the new HEAD without
  asking, and a second conflict stops the build with the paths in its handoff.
  `ledger.js --plan <f> ready --worktree` is what lets two tasks sharing a
  `Modify:` or `Test:` file go out together; `groups` counts them too, except under a brain build (`stage.agents` names build), where it applies the same worktree exemption and cuts by dependency depth.
  Because Agent's `isolation: "worktree"` bases a new worktree on
  `origin/main`, and this repository is never pushed, a worktree's HEAD can
  be stale against what the brain read at dispatch time; before dispatching,
  the brain runs `git rev-parse HEAD` itself and tells every worktree-isolated
  implementer, before its first edit, to run `git checkout --detach <that sha>` in
  its own worktree. The pre-answered delete stop refuses reset --hard, and git refuses a checkout over uncommitted work.
  A claim made from inside a worktree is keyed on the main tree's path, not the
  worktree's: `logicalFile` in `lib/guard.js` strips a `.fankeel/worktrees/<id8>/`
  or `.claude/worktrees/agent-<hex>/` segment, and asks git only for a linked
  worktree outside the root that shares its git-common-dir — so an implementer's
  edit in `isolation: "worktree"` collides with a neighbour exactly as the same
  edit in the main tree would.
  Seen: all five commits of one task landed on main; four implementer worktrees of another were left behind, merged and empty of new work, and why `commit.js` did not remove them is not in the record; a task whose `project` differs from the cwd did not occur ([report](../reports/2026-10-04-controlled-stages.md#在哪提交)). Ruled 2026-10-15: `commit.js` commits in the repository of its cwd, by design, and a task whose `project` is not the cwd is a known limit rather than an open seam — run its commit from that project's directory.

## Calibration — why each always-on rule exists

The four always-on rules in `lib/stages.js` (`ALWAYS`) exist because
something specific broke without them, not for balance. The fankeel skill
states each rule in one line; this is the break behind it.

| rule | cause | Bad → Good | exemptions |
|---|---|---|---|
| `ALWAYS[0]` — ask with `AskUserQuestion`; option one is the approval; `(Recommended)` is a label, never a position | a real design stage ended with three numbered options in a paragraph — asking, and also the failure: the options were on screen and the user still had to type one out (`lib/stages.js`, the comment above `ALWAYS`) | Bad: "Here are three options: 1)… 2)… 3)… which would you like?" typed in prose. Good: an `AskUserQuestion` call, option one wired to advance, `(Recommended)` on whichever finding backs it | none |
| `ALWAYS[1]` — background belongs in the option descriptions, consequence first; stem is one line | `background inside the question` was read as *inside the question stem*, and a design stage asked a 491-character question (`tests/stages.test.js`, the comment above this rule's test) | Bad: a one-line stem carrying the whole rationale ahead of the options. Good: a short stem, the rationale moved into the description of the option it is about | none |
| `ALWAYS[2]` — say what you actually did, and a dispatch before it goes: how many, which model | only `survey` said what it was sending; a fan-out nobody announced is spend the user is paying for and could not see coming (`lib/stages.js`, the comment above `ALWAYS`) | Bad: naming one model in the wrap-up, after four subagents already ran. Good: "dispatching 4 readers, sonnet" stated before they go | none — covers every stage that dispatches |
| `ALWAYS[3]` — CJK characters written directly; a code concept named in code, not translated | one real session, two failures: of seventeen `AskUserQuestion` calls, the two whose Chinese was serialised as escapes corrupted mid-word and did not parse, and the fifteen written as characters all went through; and one identifier, `overdue`, once translated, drifted to a homophone the second time it was typed — 35 times one way, 8 the other — so the two spellings read as two concepts (`lib/stages.js`, the comment above `ALWAYS`) | Bad: Chinese typed as escape sequences in a tool call, or `overdue` translated in prose. Good: the characters themselves, and the identifier as the code spells it | none |

## Dispatching from the main session — measured

Where a dispatch's result lands, and why the main conversation's `run_in_background` decides nothing, is under `### How the controller waits` above.

**What stacks up a context is raw output arriving in it, not work being done** —
and the fix for that is at the source, which is what every stage's `Output:` rule
is for: measured 2026-08-26, a `| grep` kept the two lines of a full `npm test`
run that decide it, some two thousand times better than a subagent reading it.

But that measures **filtering output you have already produced**; work not yet
done is where dispatch pays, in residue rather than money or wall-clock. The runs
are under `## When to dispatch one` above.

Delegating a wide search saves this context and nothing else; delegating something that has to report at length does not even buy that.

Every reader costs a system prompt whether or not it had a distinct question.
The test is what comes back: **if two readers would return the same shape of
answer about different files, they are one reader with a list** — give it the
list. Fan out on distinct questions, not on file count.

### From the fankeel skill, at length

A user who has said, this session, not to dispatch is not a third way: nothing
removes the leftovers, and the work stays here — for this session, and written
down as this session's. The plan writes `in-session — the user said so this
session` on Task 1's `**Dispatch:**` line and `same reason as Task 1` after it,
and the build reviewer runs here as a ruling recorded once.
Nothing else settles it that way — not a host, and not a tool's gate read as
an instruction. The host opens one tool, **Workflow**, on five things:
`ultracode` in the prompt, ultracode on for the session, the user asking for a
workflow in their own words, a skill the user invoked whose instructions say to
run one, or a saved workflow by name; the **Agent** tool has no gate, and the
Workflow tool's own description points at it for anything short of a workflow.

**Profile `dispatch.inflight` sets how many go in one response, eight by
default.** Past that you are guessing at the split rather than deciding it.
Fan out on distinct questions, not on file count: if two readers would return
the same shape of answer about different files, they are one reader with a
list. Its range is 1 to 20.

**Where a plan exists, none of that is guesswork and none of it is yours.**
`lib/plantasks.js` groups a plan's tasks and gives each group its dispatch
surface — one task is `agent`, two are `agents` in one response, three or more
are one `workflow`, and `agents` too where the grouping is unproven or build runs under a stage agent; the
fankeel-plan skill has the rules. `node <plugin>/scripts/ledger.js --plan <f> groups`
prints it beside each group, and `build` reads it there rather than deriving one
from the group's size. A group carrying a diagnostic never reaches `workflow`,
whatever its size.

The surface is the batch shape, not the implementer decision: a task whose own
`**Dispatch:**` line reads `in-session` is not dispatched at all, whatever
surface its group carries.

**`dispatch.inflight` (eight by default) has one exception that is not yours to press.**
Eight is where guessing at the split begins; a script does not guess, because it
holds the list and it holds the join. So the shape an eight-agent batch cannot
express is a fan-out whose
output feeds another fan-out — review six dimensions, then verify each finding
one of them returned. As a `pipeline` in the **Workflow** tool the intermediates
live inside the script and what comes back is the join.

`/fankeel` is the fourth of those five: where a stage's rule names a chain as
one workflow, that rule is the opt-in, and the host's own run dialog is where
the spend is authorised — it lists the phases and the agent count before
anything runs. A shape no rule names is offered, not launched: name it and
roughly what it would cost, and let the user say so. It is
still a job inside a stage rather than the stage itself — a workflow's
`phases` are its own, declared in its script, and none of them is this route's
gate. **Unmeasured against a control here**; the runs are in
[docs/reports/2026-09-04-chains-as-workflows.md](../reports/2026-09-04-chains-as-workflows.md), dated.

The one exception to delegating a job rather than the stage is behind a profile key. Each stage `stage.agents` names goes
to a `fankeel:fankeel-brain` stage agent and this session gets the
controller's block in place of the stage's: the brief carries the stage's
rules and shape, the report and its gate come back as a file under
`.fankeel/build/` (on `build`, `design`, `plan` and `verify`, a commit request comes back first — on `build` each time
none of its implementers is still running, never per task — and this session relays it), and the gate is still asked here: this session copies that file's
gate word for word, and `hooks/gate.js` checks the copy, adds the four plain lines under it and sends a mended or botched copy as the file's own gate through `updatedInput`. The section *A stage agent, behind `stage.agents`* above has how.

## Measured in the stage skills, kept here

Each line is the reason a stage skill gives for a rule. The rule stays in the
skill; the measurement and its date live here.

- survey, *A reader greps before it reads*: on 2026-09-23, 74 surveys spent
  33% of their reads on whole files and read one file again 104 times.
- survey, the patrol report: on 2026-10-01 a patrol that re-checked only
  `## Ready` and part of `## Blocked`, and was relayed as a path alone, was
  sent back by the user.
- survey, `readGate`: on 2026-10-17 a report that counted 29 and checked 7
  was the reason the script refuses a patrol gate with an entry unnamed.
- verify, the suite: about fifty thousand characters, measured 2026-08-26
  and rounded, because an exact figure is false again by the next commit that
  adds a test — where two lines decide it.
- verify, one reader per page: the nearest measurement — one reader per page
  plus the diff, the inline arm asked the same joint question — put the
  residue at about 11.46× rather than 9.2×, the money at 0.95× and the
  wall-clock at 0.56× ([2026-09-07-join-pair.md](../reports/2026-09-07-join-pair.md)).
- verify, the adversary's transcripts: on 2026-09-23, without the
  `subagents:` path, the adversary ruled two re-reviews that did run as
  self-report.
- verify, fixes routed to build: on 2026-09-06 five unreviewed fixes landed
  in verify.

# Telling a subagent apart, when a hook has to

`hooks/carry.js` has to, because a subagent owns no task and must never be
offered one. The field for it is **`agent_id`**, and Claude Code says so itself:

> Subagent identifier. Present only when the hook fires from within a subagent
> (e.g., a tool called by an AgentTool worker). Absent for the main thread, even
> in `--agent` sessions. **Use this field (not `agent_type`) to distinguish
> subagent calls from main-thread calls.**

`agent_type` is the trap. It is set inside a subagent *and* on the main thread of
a session started with `--agent` — and that second one is a real session, which
does own tasks and does get the offer. A hook filtering on the type would refuse
the person it was written for.

## What it deliberately is not

- **Not the stage rules.** A subagent is not running the pipeline; it is doing one
  bounded job inside somebody else's stage. "One bullet per change, with its
  module" is instructions for work it is not doing.
- **Not a registry entry.** A subagent is not a session and does not own a task.
  Giving it one would put a second claimant on its own parent's files.
- **Not a replacement for what compressing agents already do.** If a subagent
  already knows how to return little, this adds the thing it cannot know: which
  task it belongs to and which files are spoken for.

The scope guard reaches subagents on its own — `PreToolUse` fires inside them —
so a subagent editing a file another live session claimed hits the same block the
parent would. `PostToolUse` fires there too and looks the entry up by the parent's
session id, so what a subagent edits is claimed by the task that dispatched it.
That is why the brief carries the touched list and asks for nothing back about it:
a returned file list would be a slower, unparsed copy of a record already written.

[Back to the index](../../README.md) · [Back to the front page](../../../README.md)
