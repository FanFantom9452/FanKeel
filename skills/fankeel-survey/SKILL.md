---
name: fankeel-survey
description: The survey stage — read the project's own map before reading its code, classify the work, and report what is already here. Use for the survey stage of a fankeel task, "what is already here", starting work in an unfamiliar repository, or when a task needs classifying as spike, bounded or architectural.
version: 0.211.0
status: current
last_verified: 2026-11-09
source_of_truth: lib/stages.js, lib/map.js, lib/considerations.js, scripts/map.js, scripts/survey.js, scripts/layout.js
---

# fankeel-survey

Produces a statement of what already exists, a classification, and the map.

**Done when** the map has been read, the scanner has been run and quoted, its
`skipped:` line has been answered rather than left as a number, and the class is
said out loud. That list runs out. Reading wider once it has is unfinished work,
which is the one thing option two may never be — so the gate is asked once.

- `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。

## Not a defect

| Looks like a finding | Why it is not |
|---|---|
| Code that does not match a `status: design-intent` page | That page describes what the system is meant to become, not what it is — `lib/stages.js:227` lists such pages as `planned but not built`, and code catching up to them later is the page doing its job. |
| A nonzero `skipped:` count in the scan report | Files with no declaration pattern, over the size cap, or otherwise unreadable are named or counted, never silently dropped — `lib/stages.js:231` (`its counts only reported`). |
| A page dated by git rather than by anyone reading it | An `undeclared` page carries no frontmatter contract, so its date is whatever git last touched, not proof anyone verified it — a whitespace fix moves the date and confirms nothing. |

## The six steps

### 0. It already said it started

Nothing to run. `hooks/inject.js` raises `[FANKEEL:INIT]` the moment a `/fankeel`
prompt is submitted, before there is any registry entry to read, and `task.js
start` — run at `/fankeel`, before this stage — replaces it with `survey`. So the
minutes this stage spends mapping and scanning are not minutes of a statusline
saying nothing, and the entry this stage reports into already exists.

It is there before you are. What it costs you is that the badge is now a promise:
a session showing `survey` that never reaches step 6 is one that stopped without
saying so.

### 1. Locate

Repository root, git state, and what else is under it.

```
node <plugin>/scripts/orient.js [--root <dir>]
```

It answers all three, which matters in a directory holding five projects: that
list is where `Which project?` gets its options, and the project is what routes
the docs lookup. Whether this is a worktree is not among them — `scripts/residue.js`
is the one that asks git that.

### 2. Read the map

```
node <plugin>/scripts/map.js [--root <dir>]
node <plugin>/scripts/map.js --print          # read it without writing it
```

It writes `.fankeel/map.md` and prints a summary. `--print` puts the map itself
on stdout and writes nothing — which is the one a reviewer told to touch
nothing can run. **Read the file, not only the
summary.** What it holds that nothing else does: the signpost file's navigation
table, the filing declared in `docs.json`, what each directory is for, and every
page's declared status.

The directory tree is the one to read first. It is lifted from the project's own
README — the file among `CLAUDE.md`, `AGENTS.md` and `README.md` that draws one,
under the nearest heading above it — and it carries the thing nothing derives: a
person saying what `backend/` is. Where a project has none, the map says so and
names `scripts/layout.js`, which prints a skeleton for someone to fill in. Rows
with no responsibility yet are counted, so a half-finished tree says so.

If it says `filing: nothing declared`, the project has no `docs.json` and every
document is being read by guesswork. If it names a parse error, say so — a
broken `docs.json` looks exactly like an absent one everywhere else, so the
project reads as unfiled rather than as broken.

With no `docs.json`, ask once, here, whether to lay a tree down — one
`AskUserQuestion`, `audience` as option one (a person's folders numbered
first, an agent's under `90-agent/`), the shape `lib/docs.js`'s `detect()`
names as option two, and "leave it undeclared" last. An answer writes
`.fankeel/docs.json` with `lib/docs.js`'s `write(root, PRESETS[<shape>])`. A
project that already has a `docs.json` is not asked: moving an existing tree
is the `/fankeel-audit` follow-up's work, not survey's.

### 3. Take stock of the contracts

The section headed **planned, not built** is the one to read first. Those pages
are `status: design-intent`: they describe what the system is *meant* to become.
They are not drifting when the code does not match them — they are doing their
job, and designing against them as if they described the code is the failure
this stage exists to prevent.

**retired, do not follow** is the opposite error: a page that was true once and
is being read as though it still were. Every page in an `archive` bucket is
filed there whatever its frontmatter says, one line per bucket; a retired page
outside one is named. `documents:` counts every status, and when no list is cut
it says so: a page named nowhere below is current.

**undeclared** pages are dated by git rather than by anyone having read them. A
whitespace fix updates a git date and verifies nothing.

### 4. Targeted scan

**Before you type the terms, look at the tree.** Step 1 already listed the
directories; `--tree` gives every one of them with its size:

```
node <plugin>/scripts/survey.js --tree
```

Sizes, not purposes — step 2's tree already said what the directories are for,
where the project has written one. Together they decide the scope: which
directories hold the answer, and therefore whether this is one scan here or
three `fankeel-reader` dispatches with a lens each. Where step 2 found no
tree, this is all there is.

**Scope and dispatch belong in the same response.** A scope announced in one
round and acted on in the next has spent a round on nothing, which is the waste
§4b was rewritten to remove. Say how many readers, and on which model — each
one `fankeel-reader`, the model the profile's `dispatch.floor` — as they go
out: that is a report, not a request, and nothing waits on it.

A question only the web answers — an upstream's documentation, prior art
outside this repository — goes to one `fankeel:fankeel-researcher` instead of
a reader; quote the conclusion it returns and its file's path.

**A reader greps before it reads.** Each `fankeel-reader` brief says so: grep
the term first, read only the matched range — `Read` with an `offset` and a
`limit` — and open a whole file only when grep cannot place the answer in it.

```
node <plugin>/scripts/survey.js [--root <dir>] <term>...
```

Quote what came back. It reports declarations rather than filename matches for
the languages it knows; anything else falls back to filename alone, so say so
rather than reporting a clean sweep.

**Repeat the `source:` line.** It says whether the scan read `git ls-files`
or walked the directory, per subtree in a workspace — a walk knows a fixed skip
list where git knows the project's own ignore rules, so the two do not cover
the same ground (`scripts/survey.js:403-413`).

**"Nothing matched" is a finding.** Say which terms were tried — the next person
needs to know a synonym was already ruled out.

### 4b. When one pass did not cover it

The report is capped at 25 rows a section. When a section is cut, it says so in
its own output:

```
  ... and 34 more, not listed
