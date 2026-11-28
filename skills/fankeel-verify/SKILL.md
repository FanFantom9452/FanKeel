---
name: fankeel-verify
description: The verify stage — evidence before claims, requirements checked line by line, and the documents this change just made false. Use for the verify stage of a fankeel task, before claiming work is complete or passing, before a commit or PR, or when checking whether a change broke the documentation describing it.
version: 0.266.1
status: current
last_verified: 2026-11-09
source_of_truth: lib/stages.js, scripts/docs-check.js
---

# fankeel-verify

Produces evidence, not confidence.

**Done when** every claim has a row with the evidence beside it, the adversary
has read that table, and `docs-check` has been run. A row that did not hold does
not reopen the stage: it is a finding whose destination is `build` — the
report's slot says `→ build` — and the gate is where it is sent, not another lap
around this one.

- `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。

## Not a defect

| Looks like a finding | Why it is not |
|---|---|
| A defeated row sent to `build` instead of fixed here | `lib/stages.js:346` requires it (`Half-built or needing a test`) — only a page false in docs/ or README is fixed here. |
| An adversary returning only the rows it defeated | Its charter is that scope alone — `lib/stages.js:349` (`keep only what it defeats`) — a clean pass elsewhere is not it skipping anything. |
| A coverage line reading `9 of 21`, not every page | `lib/stages.js:348` requires the denominator stated, not every page read (`nine of twenty-one pages`) — that is the complete claim, not a shortfall. |

## The iron law

```
NO COMPLETION CLAIM WITHOUT FRESH VERIFICATION EVIDENCE
```

**If you have not run the verification command in this message, you cannot claim
it passes.** Violating the letter of this is violating the spirit of it.

Before any claim:

1. **Identify** the command that proves it.
2. **Run** it in full — fresh, complete, not a subset.
3. **Read** the whole output, the exit code, the failure count.
4. **Check** the output actually confirms the claim.
5. **Only then** say so, with the evidence.

Skipping any step is not verifying.

## What each claim requires

| Claim | Requires | Not sufficient |
|---|---|---|
| Tests pass | the test command's output, 0 failures | a previous run, "should pass" |
| Linter clean | the linter's output, 0 errors | a partial check, extrapolation |
| Build succeeds | the build command, exit 0 | the linter passing, logs looking fine |
| Bug fixed | the original symptom retested | the code changed |
| Regression test works | red-green verified: revert the fix, watch it fail, restore | it passes once |
| Tests catch faults | mutations applied N / killed K / survived S, one `path:line` per survivor | one mutation that was killed |
| An agent finished | the VCS diff | the agent's report |
| Requirements met | line by line against the judgements and user's words `upstream.js sources --session <id>` prints; the plan and TODO only as reference | tests passing, the plan alone |
| A cost, token or count figure | one command's raw, unpiped, untruncated output, pasted verbatim | a model's estimate, a retyped command, a number carried over from an earlier run |

A figure here has broken three ways on this repository alone: a report's own
number cut to ten by a piped `head`, a regex that miscounted twice, and a
number retyped from memory. The row above stops all three: the evidence cell
is the command's own output.

**The upstream table.** Where `sources` prints a `judgement` line, the report
carries a table headed `| 上游 path:行 | 證據 |`: one row per rule in each
judgement and per sentence of the user's words, the evidence beside it.
`task.js stage` refuses to leave verify without that header.

## Always run: build, test and lint

Whether or not anyone claimed them, verify runs every one of build, test and
lint that the project declares — a `package.json` script or a Makefile target
of that name — and pastes each output as its own row of the evidence, under
the same rule as the table above. Find them with
`node -e "console.log(Object.keys(require('./package.json').scripts || {}))"` and
`grep -E '^(build|test|lint):' Makefile`. A project that declares none of the
three says so in one line: `none declared`.

Where `.fankeel/suite.json` declares a `task` tier, that tier is the build
and lint rows instead of the names above: run each entry's `run` from its
`dir` and paste each output as its own row. A project that declares no
`task` tier keeps the names above.

The test row is `node <plugin>/scripts/suite.js --session <id> --fast`, and
the last line it prints is what gets quoted. On red, `owned by` lines before it
make the red gate Back to Build / Stay in Verify / 暫停 plus `通知鄰座`, as in fankeel-land's red-stops rule. `--fast` runs `package.json`'s
`test:fast` — the suite without the tests named `@slow` — where there is one,
and the whole `test` script where there is not, saying so. A fast record is
not land's: land's `suite.js --check` refuses it by name, and land runs the
whole suite. Where there was no `test:fast`, the record is a whole run and
stands.

## Red flags — stop

"should", "probably", "seems to". Any expression of satisfaction before the
command has run — "Great", "Perfect", "Done". Committing or opening a PR without
verifying. Trusting an agent's success report. "Just this once." Being tired and
wanting the work over.

Rewording does not exempt you. Any phrasing that implies success without a run is
the same violation.

## Documentation verification

The step with no counterpart anywhere else, and the reason half-verified changes
ship:

```
node <plugin>/scripts/docs-check.js [--root <dir>]
```

That catches references that no longer resolve. Then ask the question no scanner
can: **which page does this change make false?**

A renamed export, a changed default, a removed flag, a moved file — each has a
page somewhere that still says the old thing, and every reference in it still
resolves. Name the page and the line.

A page false only in `docs/` or README, two files at most and no test, is
fixed here: dispatch `subagent_type: fankeel:fankeel-fixer` with the page and
the exact correction. It returns which lines changed, this stage re-runs
`docs-check` itself, and writes the commit file its brief names. `skills/`,
`agents/`, code, comments, layout and any fix needing a red-then-green cycle
are `build`'s.

A change that is correct and leaves three pages describing the old behaviour has
been half verified.

**A coverage claim states its denominator.** Nine pages read of the twenty-one
whose role says they must match the code is nine of twenty-one, not "the pages".
`survey` is already honest this way — it prints what the scanner skipped and why
— and this stage had no counterpart, which is how a documentation pass that read
nine of them reported as though it had read them all.

**This stage is where both halves of the delegation rule are visible at once.**

The suite is the case *against* dispatching. Its output is machine-shaped: two lines decide it,
and `| grep -E '^ℹ (pass|fail)'` removes the rest for nothing. A subagent there
would read all of it in a context that gets thrown away and charge a system
prompt for the privilege.

The question above it is the case *for*. "Which page does this change make false"
is judgement over pages nothing can grep — wide reading, narrow answer. What it
buys is a smaller context rather than a cheaper or a quicker one, and less of
that than it looks: the pages here have already been named.
Dispatch it anyway, as `fankeel-reader`: one reader per page the change
plausibly touched, several in one response so they run at once — the count is profile `dispatch.inflight`, eight by
default, and the fankeel skill's *Dispatch by default, never the filtering*
says why — each given the **path** to a diff file
and asked only what is now false and where. Never tell a reader what you
expect it to find: a brief saying a page was less likely to have drifted got
`no drift` back. Ask the same question of every target, with no ranking among
them. Never a pasted diff: it lands the whole change in this context, which
is the cost dispatching exists to avoid.
Pass `subagent_type: fankeel:fankeel-reader` and the model explicitly — the floor model
the brief names (`dispatch.floor`). Say how many are going and on which
model as they go out — a fan-out the user did not see coming is spend they
were never given the chance to question.

What you do not dispatch is this stage. The evidence table, the red-green
discipline and the gate stay here — a subagent has none of these rules.

## One verifier per task, where a ledger exists

```
node <plugin>/scripts/ledger.js --plan <file> ranges
```

Each row is one completed task and the range its diff occupies, pinned at both
ends. **Pinned at both ends is not the same as disjoint** — a fix that landed
inside a task's span carries its own row for commits that row already covers,
and this branch's own ledger has three of those. So the report ends on a
paragraph computed from the rows rather than asserted over them, and it says
which shape it found and what to do: send the containing row and drop the row
it contains, send one of two rows recording the same range, send both where
they cross because no single range names their union, and treat a range git
could not read back as unverified rather than as disjoint. Where it finds none
of that, **the verifiers go out in one response** — `dispatch.inflight` still sets how many (eight by default),
and a plan of ten goes eight then two. Dispatch it as
`subagent_type: fankeel:fankeel-verifier`; the model comes from that agent
file, not typed by hand here. Say how many and on which model in the response
that sends them.

Give each one its range, the task's text from the plan — the task's `Covers:` line
with it, as `ledger.js brief` prints it — and the path to
`.fankeel/map.md`. Never a paste of the session's history, and never the diff:
a returned diff puts the whole change back in this context, which is the cost
dispatching exists to avoid.

**The evidence file is one table headed `| R | 主張 | 證據 |`.** The `R` cell
holds the requirement ids the row proves, from the task's `Covers:` line:
`R1` or `R1, R3`, comma separated. `-` marks a row that proves no single `R`
(a suite run, a cross-cutting check). The station's requirement thread
(`lib/thread.js`) joins evidence to the spec's `R` bullets by this cell, so a
row proving `R2` that says `-` leaves `R2` showing `缺` for evidence.

**A feature file covers the change: the verifier cites it.** Where
`.fankeel/verify/` holds feature files, run this for each row's range before
the verifiers go out:

```
node <plugin>/scripts/verify-map.js --range <range>
```

It matches the range's changed paths against each feature file's `src`, using
`pagesTouched()` (`lib/shots.js:181` `function pagesTouched(targets, paths)`). For a `kind: page` file with `render:`, the `src` is that of the
render.json pages it names. It prints one feature file per line, or `none`.
Give that row's verifier every file printed, beside the map. The verifier
runs the file's `## Doctor` first: a check that fails becomes a `blocked` row,
not a pass. It then follows `## Drive` and cites `<feature>.md` and the step
number in every row it writes from them. `.fankeel/verify/README.md` holds the
format and the rule that cleanup never deletes evidence. In this first slice,
a changed path that no feature file covers produces no row. `none` is the
common answer and needs no mention in the report.

