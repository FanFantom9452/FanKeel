---
status: current
last_verified: 2026-11-29
source_of_truth: package.json, .claude-plugin/plugin.json, knip.json, scripts/todo-check.js, scripts/version.js, scripts/skills-check.js, scripts/stage-registry.js, lib/onboard.js
---

# Development

The three commands, where pure logic ends and process boundaries begin, and the
four scripts that keep a written claim from drifting away from what it
describes.

```
npm test
claude plugin validate . --strict
knip
```

## How long the suite takes, and the fast set

Measured on 2026-10-16 in a worktree at `d9dd7f5b`, Windows 11 and Node
v24.21.0, with nothing else running and `FANKEEL_BROWSER` set: the whole suite
(`node --test`) took 274 s with 4416 tests passing and 1 failing (a source
check fixed in the next commit, not a slow test), and the fast set
(`npm run test:fast`) 216 s with 4289 passing.

A test whose name carries `@slow` took 10 s or more under the whole suite's
load — the bench check.sh tests and the git-heavy ones. The tag was chosen
from one `node --test --test-reporter=tap` run on main at `f92c7a06` (280 s),
reading each test point's `duration_ms`: 129 points at 10 s or more, 53% of
the 4928 s summed over all of them. `npm run test:fast` is
`node --test --test-timeout=300000 --test-force-exit --test-skip-pattern=@slow --require ./tests/subprocess-timeout.js`;
`npm test` is still everything — both load `tests/subprocess-timeout.js`, which
gives every synchronous subprocess a test starts a timeout (see `## One suite at a time` below).
Build and verify run `node scripts/suite.js --session <id> --fast`, which
records `fast: true`; land runs `suite.js` without it, and both its `--check`
and `task.js land` refuse a fast record.

A project whose tests run in more than one directory declares them in
`.fankeel/suite.json` — `{ "daily": [{ "dir": "apps/api", "run": "npm test" }], "nightly": [ … ] }`.
With a non-empty `daily`, `suite.js` runs that tier instead of package.json's
`test`: each entry in order with its `dir` as working directory, stopping at the
first red one, which the line names (`— red at <dir>: <run>`). `--fast` runs the
same tier and still records `fast: true`; `--command` still wins; a file that
does not parse is refused by name. `suite.js --nightly` runs the `nightly` tier
for a CI schedule, needs no `--session`, and records nothing. With no
`.fankeel/suite.json`, or an empty `daily`, nothing above changes.

A run that is red in exactly one test file is not the end of it: `suite.js` runs
that one file again, alone, and when it passes the record is green with
`retried` (the test names) and `retriedFile`; the line reads
`— retried <file> alone, passed: <names>`. The user accepted the relaxation on
2026-10-21 (land three-run case: one `station-cli` red was load jitter), knowing
a real intermittent failure can pass this way. Two or more red files, or a file
that is still red alone, fail as before.

A run that is red only where the commit the task started from was red too
need not stop land (land-14, 2026-11-07). `suite.js --session <id> --baseline
<sha>` runs the same command as a run here — `--command`, else this tree's
`package.json` `test` — in a clean detached worktree at `<sha>`, removes the
worktree, and keeps the result under `baseline` in `suite.json` (`sha`, `at`,
`command`, `pass`, `fail`, `failed`, `ok`, `ms`); it prints
`suite: baseline <pass> pass, <fail> fail @ <sha8> — red at base: <names> — in <file>`
and exits 0 whether the base was red or green. Later runs keep it. When every
test the last run failed is in the baseline's `failed`, the two commands are
the same, the run names as many tests as it counts failing, it is not a
`.fankeel/suite.json` tier, and the base is an ancestor of the run's sha,
`--check` prints `suite: record stands @ <sha8> — red as at base <base8>: <names>`
and `task.js land` records the integration under
`suite: red at <sha8> as at base <base8> — <names>`. A test red here and not at
the base still stops land, named: `— not red at base <base8>: <names>`. Tests
are matched by name alone, so two of one name in two files count as one; a base
that went green on its retry keeps no names; and a project whose dependencies
are not installed in a fresh worktree gets a base red by file, whose names match
nothing here.

