---
status: current
last_verified: 2026-11-09
source_of_truth: lib/overlap.js, lib/guard.js, lib/live.js, lib/registry.js, lib/dirty.js, scripts/task.js, scripts/orient.js, hooks/touch.js, hooks/inject.js, scripts/commit.js
---

# Two sessions, one repository

What happens when another live session is already editing a file this task edits, how a claim gets onto the record without anyone declaring one, and what happens to a claim whose terminal is gone.

A session is visible from its `/fankeel` prompt, not from its first `task.js start`: the prompt writes an entry with stage `init` and no task, another session's `also in progress:` line and `task.js show` list it as `untitled @ init`, and `start` replaces it. It holds no claims yet, so it collides with nothing.

# Collisions are about files, not names

Two sessions collide when their **claims** overlap. One person writes "colour
ramp" and the other writes "fix 7d"; a check on the name sees two unrelated
tasks, while the file is what actually gets overwritten.

A claim is one file path, recorded whole, and two of them overlap when they are
the same path or when one is a directory the other sits under. That is the whole
rule. A record written before observed claims shipped still works: its old
`scope` is read as the claim list.

Glob matching lived here until 2026-08-29 — `src/**` spanning separators,
`src/*.ts` stopping at one segment — for the years when a claim was a pattern
somebody declared. It was removed once nothing produced a pattern any more,
because it had stopped being free: POSIX allows a star in a filename, so one real
file called `a*.ts` was read as a wildcard and collided with every `.ts` beside
it. A warning between two sessions that share nothing is the one thing a
collision warning must never be.

An overlap is always **reported** — the warning rides on every prompt and
`[FANKEEL:CLASH]` sits in the statusline. Since 2026-08-30 it also raises a
permission prompt by default, which *Making it block* below is about.

## Nobody declares anything

Every one of those checks used to read a `scope` somebody typed at the start of
the task, and a scope that no longer described where the work was made the whole
thing silent. Two sessions scoped `web` and `api` do not overlap; the moment the
first one follows a bug into `api/routes.js` they are writing the same directory
and neither is told. That was not the rare case. A bug in the frontend turns out
to be in the backend, somebody asks for one more thing, one component serves
three areas.

