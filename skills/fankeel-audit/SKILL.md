---
name: fankeel-audit
description: Audit documentation against the code it describes — dead references, pages that stopped being true, two pages describing one thing, plans whose work has landed, orphans. Use for /fankeel-audit, "check the docs", "what is out of date", "文件審查", before a release, or when two documents disagree.
argument-hint: "[--root <dir>] [--since <days>]"
version: 0.274.0
status: current
last_verified: 2026-11-09
source_of_truth: scripts/docs-check.js, scripts/docs-audit.js, scripts/residue.js, scripts/memory-check.js
---

# fankeel-audit

The reading pass. `docs-check` asks whether every reference still resolves;
this asks the question underneath it — **which of these pages has quietly
stopped being true, and which two of them disagree.**

**Done when** the five scanners have been run and quoted, the adversary has read
the findings, and everything not being fixed here carries a `routed:` line naming
its TODO state — the entry's `state`, or its `TODO.md` heading. Nothing found is a finding — say what you read and stop.
The condition is the same whichever way this page is read; only the gate under it
differs.

- `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。

## Not a defect

Only the first five rows of the sweep below fail the run. These six read like
findings and are not.

| Looks like a finding | Why it is not |
|---|---|
| Two reference pages both naming the same file | Sharing a file is the shortlist for reading, not the defect — only when neither page defers to the other does single source of truth actually break. |
| A page nothing else links to | Reported only when the project has no index at all — an orphan, or the index itself is the real gap, not the page. |
| A directory with no reference document | Code nobody wrote a page about is a gap to name, or a deliberately internal area — either way it is not itself a dead reference. |
| Markdown outside every declared bucket | The fix for `unfiled` is a bucket added to `docs.json`, not an edit to the file — the file did nothing wrong. |
| A reference page dated by git, not by a stated `last_verified` | `undeclared` pages carry no frontmatter contract at all — their date is whatever git recorded, and that is a gap in the contract, not evidence the page is stale. |
| A `source_of_truth` entry that resolves to no file | Several are legitimate on any given day — a page saying it is the index, or that it is the prompt with no upstream. The line exists for the one with a typo in it, which is indistinguishable from those while both are silent. |

Why each rule is what it is, under the same headings: [rationale-audit.md](../../docs/90-agent/reference/rationale-audit.md).

## Run all five

```
node <plugin>/scripts/docs-check.js [--root <dir>]
node <plugin>/scripts/residue.js [--root <dir>]
node <plugin>/scripts/docs-audit.js [--root <dir>] [--since <days>] --record
node <plugin>/scripts/memory-check.js [--root <dir>] [--config-dir <dir>]
node <plugin>/scripts/input-check.js [--root <dir>] [--config-dir <dir>]
```

`--root` picks one project out of a workspace holding several. `--since`
defaults to 14 days, which is the cadence this is built for: not on a typo fix,
not skipped for a quarter.

`--record` writes `.fankeel/audit.json` — `{ "last": "<date>" }`, committed —
and `orient`'s `todo:` block says `audit: N 天未跑` once that is more than 14
days old. That line is the whole reminder. The same file keeps `rejected`
(below), `findings` — what the last run found, each
`{ id, target, what, state, first }`, written by `--found` — and `judged`,
the rule-text pairs already read (`## Rule text said twice`).

**The verification map, reconciled.** Where `.fankeel/verify/` holds
feature files, the same fortnightly pass runs

```
node <plugin>/scripts/verify-map.js [--root <dir>]
```

and quotes its `warn:` lines along with the five above. Then send one
`subagent_type: fankeel:fankeel-reader` per feature file, several in one
response (`dispatch.inflight`, eight by default), on the profile's
`dispatch.floor`. Each reader gets the file's path and reads its `## Reach`,
`## Drive`, `## Gotchas` and `## Doctor` against the source its `src` names.
It returns one line: `clean` when every command, route and flag the file
names is still in that source; `changed` with the step and the `path:line`
that moved; or `blocked` with what it could not read. A `changed` file is
fixed the way a dead reference is, by a `fankeel:fankeel-fixer` given the file
and the correction. The fix also rewrites `status` and `last_checked`. The
live pass, which drives the feature, is not part of this audit yet.

Quote what came back. A description of what a scanner said is not what it said.

A dead path is a bug in a reference document and history in an archive.
`docs-check` reads the role from `docs.json` and grades it that way.