The fast set saves about a fifth of the wall-clock, not half. `node --test`
runs files in parallel but each file's tests one after another, and files of
many short git-heavy tests set the floor whatever the threshold. The two
longest files are the same in both runs, by serial test time with points
attributed to files by test name: `tests/commit.test.js` (186 s whole, 122 s
fast) and `tests/sensitive.test.js` (184 s whole, 114 s fast). That is why
the fast set still takes over three minutes. The lock is what stops the random reds; the
fast set only trims time.

To re-tag, run `node --test --test-reporter=tap > run.tap`, then
`node scripts/slow-tag.js run.tap [--min <seconds>]`. It appends ` @slow` to
every test at or over the threshold whose name a literal spells, and prints
`not found:` for names built at run time — tag those by hand, as
`tests/bench-projects.test.js`'s template is.

`scripts/suite.js` takes a machine-wide lock — `fankeel-suite.lock` in the
temp directory, or `FANKEEL_SUITE_LOCK` — so a second run waits and says on
whom rather than running beside the first. Two suites at once on 2026-10-16
failed a different handful of tests each run, every one green alone. A lock
whose pid is dead, held by a holder silent for an hour (a suite that keeps printing is not), or unparsed for 5 s is cleared. A dead
lock Windows will not let it move is said instead —
`suite: waiting — lock <file> is stale and could not be removed; delete it by
hand` — and deleting that file lets the run go on. `npm test` run by hand
takes no lock.

## The `task` tier — the project's own checks, after every build task

A project whose lint, type check or other static check should hold at every
build task, not only at verify, lists it in `.fankeel/suite.json` under a third
key, `task`, beside `daily` and `nightly`. An entry is the same `{ dir, run }`
as a `daily` one, checked the same way, and has no other key in this first
version. Trovara's first list:

```json
{
  "task": [
    { "dir": "frontend", "run": "npm run lint" },
    { "dir": "frontend", "run": "npm run typecheck" },
    { "dir": "frontend", "run": "npm run check:tokens" },
    { "dir": "backend", "run": "uv run --extra dev ruff check src" },
    { "dir": "backend", "run": "uv run --extra dev mypy src" }
  ]
}
```

Measured there on 2026-11-16: lint exit 0 (9 s), typecheck 0 (12 s),
check:tokens 1 (1 s), ruff 1 (80 errors, 1 s), mypy 1 (505 errors, 27 s). The
last three start red, so for them the rule is "no more than before" rather than
"green". Trovara's backend also needs `UV_PROJECT_ENVIRONMENT=.venv-uv` in the
shell that runs `run`; how that is written on Windows is settled in that
project's own file, not here.

**Drafted at init.** You need not write the list by hand. `node <plugin>/scripts/onboard.js` prints one line,
`suite task <dir> — npm run <name> — <path:line>`, for each `lint`, `typecheck` or `check:*` script. It looks
in the project's `package.json` and in each first-level `*/package.json` (`lib/onboard.js`, `taskCandidates`).
A script whose name holds `format` or `fix` is left out, and so are test and build. Nothing is printed when
`.fankeel/suite.json` already holds a non-empty `task`. Init shows these lines as a draft. Once you approve it,
`node <plugin>/scripts/onboard.js --write-task` writes them as the `task` key. Every other key in the file keeps
its bytes, and a file that does not parse is left alone. Python checks such as ruff and mypy are not drafted,
because their command cannot be read from the project's settings; add those entries by hand.

Put no tests in this tier. It runs after every task, takes no machine-wide
lock, and gives each entry 180 seconds — `TASK_TIMEOUT_MS` in `lib/suite.js`,
replaced by `FANKEEL_TASK_TIMEOUT_MS` when that is a positive integer of
milliseconds. An entry past it is stopped and recorded as `timeout`: listed,
never blocking.