```

and a walk that hit its ceiling prints `the walk stopped at its N ceiling`. A third
line, `skipped:`, counts what was in the tree and never opened at all.

**Three lines, three different fixes — and only the last one fans out, over half
of itself.**

**A capped section is a re-run.** `--all` lifts the per-section cap and returns
the rows it cut, for the cost of one command:

```
node <plugin>/scripts/survey.js --all <term>...      # every match, no cap
node <plugin>/scripts/survey.js --tree               # every directory, with sizes
node <plugin>/scripts/survey.js --include-role archive,plan <term>...  # those roles too
node <plugin>/scripts/survey.js --affected <file>     # who requires it: files and tests, with lines
```

The default scan leaves out every file whose role is `archive`, `plan`, `decision` or `report` and says how many of each on its `excluded:` line — pages that record a moment rather than the present. `--include-role <role,...>` puts back the ones it names; `--archive` is the older spelling of `--include-role archive`.

The whole report stops at 8,000 characters, cut at a line, and says how to narrow it; `--all` lifts that too.

A section overflowing by five filenames is not wide reading; dispatching there
delegates what a flag already removes.

**A truncated walk is narrowed with `--root`.** No flag lifts it. The ceiling is
a constant in the walker — a backstop against somebody's home directory, not a
cap anyone tunes — so `--all` does nothing for it, and the scanner's own message
says the same: *narrow it with `--root` before trusting this*. Re-running without
narrowing returns the same truncated tree; dispatching readers over it hands them
the same blind spot, four times over.

**A `skipped:` line is answered by reading what can be read.** Files with no
declaration pattern for their extension, files over the size cap, files that
could not be read, documents and binaries a walk drops by extension, nested
repositories git never descended into and directories that could not be listed
are counted there and never opened. **No flag reaches any of them**: `--all`
lifts a per-section cap and `--root` narrows a walk, and neither one opens a file
the scanner had no way to parse. The header counts the files that reached the
scan, which is neither the tree nor the coverage: three of those kinds sit inside
that number and three never entered it, so subtracting the skips from it is wrong
in both directions. The two subtree counts are the ones to distrust most — a `1`
there can hide any amount.

The report splits the line for you, and the half a reader can act on is **named,
not counted**, under `skipped, and openable by hand:` — the files with no pattern
and the nested repositories, capped like every other section and saying `... and
N more, not listed` when the cap bites. That list is the fan-out: **one
`fankeel-reader`, given the terms and the paths.** The fankeel skill's test settles the shape: *if
two readers would return the same shape of answer about different files, they are
one reader with a list* — not one reader per file. A nested repository is the one
entry that is a root of its own: `--root` at it rather than a lens over it.

**The rest stays a count, and is reported rather than dispatched.** Nothing opens
an unreadable file — the shipped test's case is a file no longer on disk — and a
subagent sent at an unlistable directory hits the same `EACCES`. Over the size
cap and dropped by extension are the same call made cheaply: a path there tells a
reader nothing the count did not. Say what the survey could not cover and why,
next to the number, and move on. That is what keeps the coverage claim honest;
leaving the line unanswered is the confident wrong answer, said with a number
next to it.

**Dispatch when the reading is wide, or when nothing matched at all.** Wide means
the answer is a judgement over several subsystems rather than a longer list — the
one case a subagent buys anything, and what it buys is a smaller context rather
than a cheaper or a quicker one. A **zero-match scan** is the other: there is no list
to widen, the terms were wrong or the thing is named something else, and reading
wider is the only move left. Never ask permission for either. The user's answer to
"shall I read further?" is foreordained — they asked the question the reading
answers — so the round buys nothing and costs a turn of their attention.

- **One workflow, not several dispatches.** `fankeel-reader` readers are its
  first stage and the `path:line` check is its second, so what returns is the
  join rather than every reader's whole reading. **`dispatch.inflight`, eight by default, sets
  the dispatches** — the fankeel skill's *Dispatch by default, never the
  filtering* says why — and a script is the exception the default names,
  because it holds the list rather than guessing at the split.
- **One lens each**, taken from what the scan named — a subsystem apiece, or a
  term-cluster apiece. Not a fixed list.
- **Tell each one what is already known**, so it returns only what is new.
- **`subagent_type: fankeel:fankeel-reader`, model the profile's `dispatch.floor`.**
  Pass it explicitly; an omitted one inherits this session's.
- **Compare the returns against each other**, not just one by one. Agents
  dispatched from one prompt style make correlated mistakes.
- **Once that workflow returns, run `git status --porcelain` once** before
  trusting what it found. A `fankeel-reader` briefed to write nothing can
  still write through a shell redirect no hook watches for every case —
  `docs/90-agent/reference/collisions.md` names the incident and the narrower guard this stage
  cannot rely on alone.

Reading wide for a narrow answer is what a subagent is for. This stage used to
say that and then offer a manual re-run at the gate; the gate below is now the
ordinary three options, and the survey in front of it is complete.

The fan-out is two stages in one run, not four returns into this session:

    read    one `fankeel-reader` per lens, each returning findings as path:line pairs
    check   every path:line opened and confirmed to say what the finding
            claims, and anything not bearing on the task dropped

Only what survives reaches the session. The check is not optional politeness:
a reader that cites a `path:line` has not necessarily opened it, and a finding
nobody opened is a confident wrong answer with a line number next to it.

### 4c. The user map — a project with a front end

Only where the project has a front end: `design.mockup` is not `false`
(`task.js profile show`), or `.fankeel/render.json` exists. Anywhere else
the report says `users: none — no front end` and this step is done.

The map is one page, `users.md`, in the project's own docs tree: the
bucket `.fankeel/docs.json` gives `role: reference` with
`audience: human`, else `docs/`. It outlives the task, so it is never under
`.fankeel/build/`, and it is never in `render.json`, whose reader keeps only
`name` and `pages` (`lib/shots.js`). The first survey writes it; every
later survey checks it against the code and updates it.

Read the README, `package.json`, the route files, the login and permission
checks, `render.json`'s pages and the navigation as it renders. Then write:

- one line: what the project does;
- `## Frame`: the front-end framework and component library, from
  `package.json`'s dependencies, and the app shell and main navigation as
  they render;