A dead reference or a stale quote with no test of its own is exactly this
kind of fix: dispatch `subagent_type: fankeel:fankeel-fixer` with the page and the
correction, never more than two files at once, and re-run `docs-check`
yourself once it returns.

### The one that is not about documents

`residue.js` asks what is in this tree that nobody decided about. There is no
heuristic for "unused" and no list of suspicious filenames: every line is a fact
somebody could check by hand.

`--dry-run` only lists; `--sweep` deletes the spent worktrees and their branches, and land runs it ([scanners.md](../../docs/01-guide/scanners.md)).

| | | fails the run |
|---|---|---|
| untracked and not ignored | somebody has to commit it, ignore it or delete it, and nobody has | yes |
| a worktree whose branch is merged and is clean | one that has been spent; a dirty one is listed apart, as context | yes |
| an environment nothing can rebuild or run | see below | yes |
| ignored paths, with their size | a 73 GB build directory is not a bug; not knowing about it is | no |
| directories with no files at any depth | git cannot record one, so "commit it" is not on the menu | no |

**Three of the five need git and two do not**, so run it outside a repository
too. That is where it finds the most: in one real workspace ten of eleven
projects had never been `git init`-ed, and every scanner that starts from what is
committed reported nothing at all about them.

### An environment nothing can rebuild or run

| | |
|---|---|
| **no Python manifest beside it** | no `pyproject.toml`, `requirements.txt`, `setup.py`, `setup.cfg`, `Pipfile` or `environment.yml` in the same directory. Nothing here can rebuild it, so whatever is inside is all there is |
| **interpreter gone** | the `home` line in `pyvenv.cfg` names a path that is not on this machine. This is what a tree copied from another computer looks like: it cannot be activated and it cannot be rebuilt |

### The native memory

`memory-check.js` reads Claude Code's own memory for this project —
`<configDir>/projects/<slug>/memory/` — the notes nothing else in this
plugin ever prunes. It reports mechanically: the index and the directory
disagreeing about which files exist, a cited repository path that is gone, a
`path:line` past the end of its file. Those three fail the run. A `stale`
line — an entry's `modified` older than the last commit to a path it cites —
is listed, never failed: a correct memory can still cite a file that changed
after it was written.

A memory entry `memory-check` finds wrong is corrected by adding a
`**Corrected YYYY-MM-DD:**` line naming what was wrong, never by a silent
rewrite, for example `**Corrected 2026-10-18:** <what was wrong, and what is
true now>`. Deletion is the user's call: remove only the entry the user points
at from the findings, never one inferred from a scanner alone.

### What every session loads

`input-check.js` lists every file loaded into every session's input — the
global `CLAUDE.md` under the config directory, each `CLAUDE.md` above the root,
each project's `CLAUDE.md` and each project's `MEMORY.md` — largest first, with
bytes and an estimated token count, then per file the trim candidates: an entry
said twice, a link to a file that is gone, a section over 4,000 bytes. It never
fails the run and never edits: offer the trim at the gate, and change a file in
another repository only in a task on that repository.

### The rules nobody in this session wrote

Every session here is already running under rules it did not write:
`lib/stages.js`'s `ALWAYS`, each stage's own `rules`, and, on a controlled
stage, `controlRules` — plus whatever a `SKILL.md` or an `agents/*.md` states
as a standing directive in its own prose, the way `## Not a defect`'s tables
and lines like *Never move a document unasked* do. Read all four kinds. Each
one earns its place with a reason, and this repository keeps that reason
wherever the rule itself lives: a comment on the line above it in the code,
an incident or a decision the surrounding sentence names, a dated citation in
the same paragraph. A candidate is a rule whose stated reason points at
something gone — a test that no longer exists, a file the citation names that
has moved or been deleted, an incident whose fix has since been reverted.
Name each one `path:line — <the rule, quoted> — <what its reason cites, and
why that no longer holds>`.

A candidate, and only a candidate, gets the deletion test of
[improvement-brief.md:417-425](../../docs/90-agent/reference/improvement-brief.md),
run on a rule instead of a sentence: remove that one line from
its source, run whatever test pins it — `tests/agents.test.js` where the rule
lives in an `agents/*.md` file, `tests/stages.test.js` or `tests/render.test.js`
where it lives in `lib/stages.js`, `tests/skills.test.js` where it lives in a
`SKILL.md` — and restore the file whatever the test says.
A run that reddens means something still depends on the exact wording:
drop the candidate.
One that stays green, with no other reason found for it, is listed at the
gate as **移出注入** — never deleted here,
because the rule may still be right and only under-cited,
and that is the user's call.