**The baseline.** Build runs, once before the first task records its BASE:

```
node <plugin>/scripts/suite.js --task-baseline --plan <f>
```

Every entry runs to the end. Each prints
`baseline <dir>: <run> — exit <code 或 timeout>, <lines> lines, <ms> ms`, and
the last line is `task-check baseline: <n> entries at <sha 前 8 碼>`. `lines`
counts the non-blank lines of stdout and stderr together. The result is kept in
`.fankeel/build/<plan file name>/task-check.json`, beside the plan's
`progress.md`.

**After every task.** Once the task is committed, in the step that runs
`lenses.js` and before any reviewer goes out, build runs:

```
node <plugin>/scripts/suite.js --task <base>..<sha> --plan <f> --n <n>
```

Only the entries whose `dir` is `.`, or holds a file `git diff --name-only`
lists for the range, run; every one of them runs, red or not. When none of them
does and the diff adds no blocking comment, the run prints
`task-check: nothing to run` and still records a passing run (`ok: true`)
under the range's last sha, so the task can be completed. Each entry that runs
prints `<verdict> <dir>: <run> — exit <code 或 timeout>, <lines> lines`,
followed by ` (base <baseLines>)` when it has a baseline; one that does not
run prints only `skipped <dir>: <run>`. The verdicts:

| verdict | when | blocks |
|---|---|---|
| `green` | exit 0 | no |
| `red` | non-zero, and the baseline was green, timed out or is none | yes |
| `held` | the baseline was red and the line count did not grow | no — printed as `起點就紅：<dir>: <run>、<baseLines> 行` |
| `grew` | the baseline was red and the line count grew | yes — its line gives the count before the task, `(base <baseLines>)`, and now, `<lines> lines`, and that line goes back to the implementer |
| `fewer` | the baseline was red and the line count fell | no — the new count becomes the baseline |
| `timeout` | past the time limit | no |
| `skipped` | no file under `dir` changed | no |

The same step reads the comments the range's diff adds that switch a check
off. These block: a whole-file or whole-block switch (`eslint-disable` without
`-next-line` or `-line`, `@ts-nocheck`, `# ruff: noqa`, `# flake8: noqa`,
`# mypy: ignore-errors`); one that names no rule (`@ts-ignore`, a bare
`# noqa`, a bare `# type: ignore`, an `eslint-disable-next-line` with no rule);
one that names a rule with no reason on the same line; and a change to a check's
own settings — an eslint, tsconfig, ruff or mypy file, or `.fankeel/suite.json`
— that the plan's `Files` for this task does not name. A single-line comment
naming its rule and giving its reason is listed, not blocked, as
`list <file>:<line> <rule> — <reason>`; the build gate and the reviewer's brief
both get the list. `node <plugin>/scripts/lenses.js <range>` prints the same
lines under `## Suppressions`.

The run ends in `task-check: pass` (exit 0) or `task-check: red` (exit 1), the
red one followed by the last 40 lines of each `red` or `grew` entry and the line
`修根本原因，不要關掉檢查`. A red run sends no reviewer: the output goes back to
the same implementer and counts toward the five rounds. Still red after five,
the task stays open; no ruling passes it, and the build gate shows the red
output for you to decide.

**What holds it.** With a non-empty `task` tier, `ledger.js complete` refuses a
call with no `--range`:

```
fankeel ledger — this project declares a task tier in .fankeel/suite.json, and --range <base>..<head> is what the task check is recorded under.
```

and one whose range's last sha has no passing run, starting
`fankeel ledger — task check: red at <sha 前 8 碼>` (or `no run at …`), one
line per `red` or `grew` entry and per blocking comment, and ending in the
command to run:
`Run: node <plugin>/scripts/suite.js --task <range> --plan <f> --n <n>`.
The implementer's brief ends with the same list of checks, to run before it
returns.