- `## Roles`: one row per role —

  | role | the problem it comes to solve | the three things it sees first | most frequent task: entry → steps → done (steps) | cannot see or do |
  |---|---|---|---|---|

- under the table, one line: `roles ↔ render.json: match`, or
  `roles ↔ render.json: missing <names>`.
- `## Screens`: one line per screen, `- <screen> — kind: <kind>`, the kinds as `skills/fankeel-design/rules/screen-jobs.md` lists them; a screen of no listed kind has no `kind:`.
- `nature:` bare line, not a list item, any of `tool`, `saas`, `app`, `landing`, comma-separated, proposed from the repository and confirmed by the user.

A role is spelled as `render.json`'s `roles[].name`. A cell the code cannot
answer says `unknown`: the problem a role comes to solve and the three
things it looks at first are usually only in the user's head, and a guessed
map is worse than none. A cell under
"cannot see or do" says `disabled — <why>` or `hidden`.

**The user confirms the map at this stage's gate.** Option one's
description lists every row as `role: problem / three things / most
frequent task`, so choosing it is the confirmation; a change is
Stay in Survey. Where any role's problem is `unknown`, the gate call carries
one more question asking it. A `context.js add` per role is optional.

### 5. Classify, out loud

If the ask is step-shaped (a verb plus a file, a bug or a field), first ask
one layer, "and then what?", and rewrite it as a result: "fix this crash"
becomes "this kind of crash no longer appears". `class:` is judged against the
result, not the step. Put the rewritten line in the reason after `class:` and
carry it to design with `context.js add`. If the ask is already a result, copy
it unchanged and add no words.