A run that finds no candidate is not evidence the rules are all still cited —
it may be evidence nobody actually re-read them. Plant one control before
trusting a `none`: a rule whose reason cites a path that resolves to nothing,
added for this check alone, and confirm it is the one thing this reading
lists. A `none` that misses its own control is not a clean pass; it is the
reading having skipped the file.

## What the sweep reports

Five sections are defects and the run fails on them. The rest are places a
contradiction could live, which is not evidence that one does.

| Section | Defect | What it means |
|---|---|---|
| **fallen behind the code they describe** | yes | a reference page is older than a file it names. `verified` in the line means the page declared the date; `last touched` means it came from git, which is the weaker claim |
| **plans look landed** | yes | every file the plan named now exists or git has seen it deleted, and nobody has touched the plan for three days. A `design-intent` plan is never judged here. It is a record, not a plan — offer to archive it |
| **index** | yes | declared but not written, or entries pointing at nothing, or documents missing from it |
| **diagrams behind their directory** | yes | a mermaid graph naming most of a directory is claiming to list it, so the files it does not name read as files that do not exist |
| **stale flow regions** | yes | a generated flow region drifted from `lib/flows.js`. Fixed by `node scripts/flows.js gen <page>`, never by hand |
| **pairs describing the same code** | no | two reference pages both name the same file and neither defers. This is where single source of truth breaks |
| **linked from nowhere** | no | reported only when there is no index. Orphan, or the index is the real gap |
| **directories with no reference document** | no | code nobody wrote a page about — a gap, or deliberately internal. Say which |
| **unfiled** | no | markdown outside every bucket. Nothing above checked it; the fix is a bucket in `docs.json`, not an edit per file |
| **undeclared** | no | reference pages with no frontmatter contract, so their dates come from git rather than from anyone saying they read them |
| **unresolved source_of_truth** | no | a reference page names something in `source_of_truth` that resolves to no file, counted per entry of the comma list |
| **archived, no longer cited** | no | pages in the archive bucket whose references dropped to zero — the ones `node scripts/archive.js refs` prints as `delete`. Listed only, never deleted here |

## The part only reading finds

Three failures the scanners cannot see, and the reason this skill exists:

- **Two pages that agree in words and disagree in fact.** A pair sharing a file
  is the shortlist. Open both, find the claim each makes about that file, and say
  which one the code supports. Name the file and the line.
- **A page that describes a thing that no longer exists** under a name that still
  does. Every reference resolves and the page is still wrong.
- **Single source of truth.** When two pages both explain one mechanism, one of
  them is the source and the other links to it. Say which should be which and
  why — usually the one closest to the code wins.

**Drift's two readings.** A drift finding is a gap, not a verdict: the code
named changed after the page did, and either side can be the one that is
wrong. The row lists what actually happened to the code afterward — read the
commit subjects it carries. One that already says it means to change this
behaviour is the page's fix: bring the page in line with it. No commit says
so, and the code itself is the suspect: leave the page alone and open a
TODO entry (folder mode: `todo.js new --state decision --body <text>`, body: source, `## 要做的`, `## 驗收`, `## 不算完成`; title `對象｜狀態`, description `現在：… 缺什麼：… 不補會怎樣：…`, per [reference/todo.md](../../docs/90-agent/reference/todo.md); hand-written `TODO.md`: under `## Needs a decision`) naming what looks wrong, rather
than rewriting the page to match a change nobody meant to make.

So dispatch it: one reader per pair, **several in one response** so they run at
once, each told the file they share and asked which page the code supports. Eight
in one response is the default (`dispatch.inflight`); pairs past that are one
reader with a list. Pass `subagent_type: fankeel:fankeel-reader` and the model
explicitly — the profile's `dispatch.floor` — and compare what comes back
against itself before acting, because readers dispatched from one prompt make
correlated mistakes. Say how many are going and on which model as they go out.

**A large tree is read in batches, never truncated.**
`node <plugin>/scripts/docs-audit.js --batches` lists them — one per bucket,
at most 40 pages each, archive and fixture pages left out. Send one
`fankeel:fankeel-reader` per batch, `dispatch.inflight` in one response (eight by default), each told
its batch number and to run `node <plugin>/scripts/docs-audit.js --batch <n>`
for its pages, and asked which page describes something that no longer
exists.