Verify's "Always run" reads this tier when one is declared. A small task with no
plan file is not held in this first version: build runs the tier once at its
end and lists the result. With no `task` key, or an empty one, both
`suite.js` forms print only `task-check: no task tier` and exit 0, and nothing
in this section applies.

## One suite at a time

Run one `npm test` at a time. Land tests what is committed, not the shared folder. A few tests time real work against budgets the
code itself promises:

- the station's first scan of the drives (`tests/station-cli.test.js`);
- the 2.5 seconds a prompt waits for `git status` (`lib/dirty.js`);
- the `/fankeel` probe of a busy station (`tests/inject.test.js`).

Three suites at once can starve those of CPU, so one of them fails with
nothing wrong. Those bounds are the product's own, so they are not loosened to
let parallel runs pass, with one exception. The git timeout (`gitTimeout` in
`lib/guard.js`, used by `lib/dirty.js`) reads `FANKEEL_GIT_TIMEOUT` in
milliseconds, 2500 when unset. The tests that need git's answer rather than
its timing set it to 30000: `tests/dirty.test.js`, `tests/inject.test.js` and
`tests/worktree-paths.test.js`.

Every synchronous subprocess a test starts has a timeout even when the test
names none. `tests/subprocess-timeout.js`, loaded with `--require`, gives
`execFileSync`, `spawnSync` and `execSync` a default of 120000 milliseconds,
or `FANKEEL_TEST_SUBPROCESS_TIMEOUT` when it is set. Running one file with a
bare `node --test tests/<file>` skips it; add
`--require ./tests/subprocess-timeout.js` to get it there too.

A different failure shares the symptom. Two full suites at once on a machine
short of commit memory fail with `VirtualAlloc failed`, exit `0xC0000409`,
`0xC000012D` (STATUS_COMMITMENT_LIMIT) or git's `Out of memory`. That is
Windows running out of commit, not a failing test, and one suite alone passes.

`lib/` is pure logic, tested directly; `hooks/` is where stdin, stdout and process exit live, and every hook exits 0 on every path, because a hook that throws blocks the thing it was called for.

### 2026-09-24: the file split

Measured on 2026-09-24, Windows 11 and Node v24.9.0, by
`docs/99-archive/2026-09-24-todo-clear.md`, the timing-measurement step of the docs-and-timings task: each file alone with
`node --test <file>`, one after another, wall-clock from the shell; then the
whole suite with `node --test`, which runs files in parallel.

| | before the split, at `a8bce07e` | after, at `b776fc37` |
|---|---|---|
| whole suite | 77.1 s | 86.9 s |
| slowest file | `tests/station-cli.test.js` 87.5 s | `tests/station-post.test.js` 57.5 s |

The split took `tests/station-cli.test.js` into three files by what they start —
the CLI alone, `serve()`'s own life, and the POST routes — and
`tests/task.test.js` into two at the controller's half. The idle test there no
longer sleeps a fixed 900ms: it probes the port until the idle timer closes it.
The five slowest after the split: `tests/station-post.test.js` 57.5 s,
`tests/station-serve.test.js` 28.5 s, `tests/task.test.js` 21.7 s,
`tests/task-control.test.js` 18.5 s, `tests/survey.test.js` 18.3 s.

The split's goal was a bearable per-file sequential time for someone running one
file at a time during development, not the parallel whole-suite wall-clock,
which can go up when the file count increases — `node --test` starts more
processes, and 86.9 s here is that expected side effect, not a regression.
`tests/station-post.test.js` measured 42.6 s in an earlier run of this same
split and 57.5 s in the run tabulated above; both are close to, and the second
is over, the 40 s per-file target, on load noise rather than a code change
between the two runs. The ruling recorded this rather than splitting the file
further.