| Class | Route | What it means |
|---|---|---|
| `spike` | `survey,build` | a feasibility question whose output is an answer. Anything built is labelled throwaway |
| `bounded` | `survey,design,build,verify,land` | a scoped change to a flow already in this repository. Design happens in chat: no spec or plan file — only a handoff |
| `architectural` | all seven | a new subsystem, or a change to an interface something else depends on |

**Bounded measures the repository, not your familiarity.** Understanding the kind
of application is not enough — bounded means the flow being changed is already
here to read. A new project has no existing flow, so it is architectural.

**When in doubt take the heavier one.** Reaching for a lighter label in order to
skip work is itself the doubt.

Say the classification before acting on it, so it can be overridden. A
classification made silently is one nobody can disagree with.

**An `architectural` class adds a history lens** — one more
`fankeel:fankeel-reader`, sent once the class is said, over the files the scan
named. Its brief: run `git log -S<term>` and `git blame -L` over them and read
the commit text; it also runs `node <plugin>/scripts/why.js <term>` per term,
which lists the decisions, archived designs, judgements and TODO behind it,
then return per finding the commit, the `path:line`, and one
tier — Direct (a commit message says it), Supported (code and commit agree),
Inferred (reasoned from both), Speculative (a guess worth checking), Unknown
(git does not say). It closes with a list headed `git cannot show:` — choices
made in chat, work squashed away, anything older than the clone. The tiers
belong to this brief only; `agents/fankeel-reader.md` keeps `EXTRACTED` /
`INFERRED` for every other dispatch.