What you do **not** dispatch is this stage. A subagent receives the brief and
nothing else, so an `audit` run inside one has no gate, no output shape and none
of these rules. The pairs are dispatched; the judgement, the findings and the
question at the end stay here.

The code half of the same fortnightly pass is three `fankeel-reviewer`
dispatches, each over the whole tree, each asked for cuts only in the format
of the `## Cuts` section of its agent file, one lens apiece: what nothing
needs (`delete:`, `yagni:`), what something else already does (`stdlib:`,
`native:`), and what fewer lines would do (`shrink:`). By lens, never by
directory ([subagents.md](../../docs/90-agent/reference/subagents.md) says why). Rank what comes back by its `net:` line and offer it at the
gate beside the documentation findings; never apply a cut unasked. `node <plugin>/scripts/css-dead.js <dir>` lists unused CSS classes as `delete:` cuts.
`node <plugin>/scripts/test-audit.js [--root <dir>]` lists stale and duplicate tests, deleting none.
Then sample mutation: three tests it did not list, one `fankeel:fankeel-mutator`
each (`isolation: "worktree"`) given a `path:line` the test guards, the change
and its `node --test` command; one still green goes to the gate for the user to
keep, fix or drop.

**Where the host opens it, the chain is one workflow.** The pairs come from
`docs-audit.js` first, run here — the Workflow tool pipelines over a list it
is handed. Run the pairs through a `pipeline`: the reader for a pair
returns, under a `schema`, which page the code supports and the `file:line` it
stands on; the adversary for that pair reads the same two pages and returns
what it defeats. Every `agent` call carries `model`, and the profile's
`dispatch.floor` is the floor there as it is here. What returns is the join, per pair. The ruling and the
`routed:` line stay here. The Agent form below is the fallback, for a session
where the user said not to dispatch, or declined the host's run dialog.

**Once that workflow returns, run `git status --porcelain` once** before
reading its findings: a read-only reader's tool list is no guarantee it
wrote nothing. `docs/90-agent/reference/collisions.md` has the incident.

**What the user already turned down is not offered again.** Before the three
reviewers go out, read `rejected` in `.fankeel/audit.json` and put every
`cut` and `rule` entry in each reviewer's brief as a list, one
`target — why` per line, with the instruction: a cut whose target is on that
list — the same path, or the same `path:line` — is not returned.
`docs-audit.js` leaves out the merge, move and cut candidates it finds there
itself and prints `rejected earlier: <n>` at the foot of its report; quote
that line with the rest of its output.

**What the last run found is checked, not forgotten.** Before the readers
and the three reviewers go out, run
`node <plugin>/scripts/docs-audit.js --findings` and put its lines in each
brief, one `<id> <target> — <what>` per line, with the instruction: for
every id on the list, return `seen <id> fixed` or `seen <id> still`.
An id no reply names is `doubt`, never `fixed`
(claude-cookbook-borrow.md:110). At the end of the run, write this run's
findings to a file in the task's build directory, one `<target> — <what>`
per line, then the `seen` lines that came back, and run
`node <plugin>/scripts/docs-audit.js --found <file>`. It writes `findings`
into `.fankeel/audit.json` and prints the known, resolved and new lists;
they open the report.

## Rule text said twice

`node <plugin>/scripts/memory-check.js --rules` compares paragraphs of
`skills/*/SKILL.md`, `agents/*.md` and the string literals in `hooks/*`
across files, and lists at most 12 pairs, highest first, as
`<key> <ratio> <a>:<line> × <b>:<line>`. It lists and never fails. A pair
already judged is left out and counted in `<n> judged earlier`.

Send one `fankeel:fankeel-reader` per pair, several in one response
(`dispatch.inflight`), on the profile's `dispatch.floor`. Each reader opens
both lines and the code or setting each one describes, never the two
paragraphs alone: `eight by default` in fankeel-build against an unlimited
inflight is a project setting over the `lib/profile.js` default, not a
contradiction. It returns one label and the `path:line` it stands on:

| label | what follows |
|---|---|
| `duplicate` | the side closest to the code stays; the other becomes a pointer to it, offered at the gate |
| `contradiction` | the user settles which side holds, at the gate; nothing is edited before |
| `deliberate` | `node <plugin>/scripts/memory-check.js --judged <key> --why "<reason>"`, so it is not listed again |
| `related` | the same `--judged`, with `--why related` |