A row reading `(no range recorded)` is a task that landed without one. It is not
skipped — it is verified here, against `git log`, and the reason it has no range
is a finding for the report.

A row reading `fix <range> — <what>` is a fix that came back from this stage
once already, committed and reviewed in `build` the way a task is. Verify it
like a task row. A commit on the branch that appears in neither list is the
finding: a change nobody reviewed, and where it came from is the first
question.

With no ledger there is no row and no fan-out: the claims are verified in this
session, one table, exactly as below.

**Where the host opens it, the chain is one workflow.** Verifiers then an
adversary is a fan-out whose output feeds another fan-out — the one shape the
fankeel skill says only the Workflow tool covers — and this paragraph is the
opt-in the host's fourth valve names: a skill the user invoked whose
instructions say to run one. Run the tasks through a `pipeline` with two
stages: the verifier for a task writes its evidence rows to a file under
`.fankeel/build/<plan>/`, not a scratchpad that gets cleared, and returns the
path; the adversary for that task reads the path and returns, under a
`schema`, only the rows it defeats. Every `agent` call carries `model`, and
`dispatch.floor`, as the brief names it, is the floor there as it is here. What returns is the join — per
task, the rows and the rows defeated. An `agent` call's own return already
stays in the script rather than reaching this context, so writing to a file
buys nothing there; what it keeps the rows out of is the join itself, the
value the script does return. The ruling stays here, over the join: a row one
task leaned on that another task's adversary defeated is the cross-task
reading, and no agent makes it. The Agent form below is the fallback, for a
session where the user said not to dispatch, or declined the host's run
dialog.