### 6. Write it down

The entry already exists: `task.js start` ran at `/fankeel`, with the class said
there — or, when none was said, the profile's `class.default`, or all seven
stages when there is none — and `start` refuses an active entry
(`scripts/task.js:587`, `already owns an active task`). What this step writes is
the class step 5 arrived at, when it differs:

```
node <plugin>/scripts/task.js route "survey,design,build,verify,land" --session <id>
```

`route` takes the stages and derives the class from them (`scripts/task.js:1709`, `classForRoute(given)`);
the stage the task is in has to be on the new route. Quote its output on the
`route:` line of the report, or write `unchanged`. Up is always allowed. Down is
allowed only from the seven-stage default nobody said — a class someone said at
`start` is the ratchet's floor.

Nothing declares a file list: the files this task touches are recorded as the
edits land.

### 6b. Who else reads what you found — `modules:`

The findings name the files the task will change. Their neighbours are the
files that change with them and that nobody has opened yet: on 2026-11-12,
judgement 84 found the survey had missed one in most of the tasks it read. List
them in one call, every finding's path at once:

```
node <plugin>/scripts/survey.js --neighbours lib/render.js scripts/ledger.js
```

It prints one `- modules: <path> — not checked` line per direct requirer (tests
left out) and per `.md` under `skills/`, `agents/` or `docs/01-guide/` that
names the file, twenty at most and `- modules: +<n> more — not checked` past
that. Paste them under the findings and give each a verdict: `touched`,
`not touched — <one reason>`, or leave it `not checked`. These lines do not count toward the 120 words.

```
- modules: scripts/ledger.js — touched
- modules: skills/fankeel-build/SKILL.md — not touched — names prefix() only as a command
- modules: hooks/brief.js — not checked
```

Before writing the gate, run
`node <plugin>/scripts/survey.js --check-report .fankeel/build/task-<started>/survey.md`.
It exits 1 naming every neighbour with no `modules:` line; add those lines and
run it again. Audit counts what the survey still missed (`survey.js --miss`).

## The ratchet

One-way. Hidden complexity found mid-task upgrades the route — stop, say so, and
re-route with `task.js route`. Nothing downgrades mid-task.

## The patrol

A task started by picking the patrol at `/fankeel` — the last option,
labelled `TODO 全表盤點`, offered whenever the TODO has an entry — arrives on
`--route "survey,plan,build,verify,land"`, and this stage walks every entry —
each open entry file in the todo bucket, or each bullet of a hand-written `TODO.md` —
not only the timings.

**Every entry, one line each.** The report lists every entry —
`## Ready`, `## Needs a decision`, `## Blocked` and `## Watch`, none skipped —
one line per entry under its heading: its label, what was checked (the
`path:line` opened, the registry or `git log` read, the upstream looked at),
and its disposition — `do now`, `needs the user`, `waiting on <what>`, or
`keep` for a Watch entry whose event has not come. Above the list goes a count
line, `entries: <n> listed, <m> in TODO`, where `<m>` is the total on the
last line of `node <plugin>/scripts/todo.js list` in folder mode, and what
`grep -c '^- ' TODO.md` prints in a hand-written one; the two are equal, or the missing entries are
named under it. A controlled survey's controller prints the report above its
gate block as written (`controlRules` in `lib/stages.js`), so this list is
what the user reads before the gate.

A script holds this now. `readGate` (`lib/handoff.js`) refuses a patrol's
survey gate while any open entry has no line, above the gate block, naming it
by id or title beside `do now`, `needs the user`, `waiting on` or `keep`, and
the refusal lists the ids still missing. A line counts for one entry, so two
entries on one line leave one of them missing. A hand-written `TODO.md` has no ids,
so there each bullet is named by its title — its first clause, as `migrate`
would cut it. A patrol survey run in this session writes its report to the
same handoff path (`.fankeel/build/task-<started>/survey.md`) before its
gate: `hooks/gate.js` reads it when the question's option one names `plan`,
and refuses the gate while the file is missing or skips an entry.

