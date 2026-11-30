---
name: fankeel-land
description: The land stage — a green suite, the documents closed, the map rewritten, and the integration decision left to the user. Use for the land stage of a fankeel task, finishing a development branch, deciding between merge and PR, or cleaning up a worktree when work is complete.
version: 0.272.3
status: current
last_verified: 2026-11-16
source_of_truth: lib/stages.js, scripts/todo-check.js, scripts/map.js, hooks/carry.js, scripts/land.js, lib/suite.js
---

# fankeel-land

Produces a repository no dirtier than you found it.

**Done when** the suite is green, the documents are closed, the map is rewritten
and `todo-check` passes. The integration decision itself is the user's, so it is
what the gate asks — never something to settle first and report afterwards.

- `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。

## Not a defect

| Looks like a finding | Why it is not |
|---|---|
| A commit with only one short paragraph of prose | `lib/stages.js:218` caps it there (`one paragraph.`) — the bullets are the record; more prose is not owed. |
| A `做了什麼:` list that skips files the diff touched | It is one line per new capability, not one per file — `做了什麼:` in the land template and this skill's report text below; a file with no capability of its own has nothing to add there. |
| A landed plan still sitting on disk, not yet archived | `lib/stages.js:413` archives it only `then is archived, after asking` — a plan waiting on that answer is not forgotten, it is mid-step. |

## 1. The full suite, on the tree you are about to integrate

**Write the report first.** When this land leaves a report in the `report`
bucket, write it now, with its row in
`docs/90-agent/reference/sources.md` and its index row in `docs/README.md`,
and commit them before any suite command below: `tests/sources-doc.test.js`
goes red on a report with no `sources.md` row, and `lib/suite.js` (`blocker`)
lets every `.md` change through, so a record made before the report stands
for a tree that test would fail. Run `node --test tests/sources-doc.test.js`
first (seconds), then the suite. A land with no report skips this paragraph.

When this land is a release, do step 2a first — set the number and commit
it — and only then run this step: `package.json` is code to the record, so a
suite run before the bump is stale after it, and `--check` below (and the
suite's own preflight) refuses on it. A standing rule that every land
releases counts as the user saying so.

Verify ran the fast suite, so this check usually refuses; ask anyway, because
a whole run recorded earlier — an earlier land attempt, or verify's in a
project with no `test:fast` — still stands:

```
node <plugin>/scripts/suite.js --session <id> --check
```

Run it bare: a `| tail` or `| head` after it returns the pipe's exit, not the suite's.

It runs no test and writes nothing. `suite: record stands @ <sha>` with exit
0 means a whole-suite record is green and no code changed since, and that line is
this step's `suite:` line. `suite: no suite to run` also exits 0 and means
the project has no test command, so there is no record to stand and nothing
to run; copy that line to the report's `suite:` line as it is. Exit 1 prints
why, and the full run is what answers it, with `run_in_background`, because
behind another session's suite the queue outlasts a foreground call:

```
node <plugin>/scripts/suite.js --session <id>
```

Then block in the foreground on
`node <plugin>/scripts/suite.js --session <id> --wait HEAD`, as build's close
does; on `still running` run it again.

A record verify made with `--fast` is refused here by name — `suite ran the
fast set at <sha> — land runs everything` — because the tests named `@slow`
did not run. The full run waits while another `suite.js` on this machine
holds the lock, printing `suite: waiting — pid <pid> (session <id>) has run
the suite in <tree> since <HH:MM>; lock <file>`; that is a queue, not a hang,
and a lock whose pid has died, is over an hour old, or has not parsed for 5 s
is cleared on its own. One line is not a queue:
`suite: waiting — lock <file> is stale and could not be removed; delete it by
hand` — the lock is dead but Windows refused to move it; delete the file named
and the run goes on.

Where build ran in a git worktree opened by hand — one the entry does not
record — add `--tree <that worktree>`: the suite runs there, `suite.json`
keeps the path, and `task.js land` checks the record against that tree's HEAD
for as long as the directory exists.

The full run executes `--command "<cmd>"`, else `.fankeel/suite.json`'s `daily` tier (each entry in order, its dir as cwd, stopping at the first red), else `package.json`'s `test` —
prints `suite: <pass> pass, <fail> fail @ <sha>` (or `suite: ok|red @ <sha>`, plus ` — red at <dir>: <run>`), and
records that beside the task's handoffs. **Red stops everything**, and that is a
refusal rather than a sentence: `task.js land` in step
6 will not record an integration without a green record at a sha no code
has changed since (`lib/suite.js`, `blocker`). Report the failures and
stop; the menu comes after a green run. A green run earlier in the session
only proves the tree it ran on, and the record says which.
A red only in untouched files that pass alone is load: rerun once with `--concurrency 8`, never the same command.

The full run is in a clean temp checkout of HEAD, so a neighbour's uncommitted file cannot redden it; it refuses,
naming them, while a file you claimed is uncommitted. `"clean": false` in `.fankeel/suite.json` runs in the shared folder.

**Red that was red before this task** is not this task's to fix. Run `suite.js --session <id> --baseline mine`
(reverts this session's `Fankeel-Session` commits there; a conflict exits 1 with `baseline mine: revert conflict — <path>`),
then `--check`; failing that, `--baseline <sha>` (`git merge-base HEAD main`, else the commit before the entry started).
Where every red test was red there too, `--check` prints `suite: record stands @ <sha> — red as at base <base>: <names>`, `task.js land` records `suite: red at <sha> as at base <base> — <names>`,
and that goes on the report's `suite:` line. A test red here and not there is still refused, by name.

Per `owned by <id8> …` line before the last, red adds `通知鄰座`: SendMessage its host (or `mcp__ccd_session_mgmt__list_sessions`, else the user) with test, `path:line`, error; ask a reply. `next` `等 <id8>：<test>`; run its `wait:` line (`node <plugin>/scripts/wait.js --for <id8> …`) with `run_in_background`, end turn. Exit 0: rerun suite. 3: run again. 4: ask the user (printed clear cmd). Never edit its files (invariant 1).
`suite.json` keeps the failing tests' names, not why they failed: before
changing code for one, run the same command with `--test-reporter=tap` into a
file in the task's build directory and read that test's `not ok` block.

Where the suite was red on an earlier run of this task and is green now,
`task.js land` says so under its own line — `suite: green on run <N>; red on
run <n> — <the tests that failed>`, one line per red run. Copy those names
onto the report's `suite:` line: the green line alone hides that a test
failed on the way here.

## 1a. The skills gate

```
node <plugin>/scripts/skills-check.js [--root <dir>]
```

Fail-closed, same as the suite above: exit 1 on a script no skill can find, a
flag its script does not accept, a required-core script named by no skill, or
the scan itself finding no script reference anywhere — the last of those is
`classify()`'s own `empty-scan`, not judged a second time here.

## 2. Close the documents

```
node <plugin>/scripts/todo-check.js [--root <dir>]
```

### 2.0 File the record first

Run the suite with `--check` first; red stops the stage. Then write the five
typed fields in the user's language, to plain-language.md, and pipe them in:

```
node <plugin>/scripts/record.js write --session <id> <<'EOF'
要求: <the ask, one line>
做了什麼:
  - <what someone can now do that they could not>