The table above was first measured while `tests/render.test.js` was still
failing on a wording mismatch this same task had just introduced in
`docs/02-architecture/pipeline.md`; that assertion has since been fixed and committed. A
follow-up re-measurement at `c9748f47`, with the tree green (`node --test`
exit 0, 1968/1968 passing), landed at 73.5 s whole-suite and 47.6 s for
`tests/station-post.test.js`, with the same five slowest files in the same
order — within the run-to-run noise already described above — so the table
and the numbers below it are left as measured.

## Where the code lives

`lib/` is pure logic, tested directly. The one exception is `lib/fanout.js`, which
ends in a four-statement block reading stdin and writing stdout, because
`lib/tracked.js` spawns it as a child process to read several repositories at
once; it sits in `lib/` rather than `scripts/` because nothing in `lib/` may reach
the other way, which is the rule that put `lib/tracked.js` there to begin with.
`hooks/` is where stdin, stdout and process exit otherwise live, and all nineteen
hooks are tested as subprocesses with real payloads.

Every hook exits 0 on every path, including every error path. A `UserPromptSubmit`
hook that throws blocks the prompt it was called for and a `PreToolUse` hook that
throws blocks the edit, and a plugin that can wedge your terminal is worse than no
plugin. The other ten are not load-bearing that way, but a stack trace in front of
the user in the middle of somebody else's turn is its own kind of broken.

## `todo-check.js` — whether the TODO entries still hold

`node scripts/todo-check.js` says whether the TODO entries (a hand-written project's `TODO.md`, or this repository's folder docs/90-agent/todo/) still hold —
every link resolving, none of them landing on a document whose declared role
records a moment rather than the present, no entry carrying detail that belongs
in the file it points at, and every entry filed under `## Ready`, `## Needs a decision`, `## Blocked` or `## Watch`, which is what says whether it can be started today. A link that
names a line — `path:12` or `path:12-18` — has to land inside the file too: a
line past its end fails as `past end`, counted by `docs-check.js`'s own
`lineCount`. Where *no*
entry uses those four and every one of them sits under a heading of its own,
that is a repository with its own vocabulary rather than one leaving entries
unfiled, so it is said once and does not fail the run. An entry under no heading
at all is the unfiled case, and still does. A clean run
prints the split, so the ready count is on screen without opening the file. The
`land` stage rules call for it, because a plan archived at `land` is a link that
just moved.

Where `.fankeel/docs.json` declares a bucket with role `todo` and its folder
exists, each entry is a file there — in this repository
`docs/90-agent/todo/` — and there is no generated `TODO.md`. todo-check then
reads the folder and adds the rules the files carry: a committed entry file
that is gone, a title over 28 columns, a state outside the five, a `blocked`
or `watch` entry with no `stamp`, a `done` entry with no `sha`, an open entry
whose body is under the minimum length, and a hand-written root `TODO.md`
left beside the folder, which is rejected. An open entry whose text outside the migration template and its own description is under that length is `no reason`: it has to say why it is still open. The contract is on
[docs/90-agent/reference/todo.md](../90-agent/reference/todo.md).

Under `## Blocked` and `## Watch`, entries are grouped by what they wait for: a
`### <timing>` heading at most 28 columns wide — a CJK character counts two —
whose next line is a typed condition and then a `MM-DD` stamp. `## Blocked`
takes the conditions a session can check: `on: MM-DD` for a date,
`after: <another piece of work>`, `upstream: <a release or project outside this one>`.
`## Watch` takes the one only whoever meets it can: `if: <the event>` — an
incident happening again, a demand turning up. todo-check fails an entry under
either heading with no timing, a timing with no entries, one missing its
condition or its stamp, a condition under the wrong heading (`if:` under
Blocked; `on:`, `after:` or `upstream:` under Watch), an `on:` not followed by an
`MM-DD`, and a title over the width; an entry under `## Waiting`, the heading
both replaced on 2026-09-27, is unclassified. The stamp is the day somebody last
read that timing and agreed it still holds — not the day it was filed. A Blocked
`on:` is due from its date; an `after:` or `upstream:` is due once its stamp is
seven days old, and the patrol's survey goes and checks it. A Watch timing is
never due: once its stamp is sixty days old it is **stale**, and what it asks is
not whether its event happened but whether it is still worth keeping — kept, the
stamp moves forward; dropped, it is deleted. Due and stale timings print below
the verdict without failing the run. `orient` lists every timing each time, and
`/fankeel` always offers the patrol, `TODO 全表盤點`, as its last option, and the
patrol builds `## Ready` on `survey,plan,build,verify,land`. A Watch entry
whose event arrives is moved to `## Ready` or `## Needs a decision` by the
session that met it.