So nothing is declared. `hooks/touch.js` is `PostToolUse` on the same tools the
guard matches, and the first time an edit lands on a path it records that path on
the entry's `claims` field. A path already claimed writes no record and takes no
lock — `hooks/touch.js` returns before `addClaim`, the only call in it that takes
one — which is what makes this affordable on a hook that fires for every edit in
every session on the machine: the lock is paid for once per new path, not once
per edit. How that lock works is [the registry's](registry.md), not this page's.

## The writes no hook saw

That hook sees three tools. A `sed` in a shell, a `node -e`, a build script, an
MCP write tool — none of them fire it, and for a long time none of them left a
claim behind. Not hypothetically: this repository's own build stage once edited
fifteen files through `node -e` and claimed none of them.

Teaching a hook to read the shell command was the obvious fix and the wrong one.
A parser cannot see what `npm run build` or `python script.py` is about to write,
which is most of what is worth catching, and it would claim files a command only
read. So nothing is parsed. `lib/dirty.js` asks git what is dirty and
`hooks/inject.js` records it in `seen`, which makes the tool that wrote the file stop
mattering.

| | |
|---|---|
| when | once per prompt, before the block is rendered — so what it finds is on the `seen:` line of the same prompt rather than the one after |
| what | every dirty path whose mtime is later than the task's `started` — `git status --porcelain -z -uall`, so git's own ignore rules apply and an untracked directory is not rolled up to its name |
| where | the task's own worktree checkout when it has one (`worktreeOf`), else the repository named by `project`, or the registry root; the claim is written back registry-relative like every other |
| never | a pass holding more paths than `seen` can keep. `-uall` lists an unignored `dist/` of 300 build outputs as 300 fresh writes, and keeping the newest sixty of those would evict every earlier path git saw. The block says so — `unclaimed: 300 files written outside the hooks` — because a `seen:` line that reads as complete while half its source was discarded is the failure this page is about |
| cost | one `git status`: **+41ms a prompt**, measured end to end through the hook on Windows 2026-08-28, 185ms before and 226ms after. Near enough a constant — `git status` alone runs 124ms against a 14-file repository and 131ms against a 106-file one, so what is paid for is starting git rather than walking the tree, and `-uall` adds nothing to it |
| weight | weak. Git names no writer and a shared tree shows every session every dirty file, so a `seen` path counts toward a collision only where no live session in the same tree holds it in its own `claims` or `seen` — `effectiveClaims` in `lib/guard.js`. Two sessions that both only saw a file do not collide over it. It never blocks: `blockers` in `lib/guard.js` reads a neighbour's `claims` only, so under `ask` or `deny` a `seen` path warns and the edit goes through. |

`claims` and `seen` each hold sixty paths, every one stored whole because none
is a path a human retypes. A path that arrives on its own, from
`hooks/touch.js`, drops the oldest to make room; a git pass holding more than
sixty is refused whole rather than trimmed, as the table says. `task` clears
both fields, because a task that has just been renamed has touched nothing yet;
`adopt` carries `claims` across, because where the work went belongs to the task
rather than to the session, and leaves `seen` behind (`cmdAdopt`,
`scripts/task.js`, builds a fresh record without it); no subcommand sets either.

Two limits, and they are why this is a second path rather than a replacement.
A claim found this way lands **on the next prompt**, where `touch.js` records it
as the edit lands — the write happens mid-turn and nothing looks until the turn
after. And **git is the only source**: a root that is not a repository gets no
answer at all, which is reported as nothing having been found rather than as
nothing having happened.

Per prompt rather than per Bash call is the whole reason it is affordable. The
same check on a `Bash` hook would have made a fifty-command build stage pay that
125ms fifty times.

The next prompt carries the list, and there is no command under it because there
is nothing for anyone to run:

```
touched: LevelMark/api/routes.js, LevelMark/config/flags.json
```

The guard itself never writes. A claim written before an edit is a claim for an
edit that may not happen — the guard can refuse it and so can the permission
prompt, and neither brings `PostToolUse` round to take it back.

## Making it block

A warning that only ever warns is an instruction, and instructions get agreed
with and skipped. So a session can ask for the overlap to be enforced, by putting
one field on its own entry:

| `guard` | What an edit to a file another live session has claimed does |
|---|---|
| absent | Raises a permission prompt naming the task that holds the file. **This is the default.** |
| `"ask"` | The same thing, chosen out loud. |
| `"deny"` | Is refused outright. |
| `"off"` | Nothing. The warning is all you get. |

It defaulted to off until 2026-08-30, and the reason on the record was that a
block is only as good as the `scope` field somebody declared. Nothing has
declared a scope since observed claims shipped, so that reason went out with the
field it named.

The two gaps are not the reason either, though they are real and they are still
here. A write outside git's view leaves no claim at all — a repository fankeel
cannot ask, an ignored path, a file under no repository. A write git *can* see is
claimed on the **next** prompt, so between the write and that prompt the file
reads as unheld. And two smaller ones in the same pass: a dirty file whose mtime
is not later than the task's `started` is dropped without a word, and a pass
holding more than sixty paths claims none of them. It used to be every write
through every tool but three; it is now those four.

Every one of them makes the guard *miss* a collision. Missing one is exactly what
the old default did on purpose, so a gap that misses more cannot be the argument
for missing everything.

What would have been an argument is **over**-blocking, and there is one place it
comes from: liveness that cannot be measured counts as live. That direction was
chosen while the default was a warning, and it survives the default becoming
`ask` because an `ask` costs one keypress and names its holder on the way past.
That holds for the guard (`blockers()`). The display readers (badge, injected
block, `task.js show`, `intends`) drop such an entry once it is stale over 12 h
(`presumedGone`, `lib/live.js:178`).
It is also why the default is `ask` and not `deny` — `deny` is where an
unreadable config directory would cost something real, and `deny` is the one
nobody gets without asking for it.

`task.js guard off` puts it back to a warning. It writes the word rather than
deleting the field: absence means `ask` now, so deleting it would turn opting out
into opting in.

Three rules keep it from becoming a lockout, all inside `blockers()`
(`lib/guard.js:131`, `function blockers(`) — two asked of every holder, one
only when this session holds the file too:

- **A dead session's claim never blocks** — `isLive`, `lib/guard.js:134` (`isLive(liveState, o.sessionId`).
  Liveness is the session's own file under `sessions/` in the config directory
  **that session recorded**, plus a live process behind its pid; a terminal
  that is gone holds nothing shut. `CLAUDE_CONFIG_DIR` moves that directory, so
  each entry carries its own and a reader checks the neighbour against the one
  the neighbour named — reading only this session's own reported a running
  neighbour as dead, confidently, and its claims then dropped out of every
  reader. When a directory cannot be read, or when this session's own id is
  missing from what was read, every claim resolved through that directory
  counts as live, because warning too much is the failure worth having — a
  neighbour that named a different, readable directory is judged there and can
  still be found dead. An entry that names no directory, or names the one
  already scanned, is checked against that scan only when the scan is known
  good, and can be judged dead there (`isLive`, `lib/live.js`).
- **A different worktree never blocks** — `lib/guard.js:136`
  (`if (treeOf(data) !== treeOf(mine)) continue;`). A neighbour working in its
  own per-session worktree (`.fankeel/worktrees/<id8>/`, see `worktreeOf`) is
  skipped before either other rule is reached; across trees an overlap is a
  merge to reconcile at land, not a clash (`sharedWith` returns `{clash,
  merge}`). An agent worktree under `.claude/worktrees/agent-<hex>/` is folded
  back to the main tree's path before a claim is recorded — `logicalFile`, in
  [subagents.md](subagents.md).
- **The older task holds** — `claimedFirst`, `lib/guard.js:146` (`!claimedFirst(data, mine)`). When
  both sessions claim the file, the newer one yields — so two sessions
  that both reached it cannot block each other into a stalemate.

A task never blocking itself is a separate mechanism, and it runs before
`blockers()` ever sees the other side: `hooks/guard.js:336` filters `others`
down to entries whose `sessionId` is not this one's, so every rule above is
already between *sessions* by the time it runs. A subagent inherits its
parent's session id, so two implementers dispatched by one session are
invisible to each other here however the guard is set. That was inert while
`build` dispatched one at a time. It is not inert now: `build` sends a whole
group at once wherever there is a plan to compute one from, and what keeps
those apart instead is the four predicates in
[subagents.md](subagents.md) — disjoint `**Files:**`, no producer/consumer
edge — plus the parent staging each task's declared paths, which leaves
anything written outside them unstaged rather than committed. One of the four
also fires when one task's `Read:` names a file a neighbour in the same group
declares `Modify:`, `Delete:` or `Test:`, which serializes that pair rather than running
them at once.

## What the guard does not watch

The scope guard's collision check is wired to one matcher: `.claude-plugin/plugin.json:126` reads `"matcher": "Edit|Write|NotebookEdit"`.
Inside it, `hooks/guard.js:333` calls `targetOf(payload)`, which reads only
`tool_input.file_path` and `tool_input.notebook_path`, and `hooks/guard.js:345` is the whole branch for anything else: `if (!file) return;`.
The same hook has a second entry, `.claude-plugin/plugin.json:160` `"matcher": "Bash|PowerShell"`, and it stops short of that check:
`hooks/guard.js:134` `if (shell) {` — where `hooks/guard.js:123` `const shell = SHELL_TOOLS.has(payload.tool_name);` sets it (`SHELL_TOOLS` at `hooks/guard.js:35` also holds `Monitor`, since Claude Code 2.1.314 sends a Monitor's shell command to the Bash matcher; unobserved: the matcher is still `Bash|PowerShell`, the claim is from the changelog only, and `tests/guard-monitor.test.js` feeds a hand-made Monitor payload) — ends in a `return` of its own, and
`hooks/guard.js:142` `if (payload.agent_id && readOnlyAgentType(payload.agent_type) && writesFiles(command) && !scratchOnly(command)) {` denies only when there is an `agent_id` — a session with none, the main thread of an `--agent` session, is not a subagent and passes — and the type is a read-only one and the command writes somewhere other than the subagent's own scratch directory (a command writing only there passes, `hooks/guard.js:129` `const scratchOnly =`); one more refusal follows it, for the main thread's writing command while the task's stage is a controlled one ([subagents.md](subagents.md)), and every other call falls through to `emitCommit` and the `return` after it. Both fields are checked because `agent_type` alone is a trap: it is set inside a subagent and on the main thread of an `--agent` session alike, and only `agent_id` tells those two apart — see [subagents.md](subagents.md).
So a `Bash` or `PowerShell` call never reaches `blockers()` — and on this machine
that is two tools, not one: Windows hands a subagent a `PowerShell` the collision
matcher does not name either.
`tests/guard.test.js:255` names that silence on purpose: `Bash and PowerShell carry no path`, and the rest of the name says the guard has
nothing to say about either — a passing test, not a gap nobody noticed. The
reasoning for leaving it that way, including what was measured and rejected,
is in `docs/90-agent/judgements/2026-09-10-shell-whitelist.md`.

That silence is not hypothetical. The one case on record of a working tree
being cut out from under a parallel session ran inside a shell script the
guard could not see into: `docs/90-agent/reports/evidence/2026-09-03-dispatch-vs-inline/ab2.sh:9` runs `git checkout --quiet 86a104e`, and
`docs/90-agent/reports/evidence/2026-09-03-dispatch-vs-inline/ab3.sh:11` runs `git checkout --quiet 86a104e` again — both from the main thread, both invisible
to a hook that only ever sees `bash ab2.sh`. Reading the command string would
not have helped: `lib/dirty.js:13` `The rejected fix was to match` a tool name and parse what runs inside it is the same shape of check, already priced
out and rejected once, on a different hook — `hooks/touch.js`.

**An operator's own step.** Widening the guard is not this plugin's answer,
so nothing here ships it. What an operator can add instead is five entries
of their own, in their own `settings.json` or `settings.local.json`, under
`permissions.deny` — no hook, no extra process, no cost per prompt:

- `Bash(git stash:*)`
- `Bash(git checkout:*)`
- `Bash(git reset:*)`
- `Bash(git clean:*)`
- `PowerShell(Remove-Item:*)`

Half of this was checked on 2026-09-15, and the half that was not is the half
that reads as checked. A command run with `bypassPermissions` is still denied,
2 of 2 needles; so is one run under `--permission-mode auto`, 1 of 1. Both
readings come off `tool_result`'s `is_error` rather than off the model's own
account, and both no-deny control arms ran their needles, so the deny arms mean
something.

What was not checked is the settings key `defaultMode: "auto"`. The probe set
the CLI flag; its settings files carried only `permissions.deny`, and
`claude --help` lists no `defaultMode`. The two are not the same control. So
this is a guarantee under a background subagent started with the flag, and an
open question under a project that sets the mode in its settings —
[reports/2026-09-15-waiting-probes.md](../reports/2026-09-15-waiting-probes.md).

## A named exception: seven read-only agents, denied by command

`files_ref.txt` is where the paragraph above stopped being enough. A
`fankeel-reader` dispatched inside the 2026-09-11 survey workflow was told to
write nothing — its tool list drops `Edit` and `Write` — and left that file in
the repository root anyway, through `Bash`'s own `>`.
`docs/90-agent/judgements/2026-09-10-shell-whitelist.md` weighed a wider version of
this question — a `Bash|PowerShell` matcher for every session, to protect any
two tasks from colliding — and rejected it on cost, and on that judgement's
own motivating case scoring zero. That judgement also named the condition
under which it would be wrong: a record of a subagent typing a bare
write, outside a script. `files_ref.txt` is that record.

This is narrower than what was rejected. `.claude-plugin/plugin.json` now
registers `hooks/guard.js` a second time, matcher `Bash|PowerShell`, and the
hook denies a command only when the dispatching session has an active registry
entry — `guard.js` returns first otherwise — and all three of these are true: `payload.agent_id` is
set — present only inside a subagent, absent on the main thread of an
`--agent` session — `payload.agent_type` — read bare or with a `fankeel:`
prefix, `lib/guard.js`'s `readOnlyAgentType` —
names `fankeel-reader`, `fankeel-reviewer`, `fankeel-judge`, `fankeel-render-reviewer`, `fankeel-slimmer`, `fankeel-init-scout` or `fankeel-retro`, and the command
matches `writesFiles()`'s fixed list — a redirect to anywhere but `/dev/null`
or `$null`, never counting `=>`, `->`, `>&` or a `>` inside quotes,
`tee`, `rm`, `mv`, `cp`, `sed -i` or `--in-place`, a `git`
subcommand that writes the tree or the index (`add`, `commit`, `checkout`,
`switch`, `restore`, `reset`, `stash`, `clean`, `apply`, `am`, `merge`,
`rebase`, `cherry-pick`, `revert`, `pull`), one of eight PowerShell
cmdlets, a `node -e`/`--eval` script that calls a write (`writeFile`,
`appendFile`, `createWriteStream`, `rename`, `unlink`, `rm`, `mkdir`,
`copyFile`), or a `python -c` one that opens a file in a write mode, calls
`write_text` or `os.remove`, or uses `shutil` at all (`lib/guard.js`'s
`NODE_EVAL_WRITE` and `PYTHON_WRITE`). Every word before those two is matched
on the whole line, quotes included, except on a fankeel note-style call: an
unquoted `node <path>scripts/task.js note`, `scripts/ledger.js`
`complete`/`ruling`/`fix` or `scripts/todo.js` `new`/`done`, alone or joined by
`&&` to more of them or to quote-free calls of those three scripts, whose text
outside quotes holds only plain argument characters (no `;`, `|`, `&`, `<`,
`>`, `$`, `#`, backtick, newline or backslash in an argument), whose quoted
text holds no `$(` or backtick, and which has no escaped quote. Only there is
quoted text taken out, so a note whose quoted text says git commit writes
nothing. The cost: a quoted `git commit`, `rm` or `tee` anywhere else —
`grep -n "tee" lib/guard.js` included — is still judged a write.
`fankeel-verifier` is not on the list —
writing its own evidence file is what it is for.
The same `Bash|PowerShell` entry scans every `git commit`, in a task or
not: `lib/sensitive.js`'s `commitVerdict` reads `.fankeel/sensitive.txt` at the
repository's top and the files the commit carries, and answers with
`additionalContext` under `sensitive.mode` `warn` or a deny under `block`;
`scripts/commit.js` runs the same `scan` before it stages anything.

The list is a denylist rather than an allowlist for the reason the rejected
2026-09-10 proposal already named: an allowlist would refuse the `npm test`
and `node scripts/...` calls these agents are supposed to make. It runs only
against seven named agent types rather than every session's Bash calls, which
is the difference that makes the per-call cost worth paying here and not
worth paying everywhere — the general guard above still says nothing about a
`Bash` or `PowerShell` call from anything else.

Whether `agent_type` reaches the hook at all, and in which of the two shapes,
was checked rather than assumed —
[docs/90-agent/reports/2026-09-11-hook-payload-probe.md](../reports/2026-09-11-hook-payload-probe.md)
is where.

Belt and suspenders: `skills/fankeel-survey/SKILL.md` and
`skills/fankeel-audit/SKILL.md`, the two skills that dispatch a
`fankeel-reader` workflow, now run `git status --porcelain` once the workflow
returns — a write this hook missed, or one from a tool it is not wired to,
still shows up there before the returned findings are trusted.

# Stale entries

A terminal killed outright leaves an entry claiming to be in progress. Rather than
expire it — which would mean the mode switching itself off — fankeel annotates it:

```
  - retune the 5h ramp @ build  (last seen 19d ago)
```

That is the whole mechanism. Being stale writes nothing, deactivates nothing and
hides nothing. If the owning session comes back, its next prompt refreshes the
timestamp and it stops being stale. Age decides nothing else any more: it
annotates the line and it gates `clear`, while the badge, the guard and the
injected block all read liveness. The station's server reads liveness as well,
and refuses to clear a row with a process behind it before the age rule is
asked; `task.js clear` keeps the age rule alone. `orient` prints both numbers — what the record
claims and how many of those have a process behind them — because one number on a
listing gets read as the answer to the other question too. `/fankeel` offers to clear genuinely dead
entries, and only ever on your say-so.

## A claim outlives its terminal

`lib/registry.js` is explicit that nothing deactivates anything: a session ending,
a timer expiring and a terminal dying all leave `active` exactly as it was. A
clean end does write `ended`, and `model`, `usage`, `spend` and `gates` where
the transcript could be read — `hooks/leave.js:133-160` (`d.ended = { at: new Date().toISOString(), reason };`), with the conditions on
each of those four in [registry.md](registry.md) — and nothing else. That
is right — a terminal that dies at midnight has to find its task at nine, and a
registry that expires claims on a timer is one that quietly loses work.

What that used to cost was a claim nobody would ever withdraw: close the window
without standing down and every session overlapping those files showed `clash`
for good. It no longer does. Claude Code deletes its own file under
`~/.claude/sessions/` when it exits cleanly, so a claim stops clashing and stops
blocking the moment its terminal is gone. A crash or a killed terminal leaves an
orphan behind and nothing collects it, which is why the pid is checked and not
merely the file.

The entry itself stays, which is the point — `adopt` still reads it and brings the
task back with its notes. `task.js clear <session-id>` puts the claim down without
taking the task over. It refuses an entry seen in the last twelve hours unless
`--force`.

## Two commits at the same moment

Nothing in the guard is involved here: claims and overlap are about who is editing a file, and a commit is git's. `tests/collisions-commit.test.js` pins the lock, the concurrent run and the merge conflict below; the crash-left lock is not pinned.

- **One tree, `.git/index.lock` held.** git takes that file for every write to the index, and whoever holds it goes first. `scripts/commit.js` does not wait or retry: the other run exits 1 with one `commit.js: git add failed:` line that names `index.lock`, and its commit file stays where it was, so the controller relays that line and the agent resends. A lock left behind by a git that crashed blocks every commit the same way until someone deletes it; `commit.js` removes it itself only while a handover is in force, the lock is 0 bytes and older than 5 minutes, and no git process is running, and otherwise only prints the hint with the PowerShell line that removes it.
- **Two `commit.js` at once, different paths.** Each run either prints its range and exits 0, or prints one `commit.js: git add failed:` or `commit.js: git commit failed:` line and exits 1. Neither fails silently, and a failed run's message is not in the log. Each run reads its base before it stages anything, so a run whose base was read before the other one committed prints a range that holds both commits.
- **Two worktrees changing one line.** The land skill merges each `fk/<id8>` branch from the main checkout. The second merge stops with the file unmerged (`git diff --name-only --diff-filter=U` lists it), and `git merge --abort` puts the main checkout back at the first merge. fankeel has no code on this path: `skills/fankeel-land/SKILL.md` says nothing about who resolves a merge conflict.

[Back to the index](../../README.md) · [Back to the front page](../../../README.md)