## The adversary

**Before the question, one read-only adversary over the evidence.** The reviewer
at `build` reads a diff; this one reads the table above, and it is aimed at the
link between a claim and the evidence beside it rather than at the conclusion.

- **Was it run?** Not read, not remembered, not carried over from an earlier run.
- **On what?** The thing the claim is about, not a smaller thing beside it.
- **Could it have failed?** A check with no path to a negative is not evidence.
- **Out of what?** The denominator above.

It gets **paths, never a paste**, and is asked only for the rows it defeats — say
why, because every line it returns lands here and is re-read on every later turn.
Dispatch it as `subagent_type: fankeel:fankeel-reviewer` too — the same agent as
build's per-task reviewer — and let its file pin the model rather than
typing one here. Its brief also asks for the `## Security` lens of its agent
file, once, over the branch's whole range: a finding there is a defeated row
like any other.

Where `sources` printed upstream, the brief also names every `judgement`
and `words` path and asks where what was built does not match them; each
mismatch is a defeated row.

Before dispatching, run `node <plugin>/scripts/lenses.js <the base>..HEAD` over
that same whole range and put what it printed in the brief too: `none`, or the
`## Silent failure` lens and the `## Comment` lens by name, whichever it named,
and, when it printed `## Blast radius`, that block as it stands — a changed file
that `verify.blast` (`task.js profile show`) or more files require, with the
callers listed. Tell the adversary to read those callers against the change.

Where the project's profile says `sensitive.review` is `true`
(`task.js profile show`), the adversary's brief also asks for the
`## Sensitive` lens over that whole range; a finding there is a defeated row.