`## Needs a decision` gets a due list of its own, read off git blame rather
than a stamp — nobody writes a condition or a date on those bullets. An
entry whose last edited line git blame puts seven days old or more prints
under its own heading below the verdict, the same non-failing way. `lib/blame.js`
holds the shared reading, because `scripts/orient.js`'s own `## Needs a decision`
ordering in its `todo:` block needs the same history.

## `version.js` — the release number in nineteen files

`node scripts/version.js` is the release number in the nineteen files that carry it —
two manifests and one frontmatter line in each of the seventeen skills. With a number
it sets them all; with `--changes` it lists the commits since the last
`chore: <x.y.z>`, which is what a release contains. With `--changes --since <x.y.z>` it lists the commits since that release instead. `npm test` fails when the nineteen
disagree, so the script is what makes them agree rather than what notices. A
release used to be eleven edits, and missing one left a skill announcing a version
the plugin is not, unnoticed until [`tests/contract.test.js`](../../tests/contract.test.js)
started running — its comment carries the count now, not this page.

## Releasing — the steps this repository actually takes

The section above says what `version.js` does and nothing says when to run it.
Until 2026-09-18 no page did, and the steps lived only in whoever had done one
before. These are the eight 0.70.0 went through, in order.

1. **The branch is finished first.** `npm test` green, and `docs-check`,
   `todo-check`, `docs-audit`, `skills-check`, `memory-check` and `residue` all
   exit 0 on the tree about to be released. A release is a claim about what
   shipped; a red check makes it a claim about something else.
2. **`node scripts/version.js --changes`** lists the commits since the last
   `chore: <x.y.z>`. That list *is* the release, and it is what to put in front
   of whoever is choosing the number — there is no changelog to read instead.
3. **`node scripts/version.js <x.y.z>`** writes the nineteen places and says how
   many it changed. Only on the user's say-so: the number is a claim about what
   shipped, and that claim is theirs.
4. **Commit it as `chore: <x.y.z> — <one line>`.** That subject is the marker
   `--changes` counts back to, so a release committed under any other subject
   leaves the next one listing this one's commits again.
5. **`npm test` again.** `tests/contract.test.js:261` reads all nineteen and
   compares them, so the bump is only proven by a run that happened after it.
6. **Integrate.** `land.push` is `false` in this project's profile, so a local
   merge to `main` is where a release stops unless the user says otherwise.
7. **Push only when asked, and ask separately.** The plugin is installed from
   the GitHub marketplace `FanFantom9452/FanKeel`, so nothing off this machine
   sees a release until `main` is pushed — and the profile's standing answer is
   not consent for the one step that publishes.
8. **The terminal that pushed still holds the old copy.**
   `plugins/installed_plugins.json` pins `fankeel@fankeel` to a `gitCommitSha`
   and an `installPath` under `plugins/cache/fankeel/fankeel/<version>/`, and
   Claude Code reads that path and its hook list once per process; `/clear` does
   not re-read either. A new terminal does, and an in-flight task comes across
   with `/fankeel` → Adopt. That is why a release is the last thing a session
   does rather than the first.