## The adversary

The adversary runs whether
`audit` is a stage on a route or `/fankeel-audit` standing alone; standing alone
it matters more rather than less, because there is no next stage and the findings
drive a cleanup that moves, merges and deletes files.

## Unused packages are somebody else's answer

```
knip --dependencies
PYTHONUTF8=1 deptry . --ignore DEP001,DEP003,DEP004 --no-ansi
```

## Never move a document unasked

Not archiving a landed plan, not deleting an orphan, not merging a pair. Every
one of those is a link somebody else may be holding. Report, then ask, then act
on what was picked.

TODO entries point at plans — an entry's `link`, or a `TODO.md` line's. Moving a plan changes an address, so run
`node <plugin>/scripts/todo-check.js` after anything moves.

## Moving one bucket

The sweep never changes a bucket's path; a misplaced bucket is reported, then
asked. Once the user picks it:
`node <plugin>/scripts/docs-move.js --bucket <from>=<to> --root <project>`
`git mv`s that bucket, re-points the links and code spans that named it, and
rewrites its row in `.fankeel/docs.json`. The preset stays; a new shape is
`plan` and `apply` (fankeel-init). Then run `docs-check.js`.

## The survey's miss

Run `node <plugin>/scripts/survey.js --miss --session <id>` and quote its
`survey-miss:` line, and any `of which read at design:` or `not counted` line
under it, above the findings, as printed: `survey-miss: <n> — <path, …>`. The script can also
print `survey-miss: unknown — git could not read history` and a second line
`not counted, git could not read: <range>`. It counts
the files this task changed that existed when it started and that its survey
named nowhere, less `tests/`, `docs/90-agent/`, `docs/99-archive/`, `.fankeel/`
and every `added at gate:` path in design.md. A `read at design:` path stays in
the count; `of which read at design: <n> — <path, …>` names the ones design read
itself before build. It blocks nothing. It is the
measure of the survey's `modules:` check: if two or more of the next eight
audits print a number above 0, the check is not working and needs another
approach (docs/99-archive/2026-11-12-survey-module-miss-design.md).

## Output

```
node <plugin>/scripts/docs-check.js
<its output, quoted>

node <plugin>/scripts/residue.js
<its output, quoted>

knip --dependencies · PYTHONUTF8=1 deptry . --ignore DEP001,DEP003,DEP004 --no-ansi
<quoted, or which is not installed>

node <plugin>/scripts/docs-audit.js
<its output, quoted>

- path:line — what is no longer true
- path:line × path:line — what they disagree about, and which one the code supports

adversary: <what it defeated, or none>
pairs disagree: <where, or omit this line>
prompt lens: <n>, or none
routed: <heading — the entry, or omit this line>
clean: <what you read and found nothing wrong in>
then AskUserQuestion
```

Worst first. Nothing found is a finding — say so, say what you read, and stop.

## The question at the end

One call, and the first option is the approval. **`/fankeel-audit` standing
alone has no route, so there is no next stage to offer and the cleanup is what
option one approves:**

| | |
|---|---|
| option 1 | do the cleanup, listing exactly what moves, merges or is deleted |
| option 2 | fix only the defects — dead references and the index — and leave the reading to a person |
| option 3 | report only. Nothing changes. |

**Run as a stage on a route, option one is the next stage** — the injected rule
names it — and the cleanup moves into that option's description, where it is
what accepting the stage accepts.

A deep pass that rewrites documentation is a large change to something people
navigate by memory, so the description on option one has to name the files, not
the intent.

**Every proposal the user turns down is written down before the run ends.**
For each cut, merge, archive or rule change the user did not pick, run once:
`node <plugin>/scripts/docs-audit.js --reject <target> --kind <cut|merge|move|rule> --why "<the user's reason, or the option picked instead>"`.
`<target>` is the path or `path:line` the proposal pointed at, and for a
merge the two pages as `<a>,<b>`, in either order. A pair, a landed plan and
an orphan the sweep listed are `merge`, `move` and `cut`; a code cut from a
reviewer is `cut`; a rule the prompt lens proposed retiring is `rule`. The
same target and kind is recorded once, so running it twice is harmless.
Commit `.fankeel/audit.json` with the rest of the run.