為什麼這樣做: <the approach; what was given up>
驗過・沒驗過: <checked; not checked>
還剩什麼: <what is left>
EOF
```

It refuses a missing field, a sentence over 160 columns and a bare code, and
writes nothing; fix and pipe again. On success it adds 花費 from the session's
own transcript, files the record on the registry entry and in the month's file,
and prints `filed: <file>#<anchor>` and the six lines.

The task is still active at this point, which `write` requires, so it runs
before Execute stands the task down. The month file it writes is a changed file
that the step 4 notes commit (or this change's commit) must include, so it lands
with the work. `--root <dir>`, `--project <dir>` and `--config-dir <dir>` are
available when the session is registered under another root.

Close the TODO entries this work finished — whoever finishes the work closes
the entry in the same change (folder mode: `todo.js done <id> --sha <sha> --session <id> --record "<one or two sentences on this entry>. 詳見 <link to the record>" --commits <sha,sha>` — the link is `[任務紀錄](<the filed: path from record.js write, relative to the TODO file>#<anchor>)` and the record lives there, not here; the file stays and gains a `## 完成紀錄` section — written to [plain-language.md](../../docs/90-agent/reference/plain-language.md), no `path:line`, never edited after, `--commits` naming every commit of the work but not the one that writes the record; a refused `done` stops land: show the user its lines; close it no other way; hand-written `TODO.md`: remove the line). A plan that just moved is a link that just changed
address, so run this after anything moves.

Update `last_verified` on every page you re-read and found true. That date is the
difference between "somebody touched this file" and "somebody read it and it was
true"; a whitespace fix does the first and proves nothing.

A page under a bucket marked `audience: human` that this change touched is
named to the user at the gate: the person it is written for reads it, not a
reviewer.

When this session's diff added a TODO entry (folder mode: a new entry file from `todo.js new`; hand-written: a `TODO.md` bullet) that was not there in
`HEAD` before this task started, this stage's gate asks the user to confirm
which heading it belongs under — before the stage's own gate. Most entries are
filed correctly by whoever wrote them; this is the one check point that
catches a bullet parked under the wrong heading.

Mark the record `binding: true` in its frontmatter only when it changes how
code is written from here on — never for one that explains why something was
done. `docs-check` refuses an eighth; when a record replaces another, give the
old one `superseded_by: <path>` and it stops counting. The map lists every
binding record, and design reads them there at its step 5.

A landed plan whose design chose between approaches, or overturned an earlier
decision, leaves a decision record behind — what was decided and why. Any other
land — a TODO patrol, a batch of fixes — leaves a report in the `report` bucket
instead, because a decision bucket a person reads is for decisions. In a human
bucket the record opens with `一句話` (or `In one sentence`) and carries
`## 決定`, `## 為什麼` and `## 放棄了什麼` (or `## Decision`, `## Why`,
`## Given up`): docs-check's `decision-shape` refuses one dated from 2026-10-10
without them ([plain-language.md](../../docs/90-agent/reference/plain-language.md)).
Either way the plan is then archived: no question when `land.archivePlan` is
`true` or `cited`, **after asking** otherwise. A plan with a `later: Task`
step stays unarchived, and that step's TODO gains the `archive.js` line below
in its `## 要做的`. An unarchived plan gets read as current.
Archive with the script, the plan and its design together:

node <plugin>/scripts/archive.js <plan bucket>/<plan>.md <plan bucket>/<plan>-design.md

It moves each into the `archive` bucket and turns `status: design-intent` into
`status: current` in the same staged change (with `land.archivePlan` `cited`, run
`archive.js --cited` on the same pages instead: it removes a page nothing cites,
archives the rest, lists the pages code or a reference page cites as "should be
promoted to a proper page" for the gate, and prints every line still naming the
old path): the page now describes what
shipped, and `docs-audit` never reads an archived page again. Its row in the
docs index changes from *design-intent* to *built* by hand.

## 2a. The release number, when the work is one

```
node <plugin>/scripts/version.js              what every place it finds says
node <plugin>/scripts/version.js 0.35.0       set them
node <plugin>/scripts/version.js --changes    what has landed since the last one
```

Nineteen files carry it; `npm test` fails when they disagree; the release
steps are in [development.md](../../docs/01-guide/development.md).
`version.js` bumps the tree it lives in: in the plugin's own source, run that repo's copy.
The release commit's subject is `chore: <x.y.z>` — `chore: 0.256.0`, the
number right after the prefix, or `chore: release 0.256.0`, which reads the
same to `version.js --changes` and to the suite's release check
(`lib/release.js`). Any other title is not a release, and the next full run
refuses the land.

**Only when the user says this is a release.** The number is a claim about what
shipped, which is theirs to make; `--changes` is what to show them when asking.

## 3. Rewrite the map

```
node <plugin>/scripts/map.js [--root <dir>]
```

The project looks different now, and the next task starts from this file.

## 4. Land the notes

Task notes die with the task. If a note still matters after the work lands, it
was never a note:

| | |
|---|---|
| a project convention | `CLAUDE.md` |
| a durable fact about the user or repository | the memory directory |
| why a change was made | the commit message |
| work deliberately deferred | folder mode: a new entry via `todo.js new` (title ≤ 28 columns, CJK as two, written `對象｜狀態`; description one plain-language line `現在：… 缺什麼：… 不補會怎樣：…`, per [reference/todo.md](../../docs/90-agent/reference/todo.md); body: source, `## 要做的`, `## 驗收`, `## 不算完成`); hand-written `TODO.md`: one line, under the heading for what it is short of — under `## Blocked`, beneath a `### <timing>` whose next line is `on: MM-DD`, `after: <what>` or `upstream: <what>`; under `## Watch`, one whose next line is `if: <the event>`; either line ending in a `MM-DD` stamp; step 2's `todo-check` ran before this note existed, so run it again once the notes land |

**Before a durable fact goes to the memory directory, one of four decisions.**
Grep the directory for the fact's subject first, then:

- `store` — nothing there says it: a new file and one `MEMORY.md` line. When
  `input-check.js` already prints `entries: 20 of 20` or more, the store
  waits behind a `merge` the slimmer proposes.
- `update` — one file says it and is now wrong or short: edit that file, with
  a `**Corrected YYYY-MM-DD:**` line where it was wrong, and leave no second
  copy beside it.
- `merge` — two files already say it: listed for `fankeel-slimmer`'s
  `needs approval:`, never done here.
- `skip` — it is already said as well as this note would say it.

Four kinds are never stored: a secret — a key, token or password, or where one
is kept —, a raw log or command output, a transient state that clears itself
(a lock held, a server down, a branch mid-rebase), and a fact another memory
file already holds, which is an `update` rather than a second file.

If this task wrote to the memory directory, run
`node <plugin>/scripts/memory-check.js` once before standing down. A
wrong entry it finds is corrected in place with a `**Corrected
YYYY-MM-DD:**` line, never a silent rewrite; a stale citation is only
listed, a deletion only for the entry the user points at.

`notes` holds five (`lib/registry.js:41`, `MAX_NOTES = 5`); a sixth silently pushes
out the oldest. Read the notes before standing the task down and put anything
still needed into one of the four durable places above.

**The gate: four options, in this order; the review runs after every export.**
After `record.js write`, the gate carries exactly these (land-8):

1. `Wrap up — 收工 (Recommended)` — stands the task down; its description
   names the month file and anchor. Header `Land→收工`, question opens
   `Land -> 收工 | <project> : <task>` (`formatProblem`).
2. `Stay in Land` — option two as every gate has it.
3. `匯出並回顧` — its description says
   「匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准」, that the
   whole session passes through one opus context, tens of thousands of
   tokens on a long one, and that the bundle holds everything said here.
4. `暫停`.

The word `retro` is nowhere the user reads, and nothing runs until the user
picks `匯出並回顧`. Then use the bundle the automatic pack already wrote,
`.fankeel/bundles/<day>-<id8>.jsonl.gz`; only when it is missing or older
than this session's transcript, pack first with
`node <plugin>/scripts/record.js session --session <id> --auto`, which packs
this session's transcripts and those it was adopted from, masks
`.fankeel/sensitive.txt` and key shapes as `[REDACTED:<kind>]`, writes that
file and adds a `對話紀錄` line to the record; `--commit` files a bundle of
2 MB or less in the records bucket.
The review follows with no second question: say one
`subagent_type: fankeel:fankeel-retro`, opus, in the background, prompt
naming `session <id>`, `bundle <path>` and `<plugin>` and carrying what
`node <plugin>/scripts/rejected.js list --agent retro` prints, the
`rejected earlier — retro` block. It reads
`scripts/conversation.js --bundle <path> --tools --format jsonl`, returns a unified diff
for `skills/` or `CLAUDE.md`, one `evidence:` line per hunk, and writes
nothing. Pipe its return through
`node <plugin>/scripts/rejected.js filter --agent retro`, which drops every
hunk the user turned down before, and save what it prints as
`<scratch>/retro.md`. Then
`node <plugin>/scripts/cite-check.js --retro <scratch>/retro.md --bundle <path>`
checks every `evidence: turn <n> — "…"` against turn `<n>` of the same bundle
and prints `line <i> turn <n> — <why>: "<quote>"` for each quote not there.
Ask on `<scratch>/retro.md` as its own question headed `改進建議`, the
cite-check summary line above the diff, and each hunk below a named line
headed `引句不符：<why>`; an exit 2 is said in one line and the question still
goes. An approved hunk goes to one
`fankeel:fankeel-fixer` per file, and every hunk the user turns down, with
its `---`/`+++` lines, goes on stdin to
`node <plugin>/scripts/rejected.js add --agent retro`. Then
`node <plugin>/scripts/record.js retro --session <id> --transcript <session>/subagents/agent-<id>.jsonl`,
the disposition on stdin, and stand down. A land brain sends it only when
its brief says the user picked `匯出並回顧`. After `收工`,
`node <plugin>/scripts/record.js session --closed --session <id>` packs it later, masked alike.

The commit is the same three parts every time, and `build` commits one task at a
time with the same skeleton — injected here, and read from step 4 of its own
skill there, because its injection has no room for the rule:

```
type: what changed, under 60 characters with the type

- <what changed> — <module or path>
- <what changed> — <module or path>

<one paragraph, only for what a bullet cannot hold: a number, a control, a
decision that went the other way>
```

The bullets are the `做了什麼:` list rewritten for the next session's `init`,
which reads `git log` before it reads any code: a capability in the report, a
change and the module it landed in here. Asking for the reason instead came back
as five paragraphs of it under a 107-character subject, and the reader had to
reconstruct the list. The reason is the one paragraph, and only when a bullet
cannot hold it.

Standing the task down is the last thing, and `/clear` comes after it — never
before. A `/clear` keeps the process and takes a **new** session id, so a clear
first leaves the entry `active` with nothing reading it. `hooks/carry.js` offers
it back on the next session's first prompt, but the clean order costs nothing.

## 5. Detect the workspace, confirm the base

```bash
GIT_DIR=$(cd "$(git rev-parse --git-dir)" && pwd -P)
GIT_COMMON=$(cd "$(git rev-parse --git-common-dir)" && pwd -P)
WORKTREE_PATH=$(git rev-parse --show-toplevel)
```

`GIT_DIR == GIT_COMMON` is a normal repository with no worktree to clean up.
Otherwise it is a worktree; a detached HEAD is externally managed, so leave it
in place. The menu is then the PR, keep-as-is, and the pause every gate carries —
three, because `ALWAYS` never drops below three and a detached HEAD removes an
option rather than the floor.

The base branch is whatever this work forked from. If it is not already known,
ask — merging into the wrong base is expensive to undo.

## 6. The menu

**Before the menu, the profile.** `node <plugin>/scripts/task.js profile show`
prints the project's standing answer. Where `land.integration` and `land.push`
are set, do that — the injected rule already said which — and say so in one
line; the menu below is for a project that has not answered.

**Off the base with no worktree, the profile does not count.** Where step 5
found no worktree and `git branch --show-current` is not the base,
`land.integration` and `land.push` answer nothing: ask with AskUserQuestion —
`併回 <base>`, `留在 <branch>` and the pause. `task.js land merge` refuses here
anyway, `land: <branch> is not <base> — nothing was merged`. 併回 runs
`node <plugin>/scripts/land.js merge --branch <branch> --session <id>`
(`<old>..<new>`), the full suite on `<base>`, then
`node <plugin>/scripts/task.js land merge --from <branch> --session <id>`; a red
suite takes step 7's red steps. `land.js: uncommitted in <repo>: <n> files — nothing merged`,
or `conflict <paths>` and `land.js: merge aborted, back on <branch>`: nothing
was merged; say which, and ask again. 留在 runs
`node <plugin>/scripts/task.js land stay --session <id>` (`land: stay on <branch>`);
step 7 then has only the push.

**Under a stage agent, the stay is run, not asked.** Where `stage.agents`
names land, the agent holding this skill cannot ask. Off the base with no
worktree it runs `node <plugin>/scripts/task.js land stay --session <id>`
itself before it returns — 留在 is what a handover would take; 併回 is put
on the gate as an option, and after the handover it waits on the 收工清單
with every other merge — and copies the `branch:` and `push:` lines it
prints into the report above the gate block, word for word. Anywhere else
it runs the `task.js land` verb the profile or the menu settled, the same
way. `hooks/gate.js` refuses the land gate while the session has no land
record, or while the record has a distance and the report lacks either line.
A `push: ask` line goes into the gate too: copy it into the `json gate`
block's `plain.risk`, word for word and in backticks, so 「推所有遠端？」
is on the gate the user answers. `hooks/gate.js` refuses a gate whose
report or `plain.risk` lacks the line `task.js land` printed for that
distance.

**Push, by the distance.** `task.js land` prints its `branch:` line wherever there is a base branch.
A `push: ask — <reason>，沒推 <n>` line under it is one AskUserQuestion,
「推所有遠端？」, whatever `land.push` says; yes runs `git push <remote> HEAD`
for each name `git remote` prints. No `push: ask` line: say the `branch:` line,
and `land.push` decides as before.
That case prints `push: land.push — <true|false|unset>`, so a report always
has a `push:` line to copy.

**A snapshot tag, for a theme line.** When the branch `land.js merge --branch`
merged is one `branch.theme` declares (`task.js profile show`), ask once,
「打快照 tag？」, after the suite on `<base>` is green; yes runs
`node <plugin>/scripts/land.js tag --session <id>`
(`land.js: tagged <name> at <sha>`). Nothing else asks; a tag the user asks
for is the same command.

Present exactly these, and wait. Integration is the user's decision.

```
1. Merge back to <base> locally
2. Push and create a Pull Request
3. Keep the branch as-is
```

**Discarding is not on the menu.** It happens only when the user asks for it in
so many words, and then only against the typed word `discard`.

**Neither is uninstalling a plugin this session decoupled from.** Removing
one after its code has been unhooked is the user's own command, offered
here rather than run — say what was decoupled and that it can now be
removed, and stop there.

**Record the choice.** Once the integration is settled — by this menu, or by
the profile already answering it — run
`node <plugin>/scripts/task.js land merge|pr|keep [--push|--no-push]` (`stay` and `merge --from` are the off-base forms above) before
step 7 executes it: `merge` for option 1, `pr` for option 2 (which always
pushes), `keep` for option 3. `profile suggest` counts these across a
project's past sessions, which is the only way `keep` ever becomes a
suggested answer — git's merge history speaks to `merge`, and to `pr` where
subjects read `Merge pull request`. Send each `notify:` line `task.js land` prints before the gate: SendMessage, else `mcp__ccd_session_mgmt__send_message`, else the user.

**Already on base.** Where the task has no worktree and its commits went
straight onto the base branch, there is nothing to merge: `task.js land merge`
run on the base records `direct` and prints
`fankeel — land: direct (already on <branch>, nothing to merge)`. `direct` can
also be typed as the verb. `profile suggest` leaves those records out of
`land.integration`, which takes `merge`, `pr` or `keep`.

## 7. Execute

**Merge:** from the main repo root, checkout base, pull, merge, then **re-run the
suite on the merged result**. Green: clean the worktree, then `git branch -d`.
Red, or cut off part-way: nothing is pushed; keep branch and worktree, run
`node <plugin>/scripts/land.js resume --session <id>` (runs nothing; prints
`merge`, `version`, `record`, `card`, `test` as `done`/`begun`/`pending`) and run its
`next:` line; `next: none` is done, and `no land-log` means land as usual.

**Recorded as `direct`.** None of the above runs: there is no branch to merge
and no worktree to clean, and the suite record `task.js land` accepted was
taken on the base branch itself. What is left of this step is the push, or
not, as step 6 settled it.

**A task with its own worktree.** `node <plugin>/scripts/task.js show --session <id>`
prints a `worktree:` line when `task.js start` opened one under
`.fankeel/worktrees/<id8>/` on branch `fk/<id8>`. One order: the suite in the worktree (no bump on `fk/<id8>`), then
`node <plugin>/scripts/land.js merge --session <id>`, then step 2a on main if a release (`version.js`), then `task.js land`, then `node <plugin>/scripts/land.js release --session <id>` on main, then `land.js clean`. Where main has moved, merge it into the branch in the worktree first (`git merge main`, no `-m` when handed over), then run the suite; no script checks it. Run the whole order while the record is active: `task.js land` refuses otherwise (`No active entry for this session`). `land.js merge` merges `fk/<id8>`
into main (refused if the checkout is not on main) with `--no-ff`, the message
`merge: <task>`, trailers `Fankeel-Session`, `Fankeel-Task` and `Fankeel-Class`, no
tag, and prints `<base>..<sha>`. Uncommitted files in the worktree, a subject
`commit.format` refuses, or `conflict <paths>` stop it with nothing merged and
both left in place. `task.js land` reads the worktree's suite record, so it runs before `land.js clean`, and does not check the bump. Then run `node <plugin>/scripts/land.js release --session <id>` as the post-merge check (`--command "<cmd>"` names the suite): it runs the suite in the main checkout, writes a `test` line to the land-log, and green prints `land.js: released land.lock — suite green at <sha8> in <main>` and lets `.fankeel/land.lock` go; red prints `land.js: suite red at <sha8> in <main> — land.lock kept; fix it on main, or task.js stuck`. Only when it is
green run `node <plugin>/scripts/land.js clean --session <id>`: it closes this task's
processes (**Processes.** below), removes the worktree and runs `git branch -d fk/<id8>`, and a `-d` refusal is printed as
git said it — never retried with `-D`. `unregistered <path>` goes in the report, not
retried: `residue.js --sweep` deletes it.

**Handed over.** After the plan-gate handover or `task.js away`, land runs the
same order. Under `land.integration: merge` the guard lets
`land.js merge` and `git merge main` through at land; under any
other value, or none, the merge is queued for the 收工清單: run
`task.js stuck "<why>" --run "<the land.js merge line>"` and end the turn. A
neighbour holding the lock prints `land.js: <holder id8> (<task>, <stage>) holds .fankeel/land.lock — wait: node <plugin>/scripts/wait.js --for <holder id8> --session <id>, then run the same land.js merge again`;
do that, as often as it says. `land.js clean --session <id>` on this
task's own worktree runs once it proves the land, and prints
`proved: <branch> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`.
Short of that it prints `land.js: not cleaning while away — <item>` —
`merge not done`, `<branch> is not in <base>`,
`no green test line on <main> after the merge` or
`<worktree> has uncommitted files` — and is queued: the worktree and branch
stay, and it is not retried. Other deletes stay queued; do not push. Never tell
the user that a word from them lets the land go on: speaking does not lift the
handover, only a new task or `task.js down` does.

**Agent branches.** `land.js clean` runs `residue.js --sweep`
([scanners.md](../../docs/01-guide/scanners.md)); only spent agent branches it kept, with why,
gets `git branch -D <name>` by hand. Then
`node <plugin>/scripts/residue.js --dry-run`: each `confirm <branch> <path>`
is a landed `claude/*` idle 24 h. Ask once, 「刪掉 <n> 條 claude/*？」, `全部刪`
or `留著`; 全部刪: `residue.js --remove <path>` per path not `-`
(`removed`, `left` or `refused` each), then `git branch -D <branch>`. Handed over:
`task.js stuck "<why>" --run "<those lines>"`.

**Processes.** After `task.js land`, `land.js clean` first refiles changed closing records, then closes
every process under this session's claude process — a `node --test` in the
main checkout, the headless browser under it, a background shell or await
loop — with its tree (`taskkill /T /F` on Windows), once that pid is alive and
is the session's own process (Claude Code's `sessions/` row, else the
registry's `pid` and `key`). It also closes every node process whose command
line names this task's worktree or scratch directory, and every `tune.js serve`
naming its build directory, `closed <pid> <command>` each. Left alone: land's
own ancestors, what claude started in its first 30 seconds (its MCP servers),
and a station serve or a tune serve not naming the build directory, listed with
the others naming the repository or only the plugin as `left <pid> <age> <command>`
(`(shared station)` on a station, `(tune serve)` on a tune serve): they may be
another session's. `left … (could not close)` is a kill that failed; a line
`could not list processes: <why>` means nothing was closed;
`process tree not closed: <why>` means no live claude process was found for
this session, so only the worktree, scratch and tune processes went. A worktree
already gone still gets this. Stop this task's still-running subagents before
it runs; they are not processes, and no script sees them. `task.js down`, and `task.js land` with no worktree, close the same tree.

- 已結束超過 14 天的 session 可以用 `node <plugin>/scripts/shelf.js run` 搬到 config 目錄的架子；先加 `--dry-run` 看會搬幾筆。不自動執行，使用者要求才跑。

**PR:** push, then open it against the base by the origin's host
(`git remote get-url origin`): `github.com` → `gh pr create --base <base> --head <branch> --fill`;
any other host but gitlab.com, bitbucket.org, dev.azure.com or `*.visualstudio.com` is Gitea →
`tea pulls create --base <base> --head <branch> --title "<subject>"` when `tea` is on PATH; else (and for those forges) print
`https://<host>/<owner>/<repo>/compare/<base>...<branch>` for the user to open.
Report the URL. **Keep the worktree** — PR feedback gets fixed there.

**After any push** — a PR, or a merge the profile pushes — run
`node <plugin>/scripts/ci-status.js <sha>` once, `<sha>` the commit pushed. It
prints one line, `ci: success`, `failure`, `pending`, `none`,
`unknown <Actions URL>[ (token refused)]`, or a bare `ci: unknown` with no usable origin, and exits 0: it never waits, and land never stops on it.
An https Gitea origin reads `GITEA_TOKEN` (only when host:port matches `GITEA_URL`'s, if
set), and tries `git credential fill` when there is none or it is refused; neither is written or printed.

**Keep:** say where the branch and worktree are.

Worktree removal refused for uncommitted files never gets `--force` on your own
initiative. Show the user
`git status --porcelain -uall` and ask whether to commit them, move them, or
delete them.

Clean up only worktrees the project created under `.worktrees/`, `worktrees/` or `.fankeel/worktrees/`.
Anything else belongs to the host environment.

## Output

```
<sha> <subject>
要求: <the ask, one line>
做了什麼:
  - <what someone can now do>
為什麼這樣做: <the approach; what was given up>
驗過・沒驗過: <checked; not checked>
花費: <from record.js>
還剩什麼: <what is left>
suite: <suite.js line>
ci: <ci-status.js line>
紀錄: <filed: line>
then AskUserQuestion
```

The gate page shows the report: the commit line, the six lines as `record.js`
printed them (step 2.0), `suite:` from step 1, `ci:` from step 7 when this
land pushed; no push, no line, `worktrees:` lines as `task.js land` printed them, and `紀錄:` with the `filed:` value. `做了什麼:` is one line per thing someone can now do that they could not,
not a tour of the diff. Option one's
description names the month file and anchor.

After the user answers, the session's last message is the six lines as printed,
and nothing after them. A follow-up question the user asks after that is
answered, then the six lines are repeated as the last thing said.

`land` has no successor — what follows a finished route is a new task, which is a
decision rather than a transition.