When the task ran in its own worktree, on branch `fk/<id8>` opened by
`task.js start` with the profile's `worktree` set, steps 3 to 5 move to after
`land.js merge` and run on `main`. The suite inside the worktree needs no bump,
because `lib/release.js` `unbumped` returns null on an `fk/` branch. The order is
`land.js merge`, then `node scripts/version.js <x.y.z>` and the `chore:` commit on
`main`, then `task.js land`, then `land.js release --session <id>`, then
`land.js clean`. If `main` has moved since the branch forked, first merge it into the task branch inside the worktree (`git merge main`; under a handover the command carries no `-m`, so git's own default subject is used, otherwise the subject is `merge: main into fk/<id8> before landing`). Run the suite there after that merge, so the green record describes what `land.js merge` will produce. Nothing checks that this merge happened: `land.js merge` and `task.js land` both pass a branch that never took `main`, and the green record then describes only the branch tip. task-20261113T134726 landed that way (`2d445bcb3`: twelve `main` commits not on `fk/3e073ad0`, suite record at `f45720ebc`), so the `land.js release` run on `main` is then the only run of the merged tree. Do all of this while the session's record is still active: `task.js land` stops with `No active entry for this session` on an ended one. A merge left to the user after the session ended lands with no `land` on the record, and `land.js clean` writes the card marked `land: not recorded` and prints `record: land not recorded — card written without it`.
`task.js land` reads the worktree's suite record, so it runs before `land.js clean`:
once the worktree is gone it stops with "is not a worktree any more". `land.js clean`
first refiles the card and any changed closing records into `docs/90-agent/records/`
(only after `task.js land` ran), printing `record:` lines before the process lines. `task.js land` does not
check the bump. Two parallel branches that each bumped would both rewrite the
same nineteen version files and conflict on every one of them.

`node scripts/land.js release --session <id>` is the post-merge check, and it
leaves a record. It refuses unless the land-log shows the `merge` step done, then
runs the suite in the main checkout — the `--command` it is given, otherwise the
daily tier of `.fankeel/suite.json`, otherwise the `test` script in
`package.json` — and writes a `test` line to the task's land-log once the suite
has run, red or green. When no test command can be found (no `--command`, no
daily tier, no `test` script) or `suite.json` is invalid, it prints
`land.js: <error> — land.lock kept`, exits 1 and writes no `test` line.
Green prints `land.js: released land.lock — suite green at <sha8> in <main>` and
lets `.fankeel/land.lock` go. Red prints
`land.js: suite red at <sha8> in <main> — land.lock kept; fix it on main, or task.js stuck`
and keeps the lock, so no neighbour merges onto a `main` that is red. The check
is a subcommand of its own because `suite.js --tree` is refused for an entry that
has its own worktree (`scripts/suite.js:652`), so the suite record cannot
describe the main checkout; the land-log line is the record instead, and
`scripts/version.js` no longer lets the lock go when it bumps.

Under a handover, after the plan-gate handover or `task.js away`, and with the
profile's `land.integration` set to `merge`, the guard lets `land.js merge` (and
`git merge main` into the branch) and the task's own
`land.js clean --session <id>` through instead of queueing them. Before it
removes anything, `land.js clean` proves four things; when one fails it prints
`land.js: not cleaning while away — <item>`, where the item is `merge not done`,
`<branch> is not in <base>`, `no green test line on <main> after the merge` or
`<worktree> has uncommitted files`, leaves the worktree and the branch in place,
and queues the line for the 收工清單.

## `skills-check.js` — a fail-closed gate over the skill files