The same refusal reads one thing more. When any entry's line ends in `do now`,
the report carries a `- do now：<title>；<title>` line above its first `## `
heading and its first entry line, naming every such entry by title
(`doNowProblem`, `lib/handoff.js`). The controller prints the report in chat
as written, and the station's gate page draws that line open above the
TODO-patrol fold, so the user sees which entries were caught without opening
anything.

**Ready and Needs a decision.** Each entry is re-checked in the code it links
to: still true, already done, a bug rather than a decision, or a duplicate of
another entry. The report ends with one line per entry in three groups —
`do now`, `needs the user`, `waiting on <what>` — so the gate can offer the
do-now ones as the next stage. Every Ready entry still true and buildable in this session is `do now`. Read an entry's body to its last dated record: one that says its work landed and only a later re-measure or event is left is `waiting on` that date or event, and moves to Blocked under `on:` or `after:` — never `do now`. The
route already carries `plan` and `verify`, so it is not widened for them;
adding `design` is free where an entry needs one.

By default every `needs the user` entry is decided at the gate, not only
listed. Each rides the gate call as its own question after `questions[0]`,
which stays the gate, the only question whose option one names the next stage.
The question names the entry; its 2 to 4 options are the entry's real
alternatives, the recommended one first and marked `(Recommended)`, under a
header of at most 12 columns, a CJK character counting two. The whole call
holds at most four questions, so the needs-the-user questions come before the
stale Watch ones below and the Watch ones take whatever slots remain. Entries
beyond the room wait for the next patrol and stay listed in the report.

**Blocked, every timing.** Every Blocked timing, due or not, is checked here directly,
never put to the user as "has it happened": each is under Blocked because a
session can check it. An `on:` is due because its day came — check that what it
was waiting for is now possible. An `after:` names another piece of work — check
the repository, its registry (`.fankeel/sessions/*.json` and the like) and
`git log`. An `upstream:` names a release or a project outside this one — check
it there. One whose condition checked out is lifted, folded into `## Ready` or
`## Needs a decision` per this stage's ordinary judgement; one that did not is
restamped with today's date.

**Watch, the stale ones.** A stale Watch timing — its stamp sixty days old or
more — is never asked whether its event happened: only whoever meets that event
knows, and they move the entry themselves when they do. What it is asked is
whether to keep it. The stale ones ride this stage's own gate call in
the slots the needs-the-user questions left — `questions[0]` stays the gate,
the only question whose option one must name the next stage — each holding at most four timings in
the order `orient` lists them in, `multiSelect: true`, each option's `label` the timing's
title and its `description` the `if:` event, the question asking which to
keep. That is at most twelve per patrol, fewer when the slots ran out; the rest wait for the next one. Every
question in the call is validated, not only the first: a header at most 12 columns, a CJK character
counting two, and 2 to 4 options — so a question left holding a single timing
asks it as two options, keep and drop, with `multiSelect: false`. A timing kept
is restamped with today's date; one not kept is dropped, heading, `if:` line and
entries.

## Output

```
<map summary, quoted>
<scanner block, quoted>

- path:line — what is there
- path:line — what is there

planned, not built: <pages or "none">
not found: <unmatched terms>
unknown: <needs confirming, or "none">
skipped: <what, why — not N>
users: <path, or "none — <why>">
considerations: stops=<class|none>; away=<y|n>; neighbours=<path|none>
class: <class> — <why>
route: <unchanged, or the task.js route line>
then AskUserQuestion
```

Under 120 words of your own; a patrol's entry list is findings and does not count toward them. Option one on the question is the approval: say what
accepting the classification accepts, not just which stage comes next. Before asking, write this report to
`.fankeel/build/task-<started>/survey.md` ending in a ```` ```json gate ```` block
holding the exact questions; `hooks/gate.js` refuses the gate otherwise.