When the claim under evidence is about what a page shows,
dispatch `subagent_type: fankeel:fankeel-render-reviewer` beside it — its
file pins `sonnet` — with the ask, the approved mockup's path, the user map
(`users.md`) where the task has one, design.md, and `.fankeel/render.json`; it shoots every role and page itself, and its first
line is `disposition: recapture`, `fix` or `ship`. It passes only with a `quality: ship` line; else a
defeated row. The evidence table takes one row per flow in design.md's flow
table: the `F<n>`, its `done when`, and the reviewer's `walk F<n>: ok` or
`stuck:` line as the evidence; a `stuck:` row is a defeated row.
Before it goes out, run `node <plugin>/scripts/render.js preflight` and start each `down:` origin's `start:` in your own background Bash (where it reads `start: none declared`, ask now); one refused is asked now with its `allow:` line, never queued.
Leave it off a change with no screen behind it.
Each changed page: `node <plugin>/scripts/blocks.js --range <base>..HEAD` lists
tests guarding a removed block; a `gone:` line is a defeated row.
No `.fankeel/render.json` is not a reason to skip the render reviewer: give it a page path. It has no way past: not a ruling, and never a gate option such as "look manually" or "back to build".
Its return, saved under `.fankeel/build/task-<started>/`, is the file build
passes as `ledger.js --plan <file> --range <BASE>..<sha> --render <file> fix "<what>"`
for the fix that answers a page row; where `render.json` gives that page a `src`, or the fix changes a file detected as UI under it, without it the fix is refused.

Beside the render reviewer, run `node <plugin>/scripts/mockup-match.js --pair <name> --mockup <the mockup's render.html>`
for each pair in `.fankeel/mockup-match.json` whose page the change touches: the Pane pair with `--survey` naming
this task's real survey.md — never a fixture-fed page; design-2 passed verify on one while 25 of 30 rows of the
real Pane opened nothing — and a station pair with `--page <render.json page>`. One evidence row per pair, its
printed lines as the evidence; a gap line is a defeated row, exit 2 a missing input to supply, not a pass.
A non-zero mockup-match exit is never `ship`.

**`security.local` set: a local first pass.** Before dispatching the adversary,
run `node <plugin>/scripts/security-local.js --range <base>..HEAD --model <the value> --out .fankeel/build/task-<started>/security-local.txt`,
the value read off `node <plugin>/scripts/task.js profile show`. It reads the
`## Security` section of `agents/fankeel-reviewer.md` itself, sends it and the
range's diff to ollama, and keeps only the reply's `path:line: <tag>` lines. Put
the file's path in the adversary's brief: the lens then confirms those lines one
by one instead of reading the whole range. A non-zero exit — ollama not running,
the model not pulled — goes in the report with the line it printed, and the lens
runs in full, as it would with the key unset.

**Give it the transcripts.** A brain's verify brief carries a `subagents:` line —
`<session>/subagents/`, one `agent-<id>.jsonl` per subagent this session
dispatched. Pass that path with the others, so *was it run?* is checked against
the transcript rather than against a report saying so.

It **reads the method rather than probing it.** Red-green belongs to this session
and is already in the table above; a mutation goes to `fankeel:fankeel-mutator`
with `isolation: "worktree"`, so it runs beside the others. Where the method does not say whether a check could have
failed, that is itself the finding: say so rather than guess.

A defeated row goes to `build`, and the slot says so. It is a **ruling here and
a route decision at the gate** — the same standing the per-task reviewer's
findings have — never an automatic lap back through this stage.

**When the adversary returns any row, one more reviewer confirms them
before build sees them.** Dispatch one more `subagent_type:
fankeel:fankeel-reviewer` with its agent file's `## Verify` mode, the same
range, and the whole list the adversary defeated — one dispatch, not one
per row. Only a row it marks `CONFIRMED` or `PLAUSIBLE` is a defeated row
at the gate; one it drops did not hold after all.
This one is the exception to letting the agent file pin the model: pass
`model` on it, a model other than the adversary's — the adversary ran on the
file's own `sonnet`, so the confirmer goes as `opus` — because a confirmer
sharing the adversary's model shares its blind spots.

## Half-built sends it back

Verify is not where the bar gets lowered. Anything unfinished returns to
`build` — and so does every fix but one. **The only commit this stage makes is
the one docs-only `Fix:`** (docs/ or README, two files at most, no test), by the
controller from the commit file. A defeated row, a test that should have
reddened and did not, any other page found false: each is routed to `build` at
the gate, where the fix gets BASE, one reviewer over its range and a `Fix:`
line.

## Output

```
$ <command>
<the line that decided it>
```

```
- <what you claimed> — held / did not hold
- docs: <page:line that is now false, or "none">
- fixed here: <page:line>, <docs-check>
- adversary: <the claim it defeated → build, or "nothing">
then AskUserQuestion
```

Filter the run. Never paste the suite's output to report two lines. Before asking, write this report
to `.fankeel/build/task-<started>/verify.md` ending in a ```` ```json gate ````
block holding the exact questions; `hooks/gate.js` refuses the gate otherwise.