`node scripts/skills-check.js` is a fail-closed gate over this plugin's own
skill files: every `skills/**/SKILL.md` and `lib/stages.js` is scanned for a
script or flag it names, checked against what `scripts/` actually has. It
exits 1 on a script no skill can find, a flag its script does not accept, a
required-core script named by no skill, a SKILL.md that carries its own `One
path, never a search` rules instead of leaving them to `PLUGIN_PATH` in
`lib/stages.js` (reported as `one-path`), or the scan
itself finding no script reference anywhere — the last of those is `classify()`'s own `empty-scan`,
because a scan that names nothing is the extractor having broken, not a quiet
tree, and nothing here judges that a second time. `skills/fankeel-land/SKILL.md`
runs it in its own step; the injected `land` rules had no room left to name it
too.

## `stage-registry.js` — the stage table a tool reads as data

`node scripts/stage-registry.js` writes `skills/registry.json`: one entry per
stage with the sentence that gates entering its skill, the sentence that
says it is done, and how many of its own budgeted bytes the injected block
spends today. It follows `eval.js`'s precedent rather than joining
`REQUIRED_CORE` — nothing in a stage's rules or a skill names this script,
so nothing would go looking for it there. `tests/stage-registry.test.js`
regenerates the file and deep-equals it against what is committed: a rule
that grew without regenerating, or a budget lowered below what a stage
actually measures, fails there rather than drifting silently.

## `knip.json` — which files nothing reaches, and which exports go unchecked

`knip` is the third command above and the only one this repository does not own.
[rationale-audit.md](../90-agent/reference/rationale-audit.md) says why
that question goes to an outside tool rather than to the obvious forty lines.

Without a config it answered badly. On 2026-09-13 a bare `knip` reported 228
unused files: 212 were under `.fankeel/`, which is per-machine and regenerated,
and four more were the frozen evidence scripts under `docs/reports/evidence/`.
The twelve left were real entry points it had no way to see — the nine
`hooks/*.js`, which `.claude-plugin/plugin.json` invokes by path, and
`scripts/map.js`, `scripts/stage-registry.js` and `scripts/task.js`, which are
run as `node scripts/<x>.js`. Hence `entry` and `ignore`.

**The exports row is excluded, and that is a limitation rather than a taste.**
knip 6.32.2 does not resolve CJS namespace property access, so on 2026-09-13 it
called 146 genuinely used exports unused. On 2026-09-18 knip 6.37.0 still does
not, and `knip --include exports` gives 156 on both versions: the tree grew, the
tool did not change. On 2026-10-01 knip 6.39.0 still does not: `knip --trace-export clearBadge` still finds no imports, and `knip --include exports` gives 196. One barrel shows it with one variable changed:
`knip --trace-export badgeWord`, destructured at `tests/badge.test.js:9`,
returns `import[badgeWord] ⎆ ✓`; `knip --trace-export clearBadge`, reached as
`badge.clearBadge`, returns `(no imports found) ✗` — and `scripts/task.js:160`
and `hooks/inject.js:77` call it. The shape is not rare here: counting lines
under `tests/` that bind a module from `../lib/`, `../scripts/` or `../hooks/`
to a plain identifier rather than destructuring it gives 60 lines across 40 of
the 74 test files there were on 2026-10-01, against 35 destructured lines across 26; tests/ held 386 test files on 2026-10-21. a TODO entry carries
what would lift the exclusion.

**A green run has to be able to go red.** An `ignore` wide enough to silence 228
files is wide enough to silence a real one, and the exit code cannot tell them
apart — so both halves of this config are controlled rather than merely run
clean. For `ignore`: drop a file nothing imports into `lib/`, and `knip` must
name that file and nothing else; on 2026-09-13 it reported exactly
`Unused files (1)` and that one path. For `exclude`: append a genuinely dead
export to a module that is reached, then run the same tree twice with only that
field changed. With it, `knip` exits 0 and says nothing; without it, `knip`
exits 1, reports `Unused exports (147)` — the standing 146 plus the probe — and
names the probe. So the exclusion does hide a dead export in `lib/`, which is
its measured cost rather than an asserted one. The runs are in
[reports/evidence/2026-09-13-knip-config](../90-agent/reports/evidence/2026-09-13-knip-config/provenance.txt).
