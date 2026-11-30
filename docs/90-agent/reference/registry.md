---
status: current
last_verified: 2026-11-29
source_of_truth: lib/registry.js, lib/station.js, lib/render.js, lib/context.js, lib/dirty.js, lib/live.js, lib/usage.js, lib/profile.js, lib/spend.js, lib/gates.js, scripts/task.js, scripts/spend.js, hooks/touch.js, hooks/inject.js, hooks/carry.js, hooks/gate.js, hooks/resume.js, hooks/leave.js, hooks/stop.js, lib/hookusage.js
---

# The registry, and what it remembers

Where the files live, what is in version control, the two capped memory fields, and what the injected block says when a session has been compacting.

# Files it writes

One registry for the workspace, one docs tree per repository:

```
workspace/                     <- Claude Code opened here
├── .fankeel/
│   ├── .gitignore          sessions/, map.md, build/, index.html, app.js, app.css and station/ — every name in the station's EMITTED
│   └── sessions/           the registry, one file per session, never committed
├── Waypoint/               a repository
│   ├── .fankeel/
│   │   ├── docs.json       its docs tree, committed with the documents
│   │   ├── profile.json    its profile — project answers, committed the same way
│   │   └── judgements/     what fankeel-judge answered, verbatim, dated
│   └── docs/
└── KB/
    └── .fankeel/docs.json  its own
```

| Path | In version control | Written by |
|---|---|---|
| `.fankeel/sessions/{session_id}.json` | No — `.fankeel/.gitignore` excludes it | `task.js`; `start` and `adopt` for `version`, the plugin's own `package.json` version at the moment either ran — `task` (the rename) leaves it, and an entry written before this field existed reads as unknown rather than being backfilled; `start` for `guard`, read from the effective profile whenever it is not the builtin default `ask` — a `guard` set later by hand overwrites it the same way any other write does; `start` for `floor`, the class said on its own command line and only then — `adopt` copies it, `task` (the rename) leaves it, and `task.js route` refuses a route that drops a stage of that class's route; `start` for `profile`, a snapshot of every other `lib/profile.js` `KEYS` value whose source is not `builtin`, taken the same way and keyed by profile key — absent entirely when every other key is still at its builtin default; `task.js stage`, `task.js start` and `task.js task` for `clock` and `moves`, stamped at the command that made the change; `inject.js` / `resume.js` for `updated`, and for `clock` and `moves` where no command preceded them — an answered gate alone, now that a rename stamps its own opening entry rather than leaving one for the next sighting; `inject.js` for `burn`; `start` for `worktree` (`{ path, branch }`) when the profile's `worktree` is `true` — `adopt` copies it while the directory is still there and otherwise leaves the field out; `task.js intends` for `intends`, replaced whole on each call and capped at sixty; `touch.js` for `claims`, and `task.js release` for taking named paths off another session's `claims`; `inject.js` for `seen`, what git saw written since `started`; `gate.js` and `resume.js` for `gateAt` and `waited`; `resume.js` for `leavingAt` (`setLeaving` in `lib/registry.js`, when the user answered the gate's `離開` question 要離開 and the work goes on) and `gate.js` for `awayAt` (`setAway`, when it holds the next question back from that user), both cleared by `inject.js` on the user's next prompt, never on a task notification (`clearAway`), `awayAt` read by `hooks/compact.ts`; `brief.js` for `inflight`, which `gate.js` deletes whole and `scripts/await.js` deletes one mark at a time, and which `lib/render.js` reads through `liveMarks` in `lib/handoff.js`, leaving out a build group mark whose group handoff landed after it; `leave.js` for `ended`, `model`, `usage`, `spend` and `gates`, once, at `SessionEnd`; `stop.js` for `usage` alone, once per turn, only while the transcript path it was told has no file (`lib/hookusage.js`: `source: 'hook'`, the last fifty request ids in `ids`) — `leave.js` replaces it whole when a transcript is there; `task.js preanswer` for `preanswer` (`{answers, stops, at}`, `setPreanswer` in `lib/registry.js`) and `hooks/gate.js` for `preanswered` (`{stage: {label, at}}`, `markPreanswered`), `task` (the rename) clearing both and `down` clearing `preanswer` (`docs/03-decisions/2026-11-03-preanswered-gate.md`); `task.js away` and the 離開 question's third answer (`hooks/resume.js`) for `leavingAt` and `preanswer` together (`leave` in `lib/registry.js`); `hooks/guard.js` for `stopped` (`{kind, command, at}`, `setStopped`), cleared with the away marks (`docs/03-decisions/2026-11-05-away-entrance.md`); `scripts/wait.js --for` for `waitingFor` (`{session, why, since, pid}`), written on the waiter's own entry, removed by the same script when the wait ends, and read by `waitersOn` in `lib/registry.js`; `task.js start`, `task.js route` and `task.js task` for `measure.tier` and `measure.tierFrom` (`task` replaces `measure` whole, dropping `planTasks`, `files` and `filesFrom`), `task.js adopt` for the source's whole `measure`, a tier derived only when the source has none, `task.js intends` for `measure.planTasks`, and `task.js land` for `measure.files` and `measure.filesFrom` — **What a task measured** below has the shape; `task.js land` for `land`, once per invocation — first seen from the hooks 2026-09-01 (a `gateAt`, in a neighbouring project's registry) and 2026-09-02 (a `waited`, here), both in processes started after the manifest carried `gate.js` |
| `.fankeel/sessions/{session_id}.json`, its `stuck` | No — same line covers it | `lib/registry.js:973` `addStuck` writes it: an array of `{at, why, run, by, seen?}`, newest last and the newest fifty kept, on an active entry only — `task.js stuck` with `by: 'model'` (`scripts/task.js:2209`), `hooks/gate.js:428` with `gate`, `hooks/stop.js:121` with `stop` and `hooks/stop-failure.js:28` with `StopFailure`; `lib/registry.js:990` `markStuckSeen` stamps `seen`, which `hooks/inject.js:420` calls on the user's next typed prompt; `scripts/task.js:1534` (`delete d.stuck`) drops it when `task` renames the task. Read by `hooks/inject.js:291` (the first line of the block), the pane (`hooks/pane-status.ts:662` and `hooks/pane-status.ts:685`), the phone (`lib/station.js:484`, then `lib/mobile.js:84`), `lib/queued.js:62` (land's 收工清單, seen or not) and `lib/stop.js:159` |
| `.fankeel/sessions/{session_id}.json`, its `spokeAt` | No — same line covers it | `hooks/inject.js:419`, `Date.now()` on a typed prompt, after the output is written; read by `hooks/gate.js:297` (`spokeSinceHandover`, which only changes the wording of a refused question, not the rule) — `lib/stop.js` `inHandover` no longer reads it, so a user speaking does not lift the handover for the stop hook; only a new task or `task.js down` does |
| `.fankeel/sessions/{session_id}.json`, its `nudge` | No — same line covers it | `hooks/stop.js:122` alone (`d.nudge = step.nudge`), `{count, stage, head}` from `lib/stop.js:127` (`nudgeStep`), read back by the same hook at `hooks/stop.js:121` (`nudgeStep(mine.nudge`): the pushes at one stage and one HEAD, reset to zero on the push that writes a `stop` stuck |
| `.fankeel/sessions/{session_id}.json`, its `preanswer.deletes` | No — same line covers it | `lib/registry.js:935` (`handover`), called from `hooks/resume.js:109` (`registry.handover`) when the handover gate is answered, holding what `lib/stages.js:736` `handoverDeletes` returns — the plan's Delete paths that hooks/gate.js made option one show; `lib/registry.js:933` (`deletes: []`, in `setPreanswer`) writes it empty. Read by `lib/guard.js:939` `deleteAllows`, only while awayInForce, never for a path under `.fankeel/` or `.git/` |
| `.fankeel/sessions/{session_id}.lock` | No — same line covers it | any writer, for the length of one change |
| `.fankeel/.gitignore` | Yes | `lib/registry.js:290` creates it holding `sessions/` alone; `ensureLayout` then asks `ensureIgnored` for `station.bat` and `station.sh`, the launchers `lib/launchers.js` writes under `.fankeel/`; `registry.ensureIgnored` appends what is missing — `scripts/map.js:39` asks for `sessions/`, `build/` and `map.md` on every map run, `lib/station.js` for `index.html`, `app.js`, `app.css` and `station/` on every write of the copy (`lib/station.js:972`), `task.js start` for `worktrees/` when it opens one — four names that cover every name in `EMITTED`, whose first three are `PAGE` (`lib/station.js:1402`): `index.html`, `app.js` and `app.css` at the top level of the registry's station directory, and under `station/` `station-data.js`, `flows.json` and the `detail` directory — rather than the list itself, because one directory line covers what would otherwise be one line per emitted file |
| `<project>/.fankeel/docs.json` | Yes | `docs.write`, per repository |
| `<project>/.fankeel/profile.json` | Yes | `task.js profile set <key> <value>` through `profile.write` (`task.js profile unset <key>` removes a key; setting or unsetting `agent.<name>.model|effort` also writes or deletes the generated override `.claude/agents/<name>.md` via `lib/agentfile.js` `syncAgent`); the project layer, which wins over the machine file below, which wins over the builtins in `lib/profile.js`'s `KEYS` — merged per key, each value tagged with the layer it came from. One key's value is not a scalar: `stage.agents` parses to an array of stage names, not the string or boolean every other key holds — `false` is `[]`, `true` is `['survey']` (kept for that one meaning rather than "the route's first stage"), `all` is every stage, and anything else is a comma-separated list — and its builtin stayed `[]` on this branch. A stage on that array is run by a stage agent instead of by the controller, and the controller is then refused `Edit`, `Write` and `NotebookEdit` outright for as long as it is the task's current stage — a check `hooks/guard.js` runs ahead of the profile's `guard` key (the earlier row above), not gated by it. [subagents.md](subagents.md) has the four forms, that check, and why the builtin did not move |
| `<configDir>/fankeel/profile.json` | n/a | `task.js profile set <key> <value> --default` (`profile unset <key> --default` removes a key; `agent.<name>.model|effort` also writes or deletes `<configDir>/agents/<name>.md` via `syncAgent`); the machine layer, one file for every project this config directory runs |
| `~/.claude/modes/{session_id}/fankeel` | n/a | `task.js`, on the turn it changes; `inject.js`, every prompt |
| `~/.claude/modes/{session_id}/fankeel.lead` | n/a | `task.js`, on the turn it changes; `inject.js`, every prompt |
| `<configDir>/fankeel/index.html`, and the rest of `EMITTED` under `station/` | n/a | the station page — station v2 as built — `index.html`, `app.js` and `app.css`, copied by `write()` (`modulesOf` names those built files and ignores its argument) — with `station-data.js` holding the scan, and `flows.json`, read from the assets. Written by `hooks/inject.js`, `task.js`, `hooks/leave.js` and `scripts/station.js` — [station.md](station.md) has which of the four writes when, and which of the files are rewritten only where their bytes differ |
| `<registry>/.fankeel/index.html`, and the rest of `EMITTED` under `station/` | No — `.fankeel/.gitignore` excludes all of them | the same page, written beside the registry by whichever of those four ran inside it |
| `<configDir>/fankeel/roots.json` | n/a | every registry the page has seen, rewritten by every write of the page. A root whose directory still exists stays until `--forget <dir>` drops it; one whose directory is gone from disk leaves on its own — [station.md](station.md) has more |
| `.fankeel/build/task-<started>/<stage>.md`, and its `-answer.md` and `-commit.md` siblings | No — `.fankeel/.gitignore` excludes `build/` (`scripts/map.js:39`) | `lib/handoff.js`'s `handoffPath`, `commitPath` and `answerPath` give the three paths, one directory per task keyed by `started` (`dirFor`), under the session's own checkout: a session Claude Desktop opened in `.claude/worktrees/<name>` records that path as `checkout` (`task.js start` and `stage`, and `hooks/inject.js` for an older record) and its handoffs sit in that worktree, since its stage agents cannot write to the main checkout (`baseFor`, `checkoutFor`); the stage agent itself writes `<stage>.md`, and, in a build, design, plan or verify stage, `<stage>-commit.md` too — both on the instructions `lib/render.js`'s `renderBrainBrief` sends it; `scripts/commit.js` renames `<stage>-commit.md` to `<stage>-commit.done.md` once every block in it has committed, so a `-commit.md` on disk is a commit still to make; `hooks/resume.js` writes `<stage>-answer.md`, through `writeAnswer`, once a gate's question is answered — only when the questions answered have the handoff gate's question count and, per question, its option count (`answersGate` in `lib/handoff.js`; wording is not compared, so a controller's reworded gate still lands), whether or not `inflight` still stands; a controller's own question of the same shape as the gate on disk is written too, and `<stage>-answer.miss.json` holds the ones that differ |
| `.fankeel/build/live.json` | No — `.fankeel/.gitignore` excludes `build/` (`scripts/map.js:39`) | `hooks/inject.js`, on every prompt of a session that owns a task: `{ at, ids }`, `ids` being the session ids of the neighbours whose process is running, or `null` where `lib/live.js` could not tell. Written to `live.json.<pid>.tmp` and renamed onto the file, so a reader never sees half of it |
| `<configDir>/fankeel/serve.json` | n/a | `scripts/station.js`'s `serve` command, once it has bound a port (`writeRecord`, holding `{ pid, port, url, started }`) — the path from `lib/serve.js`'s `serveRecordPath`; the same command deletes it when the listener closes — [station.md](station.md) has how a record left behind by a hard kill is trusted |
| `<configDir>/fankeel/station/detail/`, and the same directory beside a registry | n/a for the first; No — gitignored the same as `index.html` above, for the second | `lib/station.js`'s `write()`, one `<sessionId>.js` per session carrying a detail (`serializeDetail`), written only where it was just read or is missing on disk — the last `EMITTED` name, the one directory among them, and the one the `index.html` row above does not cover |
| `<configDir>/fankeel/station/cache/<sessionId>.json` | n/a | `lib/detail.js`'s `readDetail` (through `detailOf`), one file per session whose cached detail is stale or missing, keyed by `keyOf`'s reading of the transcript and any agent or run files — called from `lib/station.js`'s `gather()`, which both `write()` and the live server's own refreshes reach |

The registry is found by walking up for **`.fankeel/sessions/`**, not for
`.fankeel/`. The marker has to be the thing the registry owns, because the two
things under that directory belong at different levels: one registry at the level
the projects share, so two sessions in two repositories can see each other, and
one docs tree per repository, version-controlled with the documents it describes.

Looking for the parent directory found both, and declaring a docs tree for one
project quietly created a second registry for anyone who opened a session inside
it — with the first still live one level above. Neither side could see the other
and both looked healthy, which is the worst way for a collision warning to fail.

Which docs tree applies comes from the task's **project** and the first path
segment of every file it has claimed, not from where the session is open: a
project of `Waypoint` means `Waypoint/.fankeel/docs.json`, and a claim under a
second repository brings that repository's tree in as well.

State lives in the project rather than under `~/.claude/` so that a repository
checked out twice on one machine gets one registry rather than two.

`station.js` takes `--root` as a repeatable list, so one call can name more
than one registry; every other script that takes `--root` takes it once, as
a single override.

Why the fankeel skill's short form of the registry says what it says. A
`claims` entry is the file an edit landed on, never its directory: rolling up to
the directory would read two sessions in two files of one directory as a
collision, and accuracy is the whole reason to observe rather than ask.
`configDir` is recorded so another session can look for this one's liveness in
the right place. `started` survives a rename because it is the collision
tie-break, and which session reached a repository first is not re-opened by
renaming the task. A record written before claims shipped carries `scope` where
`claims` is now; it is read as the claim list, and `task` — the one writer that
clears the claim list on purpose — is the one that deletes it. `task.js` writes
`.fankeel/.gitignore` along with the directory because hand-written JSON gets it
wrong every time, and a `sessions/` directory that is not ignored ends up
committed. It also sets the badge on the turn a change happens, because the hook
runs *before* a prompt: a badge left to the hook alone would not appear until the
user typed again, and until then turning the mode on looks exactly like failing
to. One registry can cover five projects, and nothing but the docs lookup needs
to know which one a task is in.

# Task memory

Two fields on the task, both capped in code: at most five notes of 100
characters, and one `next` line of 120.

```json
"notes": ["ANSI 256 has no true mid green; 46 to 83 to 120 is the only clean run"],
"next":  "wire the badge word into TokenBar"
```

The caps are the design, not a limitation. Claude Code already remembers in four
places — `CLAUDE.md` for project conventions, its own memory directory for durable
facts, git history for what landed and why, the compaction summary for earlier in
the session. A fifth store would overlap all of them while being the one nobody
reviews, which is how a memory file turns into a source of confident wrong
answers.

What none of the four holds is the state of a task **in flight**: what was tried
and failed, what was decided along the way, what to pick up next. That is all this
keeps. It is never version-controlled and it dies when the task is stood down —
or renamed, because `task.js task` clears `notes` and `next` along with `claims`
when one task becomes the next. If a note still matters after the task lands, it
was never a note, and `land` is where it moves to one of the four.

A TODO the user asks for during a controlled stage is never left as a note
waiting for `down`: the guard refuses the session's own Edit and Write (or a
shell write) there, and a note is re-injected on every prompt until it is moved.
The TODO itself is read twice — `init` offers its entries as the task options —
so the bullet is short and the detail lives in the file it links to. Its heading
says what the entry is still short of rather than what it is about, because what
`init` has to know is which entries can become a task this morning. `todo-check`
runs at `land` because a plan deleted there is a link that just died, and it
refuses a link landing on a plan, a decision record, a report or an archive by
role rather than by `last_verified`: a decision record kept scrupulously current
is a current account of a decision, not of the present.

`takes` is `[{ "from": "<session id>", "part": "<text>" }]`, at most five, each
`part` trimmed to 100 characters. `task.js take <session-id> "<part>"` writes it on
the **taker's** own record, never the one taken from. The reader does the matching:
a session's `also in progress:` line for a neighbour ends with
`(took over from you: <part>)` when that neighbour's `takes` has a `from` equal to
this session's id. It is shown as data and never as an instruction, and it lasts as
long as the taker is live, since only live neighbours are listed.

A third field is written by nobody the user talks to. `claims` holds every file
this task has edited and `seen` every path git reports written since the task's
`started` that no hook saw; `hooks/touch.js` and `hooks/inject.js` write them,
which is why the table above lists hooks rather than a command as the writer.
Both hold sixty paths, `task` clears both and `adopt` carries `claims` across and leaves `seen` behind.
[collisions.md](collisions.md) is the page for what each means and how the cap
behaves.

# What a stage cost

Four fields, none of them typed by anyone, and all four cleared when `task`
renames the task — for the reason `burn` is cleared: stage names come round
again, so a first sighting left behind reports two tasks as the cost of one
stage. `burn`, `clock` and `waited` are shown below; the fourth, `spend`, is
written by `hooks/leave.js` once, at `SessionEnd`, and its shape is under
**What ending records**.

```json
"burn":   { "survey": [120000, 342000] },
"clock":  { "survey": [1756659679797, 1756660399797] },
"waited": { "survey": 240000 }
```

`moves` sits beside them and is not a cost. It is one `[stage, at, used]` for
each change of stage. Where a command made the change — `task.js stage`,
`task.js start` and `task.js task`, through `stampEntry` — the entry is
stamped at that command's own moment, so the entry opening a stage's first
visit carries that stage's `clock` first, and a rename's own opening entry is
one of them rather than being left to the next `touch()`. Where none did,
`touch()` still appends one itself, stamped at its own sighting: an answered
gate reaches `hooks/resume.js` with no command before it. A command has no
transcript to read a context figure from, so it writes the entry as
`[stage, at]`, and `used` arrives afterwards — filled in by the first `touch()`
that has one to give (`hooks/inject.js`). What one stage's
regression to `build` cost is the difference between two adjacent `used`
readings. `clock` keeps one pair per stage, which makes a verify
that went back to build and returned read as one long verify; `moves` keeps the
order. Sixty at most, oldest dropped — `MAX_MOVES` in `lib/registry.js`. `task`
clears it with the four above, but first writes `lapped`, the number of laps the
old task used; `adopt` carries it across. A rename keeps `started`, so the new
task's handoff files sit in the old task's directory, and `lapOf` in
`lib/handoff.js` numbers its laps on from `lapped` — the first lap of any stage
is a file nothing wrote, and the old task's gate is never read.

`waited` is a gate that stayed open four minutes. Until 2026-09-02 no hook had
written one — the one record carrying it, session `cb8cee7b`'s
`{"verify":28660}`, was a stamp run by hand while the field was being built —
for the reason under **The pair that measures it** below; since then every
session of a process started after the install carries one.

`burn` is tokens and `clock` is milliseconds, and they are the same shape for the
same reason: the first sighting is gone the moment it is not written down, and
one sighting is a position rather than a distance. Both report `null` for a stage
sampled once, and for one sampled backwards — which `burn` reaches whenever
compaction moves the figure down.

**Where they are written is where they differ, and it is deliberate.** `burn`
sits inside `touch()`'s guard on the token figure. `hooks/inject.js` passes one;
`hooks/resume.js` passes none, because an answer to an `AskUserQuestion` is a
tool result rather than a prompt — so a stage that ends at a gate refreshes
`updated` and records no burn at all. A clock has no threshold to fall below, so
it is written beside `updated` and every touch is a sighting.

`waited` is a running total rather than a pair, because a stage may open more
than one gate and what is worth knowing is their sum. A gate that opened and was
answered inside one millisecond still adds its zero: leaving it out would read,
downstream, exactly like a stage that never opened one.

**The pair that measures it is `PreToolUse`/`PostToolUse` on
`AskUserQuestion`, and both halves run — in a process that started after the
manifest carried `hooks/gate.js`.** Hook-written `waited` appears in this
repository's registry from 2026-09-02, in every session of such a process —
three by the time this was written, this one's design gate among them: session
`922c64a8`, `{"design": 20828}`, stamped by `gate.js` and folded in by
`resume.js` twenty seconds later. The same day's
[process-state review](../reports/2026-09-02-process-state-review.md) found
a `gateAt` the hook had stamped in a neighbouring project's registry, in a
process begun eight hours after the install.

**Why it was silent for two days is settled, and it is the registration.**
Claude Code reads its hook list once, at process start, so a `plugin.json` that
gains an entry afterwards registers nothing in that process until it restarts —
and `/clear` starts a session without starting a process. The process that ran
this work began 2026-08-31 23:55:39, two hours before the manifest carrying the
entry; every session it opened from then on, three of them under `/clear`, ran
`resume.js` at every answer and `gate.js` at none, while a fixture control ran
`gateOpen` against a scratch registry and the stamp appeared. The entry being
plainly there in the installed manifest is what made this easy to talk oneself
out of: being there is not the same as being loaded.

**It is silent no longer.** `hooks/resume.js` reads the record after the answer
and before it closes the gate, so a record with no `gateAt` at that moment is a
`PreToolUse` that did not run, and the short block it sends back carries one
`gate:` line saying so — that `waited` will stay empty for as long as the process
lives, and that a restart is what loads the hook. It reads `gateAt` rather than
`waited`, because `gateClose` returns success without writing when the record has
no `stage` or the interval comes out negative, so a missing `waited` is two hooks
confounded where a missing `gateAt` is one. It is stateless, like `context:` —
sent at every answer, and the skill says to pass it on once. Nothing else could
have noticed: `waitedOf` hides an absent total exactly the way it hides a stage
that opened no gate.

`adopt` carries `waited` across and not `gateAt`: that is an interval with one
end, and the next answer in the adopting session would close it against a stamp
from another one.

`Stop` was the obvious alternative and is the wrong one, which is why the pair
was built this way and why replacing it is not simply a matter of moving to
`Stop`. `Stop` fires when Claude finishes responding, and a session pausing on a
tool call has not finished responding — this pipeline's gate is a tool call, so
`Stop` never fires at one. It would have measured the typing gap between two
turns and missed the wait this pipeline actually accumulates.

`gateAt` is one of two transient fields here. A `gateAt` nothing consumes — the
session dies at a gate — is overwritten by the next one rather than repaired:
the interval it measured has no end, so there is nothing to recover.

`inflight` — `{ stage, at, agentId?, lap?, group?, kind? }` — is the other transient field, and not a
cost. It is one object normally and becomes an array of them when a second mark is live at once (one per build group); `registry.inflights()` reads both shapes. [subagents.md](subagents.md) is the source for how marks are cleared. `hooks/brief.js` writes it through `registry.markInflight` when a
`fankeel-brain` starts, skipping one it knows is nested (depth 2+); two callers clear it through `registry.clearInflight`,
each for a different end: `hooks/gate.js` deletes the whole record once that
stage's handoff carries a real gate, and `scripts/await.js`'s `main()` clears
just the one agent's mark when it judges that brain `lost`, or, for a `group`
mark (`kind`), once that group's handoff arrived, so a sibling
brain's own mark survives (a `close` mark is left for `hooks/gate.js`); `controlFor` in `lib/stages.js` reads it
and, while it names the current stage, tells the controller to SendMessage that
agent rather than dispatch another. `adopt` builds a fresh record and does not
carry it. `lib/render.js` reads the marks through `liveMarks` in `lib/handoff.js`, which leaves out a build group mark whose group handoff landed after it. [subagents.md](subagents.md) has the two cases it does not cover.

`lap` is the lap `hooks/brief.js` built the brief's handoff and commit paths
with (`lapOf` in `lib/handoff.js`); while the mark names the current stage,
`scripts/await.js` watches that lap's files rather than one recomputed from
`moves`, so a `build` entry added after the dispatch — three false `lost`
reports on 2026-09-24 — no longer moves the watch off the files the stage agent
writes.

None of the three reaches the injected block, which is capped in three parts,
in UTF-8 bytes at a 59-character plugin root: the header 360, ALWAYS 880 and
the stage's own rules 1750, the block 2990, their sum — `HEADER_CAP`,
`ALWAYS_CAP`, `STAGE_CAP` and `BLOCK_CAP` in `lib/render.js`.
`node --test tests/inject-caps.test.js` prints each stage's three parts, so
the way to know them is to re-run it rather than to trust this line.
`task.js show` prints `burn:` and `time:`, and the
stage transition names what the stage it left cost, which is the one moment the
figure is finished.

# What ending records

Five more fields, written once, by `hooks/leave.js` at `SessionEnd`, and by
nothing else:

- `ended` — `{ at, reason }`, `reason` is any string the payload
  carries, cut to 32 characters, and `other` only when it is missing, empty or not a
  string; `clear`, `logout` and `prompt_input_exit` are the values seen. Written on whatever entry the session owns,
  stood down or not; on one still `active: true` it is what the station shows
  as `stale`.
- `model` — the model that produced the most output tokens in the transcript,
  written at the same moment.
- `usage` — `{ requests, wakes, models: { <id>: { input, output, cacheRead,
  cacheWrite5m, cacheWrite1h } }, subagents? }`, `requests` and `models`
  summed once per `requestId` over the whole transcript and staying the
  session's own. `wakes` is how many lines of the main transcript —
  sidechain lines excluded — `notificationOf()` recognises. `subagents` —
  `{ agents, requests, models, wallMs }` — is
  present when the session ran agents: it sums every transcript under the
  session's own `subagents/` directory, one entry per Background Agent or
  Workflow agent, with the sidechain flag counted rather than skipped, since
  every line in those transcripts carries it. Absent when neither the
  transcript nor any agent transcript could be read; with only the agents
  readable, `requests` is 0, `models` is empty and `model` is not written.
- `spend` — `{ <stage>: { requests, models, effort?, subagents? } }`, one entry
  per stage that had a request land in it (`effort` is the main session's effort
  in that stage, absent when never recorded) — **not** one per stage the `clock` recorded: a
  window that caught nothing gets no key at all, which is what
  `tests/leave.test.js` asserts where a gate falls between two stages. Bucketed
  from the same single pass over the
  transcript that produces `usage` above: a request lands in the window
  holding its **last** line's timestamp, the same rule that already
  de-duplicates a `requestId`. `subagents` is `{ requests, models, types,
  dispatches }` and is present when the session's agents ran in that window —
  the same windows bucket their transcripts, so a stage's real cost is the two
  added. `types` is `{ <agentType>: { usd, n, models: { <id>: { input,
  output, cacheRead, cacheWrite } } } }`: the type normalised by
  `agentTypeKey` (`lib/usage.js`; `unknown` when neither the agent's
  `.meta.json` nor its workflow run file names one), `n` the agents of that
  type with a request in the window, `usd` priced by `lib/prices.js`
  `costOf`, and `cacheWrite` the 5m and 1h writes summed. `dispatches` is one
  `{ type, model, usd, ms }` per agent per window, dearest first and cut at
  `DISPATCH_CAP` (40); `ms` is that agent's whole first-to-last span. Both
  are written by `lib/usage.js` `agentsOf` in the same pass as `models`, so
  `types` sums to what `models` prices to. Entries written before
  2026-11-19 have neither. A stage
  where only agents ran carries a zero parent so that the entry exists at all.
  Both halves are deleted from `usage` before that field is written, so every
  existing reader of `usage` still sees the shape it always had.
  [station.md](station.md) has where the per-stage curve reads it from.
  `lib/spend.js` is the other reader: it prices this field with `lib/prices.js`
  over the roots it is handed, folds each session into four dollar components,
  splits a session's own cost from its subagents', and buckets the sessions by
  request count. `scripts/spend.js` resolves those roots — `lib/station.js`'s
  `discover()`, or `--root` — and prints its two tables under a line saying how
  many session files it scanned to fill them. Where its totals differ from the
  station's, the difference is coverage rather than method: measured over this
  registry on 2026-09-20, `usage` and the sum of `days[].usd` agreed to the
  cent on all 91 sessions carrying both, and the sum of `stages[].usd` on all
  78 that also carry a `spend`. What they do not share is who has them — `days`
  needs only a transcript, `usage` is written at session end, and `spend` only
  on sessions that ended after 2026-09-07T20:08Z here, two days after the
  commit that added it. Why those two days is not established — `hooks/leave.js`
  was already registered when that commit landed, so it is not `waited`'s
  registration gap. So 78 of the 179 session files in this repository's own
  registry carry a `spend`, and 94 of 311 across the eleven registries this
  machine holds, while every session with a transcript can be priced from
  `days`.
- `gates` — an array of `{ at, stage, header, question, labels, descriptions,
  picked, outcome, reason? }`, one entry per `AskUserQuestion` `lib/gates.js` finds in the
  transcript: `stage` is read off `moves` at that point, `question` is the
  question text itself, capped at `QUESTION_LEN` (200) characters, `labels`
  is every option's text in the order `AskUserQuestion` declared them — each
  capped at 120 characters, an empty one kept in place rather than filtered
  out, since dropping it would shift every later index — `descriptions` is
  each option's description text, the same length and order as `labels`,
  capped at `DESCRIPTION_LEN` (200) the same way, an empty slot kept for the
  same reason — and `picked` is the chosen option's label, the same cap as
  `labels`, the text typed when it was Other, and `null` when the question
  was never answered. `question` and `descriptions` are new sibling fields;
  `labels` itself did not change shape, so both of [station.md](station.md)'s
  `gateSummary()` readers of it are untouched. That null is kept rather than clipped to `''`, because
  `gateSummary()` runs one guard over rows from either source, and that
  guard skips a null. An `''` is not the same thing: `answerOf` returns one
  for an empty multi-select too, and both sources count that alike. Clipped,
  an unanswered gate would have read as option one losing here while the
  same gate read from the transcript counted nothing. At most `MAX_GATES`
  (60), oldest dropped. Written only when the session ends cleanly, because
  `hooks/leave.js` runs at `SessionEnd` alone — a session that never reaches
  it carries no `gates` at all. While the transcript is still there, the
  detail page's own replay (`replay.eventsOf`, `lib/detail.js:809`) is still the source for the
  same questions and answers. Once it is gone, [station.md](station.md)'s
  `gateSummary()` reads `labels` back from here instead — that is why they
  are stored: without them the `swapped` card's denominator would quietly
  shrink as transcripts age, with nothing on the page to show it.

  `outcome` and `reason` were added on 2026-11-19 by `gatesFrom`
  (`lib/gates.js`); entries written before then are not migrated, and
  `lib/station.js` and `lib/taskcard.js` read only the keys above, so the
  extra keys change nothing for them. `outcome` is what the answer did:
  `go` for a `Go to …` or `Wrap up …` label, `back` for `Back to …`, `stay`
  for `Stay in …`, `other` for any other listed option — pause, hand off,
  export and review — `typed` when `picked` matches no label, which is the
  user typing their own answer, and `null` when the question was never
  answered. A trailing `(Recommended)` or `(建議)` marker, in half- or
  full-width brackets, is taken off before `picked` is
  compared with the labels, so `Go to Design (Recommended)` is `go`.
  `reason` is `picked` verbatim on a `typed` entry and the picked option's
  description, clipped at `DESCRIPTION_LEN` (200), on a `back` or `stay`
  one, left off when that option has no description, so a `back` or `stay`
  entry may carry none; `go`, `other` and `null` entries carry none. A `back` entry is one whose
  `picked` equals a `Back to …` label; a typed answer that merely begins
  `Back to` is `typed`.

Two more fields come from `task.js down`, not from `hooks/leave.js`, and are
written on every stand-down, whatever stage the task stood at:

- `downAt` — the ISO time string of the stand-down. A task with no `land`
  record ends its last stage there on the task card (`fileClosing` in
  `scripts/record.js`), so writing the card a second time composes the same
  bytes.
- `downReason` — the string `task.js down --session <id> --reason "<字>"` was
  given, verbatim; the card prints it after `停下原因：`. The key is absent
  when `--reason` was not given, and the card then prints `沒寫原因`.

# What a task measured

One field, `measure`, written by `scripts/task.js` and read by nothing in
the plugin yet. It is there so that a later judgement can say whether an
opus implementer, or an opus mockup, paid for itself — the question
a session's dispatch efficacy judgement could not answer without it. It adds keys and changes the meaning of none.

```json
"measure": { "tier": "architectural", "tierFrom": "route",
             "planTasks": { "docs/90-agent/plans/2026-11-19-dispatch-measures-a-measure.md": 3 },
             "files": 7, "filesFrom": "merge" }
```

- `tier` — `spike`, `bounded`, `architectural` or `patrol`, written by
  `task.js start`, `task.js route` and `task.js task` on every task,
  however it began. A rename (`task`) replaces `measure` whole with a fresh
  tier, dropping the old `planTasks`, `files` and `filesFrom`. `task.js adopt`
  copies the source's whole `measure`, those three too, and derives a tier
  only when the source has none. `tierFrom` says where it came from:
  - `class` — a class was said, by `--class` or the profile's
    `class.default`, and `tier` is that class.
  - `todo` — no class was said but the task began with `--todo`, as a
    patrol does; `tier` is `patrol`, a bucket of its own.
  - `route` — neither; the heaviest stage on the route decides. A `plan`
    or `audit` stage makes it `architectural`, a `design` stage
    `bounded`, anything else `spike`.
- `class` itself is not written from `tier`. `dispatchFor`
  (`lib/profile.js:523`, read in `lib/render.js:694`) reads `class` for the implementer's model floor,
  and `architectural` raises it to opus; a derived tier written there would
  move every patrol to opus, which is a change of dispatch rather than a
  measurement. `task.js route` recomputes `tier` when the route changes; a
  new route that is a class's default route sets `class` as before, and
  `tierFrom` becomes `class`.
- `planTasks` — `{ <plan path>: <task count> }`, one key per plan file
  `task.js intends` reads. Keyed by path, so a plan read twice is counted
  once; a design file is not counted.
- `files` — written by `task.js land`. When the land log's merge entry
  carries both `base` and `sha`, it is the number of lines
  `git diff --name-only <base> <sha>` prints, and `filesFrom` is `merge`.
  The merge route needs that entry to be `phase: done` with both `base` and
  `sha`. When it is missing, not done, or `git diff` fails (a `stay`
  normally has no merge entry, so it usually lands here), it is the length of `claims`, and `filesFrom` is `claims`. That one is a lower
  bound: `claims` stops at sixty (`lib/registry.js:63`) and holds no write
  made through Bash.

# Reading it from outside

Every reader here but one filters on `active === true`, and nothing deletes an
entry — `down` and `clear` both deactivate, so a claim put down by mistake can
still be adopted back with its notes intact. The two together mean the registry, with
the shelf ended entries move to (the 架子 section), holds every task the workspace
has ever run — and before this flag no view showed any of them: 53 of 54
entries on this repository the day the flag below was written, 26 of them
carrying a `burn` figure nothing could print.

```
node scripts/task.js show --all
```

The whole directory, newest first by `updated`, one line an entry — the date, the
stage it reached, the summed `burn` and `clock` over its route, then the task. The
sums rather than the per-stage breakdown `show` prints for the entry a session
owns: a breakdown is for reading one task, a total is for comparing two. A stage
sampled once has no distance to report, so a task too short to be sampled twice
shows a dash rather than a zero.

Uncapped, and the flag is why. It was capped at 25, with the `... and N more, not
listed` line copied from `scripts/survey.js` — but 25 is that script's
`DEFAULT_MAX`, the number it prints with no flag, and its own `--all` sets the cap
to `Infinity`. The borrowed half was the wrong half: a flag whose entire meaning
is *every one of them* was truncating the one reader who had typed it, and on this
repository the tail it cut was 30 of 55 entries.

The registry does only grow — `down` and `clear` both deactivate and nothing
deletes — which is the argument for a bound somewhere, and three things already
carry it. The `every entry:` header above is the count for anyone who does not
want to scroll. `show` without the flag still filters on `active`. And a reader
who wants the first N has `head`, which is why there is no `--max N` here to
reinvent it.

The **rows** are what is uncapped. Each row is bounded at 120 characters, and the
two are not the same promise: `--all` means every entry, and it never meant every
character. Uncapping put thirty more rows on screen and that is what exposed the
column with no width of its own — the task is last precisely so the columns
before it stay aligned, which is also what makes it the only one able to push a
row past the terminal. A wrapped row's second line starts at column 0, where it
reads as a row of its own and the date column stops being scannable. Measured
here the day after the 55 above, one entry further on: 32 of 56 rows were over
100 characters and the widest was 189, while the median task ran 68. That
measurement is what moved the bound from 100 to 120: at 100 the task column got
62 characters and the median row lost six of them to a `…`, which is more than
half the listing losing its tail. At 120 it gets 82 and the median survives
whole; the widest still does not, and the `…` still says where.
The whole task is still in the entry's own file, and `show` without the flag
still prints this session's in full.

The bound is on the line rather than on the task because the columns ahead of the
task may yet change width; `entryLine` measures the ones it actually rendered and
gives the task what is left. The 80-column argument that first picked 100 does
not survive the arithmetic — a 100-character row already wraps at 80, so nothing
that was being held was given up by widening it.

The header carries the one number no reader had: how many files were entries by
name and did not parse. `readFile` turns a parse failure into null and every hook
then returns quietly, which is right in a hook — a miss is what a session not
using the plugin looks like, and nearly always is — and leaves a corrupt entry
visible in no view at all. `readAll` counts it on the way past, so the one caller
that is a person asking rather than a hook firing can say so out loud.

`--all` asks the operating system nothing. `active` is what an entry says about
itself, where the `other live sessions` block above it is `lib/live.js` measuring
a process. An entry listed here may have no terminal behind it, and putting that
claim down is what `/fankeel` → **Clear out** is for. Nothing in the registry
deletes, so `show --all` is a month of finished tasks and the only view of them.

# The mode never switches itself off

A session is in fankeel mode exactly when it owns an active task. There is no
separate flag to disagree with, and no way to be in the mode without having said
what you are working on.

Nothing turns it off on a timer or at the end of a session. Claude Code sessions
resume — a resumed or compacted session is the same session — so a hook clearing
the flag at session end would drop you out of the mode behind your back and the
mode would appear to switch itself off at random. Only standing a task down ends
it.

`/clear` is the third case, and it is the one that behaves the other way. It
keeps the process and takes a **new** session id: `<config>/sessions/<pid>.json`
is rewritten, the old id leaves the running set, and the entry it owned is judged
dead by every reader at once while staying `active: true`. Nothing is corrupted
and no collision appears — the task simply stops being read.

`hooks/carry.js` is what says so. It runs on `SessionStart` with `matcher:
"startup|clear|fork|resume"` (on `resume` it only re-asks a gate left open), and on the first prompt of the new session it names the task,
where on its route it got to, its notes and its `next`, with the `adopt` command
already carrying both ids. A cleared session's predecessor is certainly gone; a
forked one might still be running, and it is the liveness check at `carry.js:76`
that keeps the offer from firing over a session that is still there. At
`startup` only an entry stamped by `task.js next --handoff` (lib/registry.js
`handoffOf`) is offered, on every source whether or not its session still runs;
an orphan is never offered at startup.

**Stand the task down before clearing and there is nothing to offer.** An entry
cleared the other way round is put down by `/fankeel` → **Clear out**, which
never takes the task with it.

| continuation | session id | the entry |
|---|---|---|
| `resume` | the same | still read, still yours |
| `compact` | the same | still read, still yours |
| `/clear` | **new** | active, unread, offered back by `hooks/carry.js` |

# When compaction has already cost something

```
context: 1.1M tokens dropped, 308k in play,
--session 302790e6-e652-4cab-af1c-e45d239516cc. Start a fresh session before the
next one. This stage's gate gets a fourth option, hand off: set next with task.js
next --handoff --from-gate, then a new terminal and /fankeel → Adopt.
```

Read from the transcript, which records what every compaction cost:

```json
"compactMetadata": { "trigger": "manual", "preTokens": 479852,
                     "postTokens": 24905, "cumulativeDroppedTokens": 1120198 }
```

Cumulative, so the most recent entry is the whole answer — no counting, and no
need for the window size, which neither the hook payload nor the transcript
carries. One trigger is that a compaction happened at all: one is already proof
the window filled, which is what a percentage would only be a proxy for. The
other is 400k or more in play with nothing dropped yet (`BUSY` in
`lib/context.js`), which prints `context: 452k in play, nothing dropped yet.`
and the same hand-off advice, with no `--session` id.

At `BUSY` and above the line also says when no auto-compact window is set.
Claude Code compacts on its own, mid-turn, once
`CLAUDE_CODE_AUTO_COMPACT_WINDOW` is set — measured 2026-10-12, headless, at
the window less some 30k
([the probe](../reports/2026-10-12-compact-window-probe.md)); Claude Desktop
was not measured. What it does with none set was not measured. One Desktop
session grew from 450k to 629k across sixteen turn ends with nothing compacting
it; its window size, and whether the variable was set there, were not recorded.
`contextLine` in `lib/context.js` takes the hook's own environment as its
third argument, and with no positive number there, in a session that has not
compacted yet, it ends the line with `No auto-compact window is set` and the
variable's name. Whether a variable written under `env` in `settings.json`
reaches a hook process is not measured yet; if it does not, the sentence
appears although a window is set. With a window set, below `BUSY`, or once
something has been dropped, the line is as it was. The fankeel module
(`hooks/compact.ts`) compacts at the profile's `compact.at` at a turn end in a
session where it is enabled: 450k unless a profile says otherwise, never when
it is `off`. A tier a profile file set takes the sentence off the line; the
built-in one does not. How to set a window is in [the guide](../../01-guide/profile.md).

The session id rides the compaction form of this line and only that one. It is disclosed in the `init`
block, which a session sees only while it has no task; once it owns one the block
never repeats it, so the session that most needs it is the one that cannot get
it — after a compaction the id is out of context and every `task.js` call needs
`--session <id>`. The compaction form is already conditional on something having been
dropped, which is exactly that case, so a session that has never compacted still
has the id where it first saw it and pays nothing.

Only the last 512KB of the transcript is read, before every prompt, so a
thirteen-megabyte session costs the same as a fresh one. A compaction older than
that window reads as none — which is the right failure, since it means a great
deal has happened since without another one.

A statusline can show the percentage. What it cannot know is that there is a task
in flight, or that **Adopt** moves it — task, project, claims, stage, route, notes,
`next`, and what the stages have cost in wall-clock — into a fresh session in one
step.

A hand-off on purpose leaves a mark. `task.js next --handoff` (with
`--from-gate` for the stage agent's own line) stamps `handoff` beside `next`;
any later `next` without the flag takes it back, and `adopt` does not carry it.
The same flag records `handoffSha`, the project's `HEAD` at that moment, and
it is taken back with the mark. `adopt` diffs it against the current `HEAD`
and prints `claims changed since handoff <sha8>:` with each claimed path that
moved, or `no claim changed since handoff <sha8>.` — the files the new
session should re-read before trusting its notes.
`task.js show` lists such an entry first, under `handed off`, whether or not
its session still runs, and `hooks/carry.js` — on `startup` as well as `clear`
and `fork` — puts it in front of a new window. Adopting still waits for the
user.

**The cost history is where that list stops being a copy.** `clock` and `waited`
measure the wall, which does not care which session read it, so they go over.
`burn` measures *a session's own context*, and its two slots are sightings of
one: subtract the source's first from the adopting session's latest and the
answer is a distance between two different rulers — negative, and so silently
`null`, or positive and carrying the whole of the new session's baseline. It is
left behind, and a stage adopted mid-flight reports its burn from the adopt
onward.

`clock` goes over as a **distance with a new origin**: `adopt` writes
`[stamp - clockOf(source, stage), stamp]`, so the stage keeps what it cost and
loses the gap between the source falling quiet and somebody picking it up. That
gap is already reported twice — by `updated`, and by the `(last seen 16d ago)`
line — and a third telling would bill a stage for the fortnight nobody was on
it. `gateAt` does not go over at all: it is an interval with one end, and the
next answer in the adopting session would close it against a stamp from another
one. `moves` goes over the way `clock` does, every stamp shifted by the gap
between the source's `updated` and the adopt, so the order and the spacing
survive and the fortnight does not.

The hook writes exactly one registry file: this session's own. It never writes
another session's, and never deletes one.

# One writer at a time

Writing the file is atomic — a sibling, then a rename — but reading it, changing
one field and writing it back is not, and that is what every writer here does.
Five of them are registered in hooks. `inject.js` writes
on every prompt — once for `updated`, and once more for every new path the git
pass records in `seen`, since `lib/dirty.js:193` calls `addSeen` per path and each one
takes the lock — in every session on the machine. That second number is usually
zero after a task's first prompt, because `covers` skips a path already held.
`resume.js` writes twice per answered question (`registry.gateClose`, then
`registry.touch`), `gate.js` once per question
asked, in a process that registered it — the reason above — and `leave.js` once,
at `SessionEnd`, so five writers
contend here, and four in a process that did not.

`touch.js` fires on every edit but writes on almost none of them: it
returns at `hooks/touch.js:42` (`covers(registry.claimsOf(mine), rel)`) when the path is already claimed, which is what
makes a task editing one file two hundred times cost the registry one write. Measured, two processes adding twenty
claims each kept 20 to 24 of the 40, and every one of those writes returned
success.

So a change to one record is taken under `sessions/{session_id}.lock`, a
directory rather than a file, because a holder that dies leaves no open handle
behind. This is what git does with `.git/index.lock`. It is **advisory** —
nothing enforces it, and it works because every writer goes through `update` or
`replace` in `lib/registry.js`, both of which take it. A record edited by hand
defeats it, the way it defeats everything else here.

Going through the module was the rule for a long time and it was not enough.
`writeSession` is in the same module and takes no lock — it is the atomic write
the two above are built on — and nine writes in `scripts/task.js` called it
directly, so `stage`, `task`, `route`, `guard`, `down`, `clear`, `start` and
`adopt` each read the record, changed a field and wrote it back with nothing
holding the file. A claim landing in that window was put back the way it was.
Fixed 2026-08-29; the rule is the entry point, not the file it lives in.

A writer waits up to a second in five-millisecond steps, and a lock older than
five seconds is treated as abandoned and broken. Both numbers are measurements
rather than tastes: the longest legitimate hold is 8.6ms, and no writer reached
the wait cap even with eight processes on one record. A writer that does reach it
gives up rather than writing anyway — a dropped claim comes back on the next edit
to that path, where a clobbered record does not.

# The id the hooks use

Every hook reads `payload.session_id`, and the entry it looks for is that id plus
`.json`. An entry written under any other id is one no hook will ever find — and
every one of them is silent about it, correctly: a miss is what a session that
never used the plugin looks like, which is nearly always what it is.

That cost one session two hours. A background task's output directory carried a
second session id, in the same shape as the real one, and it went into every
`task.js` call while the hooks read the other. No injections, no claims, and a
statusline badge under an id the statusline does not read.

Two things close it, both upstream of the hooks:

| | |
|---|---|
| `scripts/task.js` | `--session` is checked against Claude Code's own `<config>/sessions/<pid>.json`. An id refused is one the scan did not find **while finding others**, and the message lists those with the directory each was opened in. Two results allow: a directory that cannot be read, and a scan that found nobody at all. Neither is evidence, because a refusal must never come from a failed measurement — and a scan that cannot see the session doing the asking has failed, whatever it returned. `lib/live.js:135` (`!ids.has(mySessionId)`) keeps the same rule for the same directory. |
| `hooks/inject.js` | a `/fankeel` prompt is answered with the `init` block: this session's id — the one that hook is itself holding — and the rules for the step before there is a task. It also writes this session's entry as `{ active: true, stage: 'init' }` with no `task`, so a neighbour's `also in progress:` and `task.js show` list a session that has only run `/fankeel`, and the station shows its row as 初始化中; `task.js start` takes that entry over. |

`clear <id>`, `adopt <id>`, `release <id>` and `take <id>` take the other
session's id positionally rather than through `--session`, so a dead neighbour
is still reachable. That is what those four commands are for. `release` writes
only `claims` on that entry — never `active`, `stage`, `notes` or `next` — and
refuses the whole list when one path is not held.

When a script passes `--session`, `rootFor(payload.session)`
(`lib/registry.js:138`) also looks at where that session's file is. If the root
found from the current directory holds none, and exactly one root listed in
`<configDir>/fankeel/roots.json` does, that root is used and the script prints
`registry: <id> lives under <X>, not <cwd root>` (`lib/registry.js:144-150`).
Zero or several holders leave the cwd root as it was. `roots.json` is written at
a station refresh (`rememberRoots`, `lib/station.js:98`, called at
`lib/station.js:1383`), not at the first hook use, so a root the station has
never refreshed is not found.

# 架子

已結束的條目不會被刪，但會被搬走。`node <plugin>/scripts/shelf.js run` 把 `active: false`、有 `ended`、而且 `updated`（沒有就用 `ended`）早於 14 天前的條目，連同 `handoff.dirFor` 推出的 build 目錄，搬到 `<config 目錄>/fankeel/shelf/<根目錄名>-<路徑雜湊>/`；還有留下的條目指向同一個 build 目錄時，那個目錄不搬。搬移是先複製、比對檔案數與位元組數、相符才刪來源。索引在 `<config 目錄>/fankeel/shelf/index.sqlite`，用 `node:sqlite`，只供 `shelf.js find` 查找。

`run` 印一行 `shelf: moved <n> session(s), <n> build dir(s), <n> file(s) → <架子目錄>`；加 `--dry-run` 時是 `shelf: would move <n> session(s), <n> build dir(s) → <架子目錄>`，什麼都不搬。`--days N` 換掉 14 天的門檻。留在原處的（複本比對不合、目的地已經存在，或複製失敗），每筆一行 `  kept, the copy did not match: <路徑>`，結束碼是 1；索引寫不進去時印 `  index not written: <原因>`，搬移照算。`find <詞>` 每筆印 `<id>  <stage>  <task>  <檔案>`，查無時印 `shelf: nothing on the shelf matches <詞>`。`restore <id>` 把條目搬回並印 `shelf: restored <id>`，架上沒有時結束碼 2。

要看整段歷史的讀者呼叫 `readAll(root, { shelf: true })`：station 歷史頁、profile、settingsuggest、`task.js show --all`、`spend`（lib/spend.js 第 120 行）。週報的 `sessionFiles` 也讀架子。`adopt` 在本地找不到條目時，先把它從架上搬回再接手。搬到架上不是刪除，skills/fankeel/SKILL.md 的不變式 4 照舊成立。

# From the fankeel skill, at length

## The registry, field by field

Two things live under `.fankeel/`, and they have different homes — the tree
under **Files it writes** above.

**The registry** is the nearest `.fankeel/sessions/` at or above where Claude Code
was opened, found the way git finds `.git`, stopping below the home directory. If
there is none, it is the directory Claude Code was opened in, and that is where a
new one gets created. One of it, at the level the projects share, so that two
sessions in two projects can see each other.

| `.fankeel/sessions/` sits at | Effect |
|---|---|
| the workspace holding several projects | every session opened in any of them joins one registry, and collisions between them are visible |
| one project | that project only |

Claimed paths are relative to the registry, not to where the session was opened.
If the two differ, the injected block names both — do not guess which one a path
is relative to.

**The docs tree** is checked against its own project; pass it as `--root`:

```
node <plugin>/scripts/docs-check.js --root Waypoint
node <plugin>/scripts/docs-audit.js --root Waypoint
```

Do not copy a tree up to the workspace — it
belongs in the repository whose documents it describes, and it is version
controlled there.

A `claims` entry is **one file path**, recorded whole and relative to the
registry. Nobody types one: `hooks/touch.js` adds a path the first time an edit
lands on it, and `hooks/inject.js` adds, once a prompt, whatever git reports
dirty since the task started — so a `sed`, a `node -e` or a build script is on
the list too. Either way it is what happened rather than what anyone intended. An
edit to `lib/badge.js` claims `lib/badge.js` and not `lib`. Sixty at most.

`project` is the only field anyone declares: which repository, so the docs lookup
knows whose tree applies. Ask for it only when the root holds more than one, and never
ask for a file list — there is nothing to declare and nothing to get wrong.

Sixteen more are written without anyone typing them. Five of those —
`ended`, `model`, `usage`, `spend` and `gates` — arrive once, from
`hooks/leave.js` when the session ends, and
**What ending records** above has their shape; the ten below
are the ones every session carries, and `measure`, which every task
carries too, has its shape under **What a task measured** above. `route` and `class` come from
the class picked at `start`, `configDir` records which config directory this
session runs under, `host` is `CLAUDE_CODE_HOST_SESSION_ID` when it begins
`local_` (written next to `configDir` by `hooks/inject.js` and `task.js`
`start`/`adopt`) and is what a `SendMessage` to this session is addressed to, `version` is the plugin's own `package.json` version, fixed at `start`
or `adopt` and left alone when `task` renames the task, and `burn` is what
each stage cost — two token counts per stage, written by the same prompt hook
that refreshes `updated`. `machine` is that hook's count of machine turns in a
controlled stage — `{n, uuid, dropped, stage}`, the last prompt row it answered
and what it saw then — and nothing else writes it.

`pid` and `account` are written by that same hook's `touch`, and by nothing
else. `pid` is the session's process id, replaced at every touch, and `key` is the
`<pid>.<hash>.key` file name the hook saw beside it (absent when there was none),
replaced with it. `account` is
the account uuid the session first ran under, written once and never replaced:
the station labels a stopped session with it. The station reads both and never
writes either.

`accounts` is the same hook's record of which account the session ran under
over time: `[[<ISO time>, <account uuid>], …]`, one pair appended each time
the touch's lookup names another account than the last pair, the ten newest
kept. The lookup takes `CLAUDE_CODE_ACCOUNT_UUID` first (Claude Desktop sets
it), then the Desktop store, then the config dir's `.claude.json`
(`lib/live.js` `currentAccount`). Each 5h/7d reading in
`.fankeel/build/limits/<session>.jsonl` carries the same account as
`account` (`hooks/pane.ts` `rowAccount`), left out when it cannot be read; no
`login` is written beside it (entry-7 removed it, nothing read it).

`land` is `{integration, push, at}`, written once by `task.js land` when the
integration is chosen — `push` is absent unless `--push` or `--no-push` said
so.

`floor` is the class said on `start`'s own command line, and only that — a
profile default or a `--route` sets none. `task.js route` refuses a route that
drops any stage of that class's route; adding stages is still free. `adopt`
copies it and `task` leaves it.

`clock` is those same two slots with a wall-clock reading in place of the token
count — epoch milliseconds, which `task.js` renders as minutes — and `waited` is
how much of that the user spent at a gate. It is written only in a process that
started after the manifest carried `hooks/gate.js`;
**What a stage cost** above has why, and the run.

`moves` is the order those stages came in: one `[stage, at, used]` for each
change of stage, so a verify that went back to build and returned reads as two
visits. Sixty at most, oldest dropped. When each part is stamped, why `burn`
records nothing for a stage that ends in a gate while `clock` does, and what
measures the wait, are under **What a stage cost** above.

A seventeenth and eighteenth, `gateAt` and `inflight`, are transient and
deliberately not below: `gateAt` exists only between a question going out and
its answer arriving — a record that lacks it when the answer arrives is what the
`gate:` line under **While the mode is on** reports — and `inflight` only while a
stage agent runs.

```json
{
  "task": "rework the 7d deviation colour ramp",
  "project": "Waypoint",
  "claims": ["Waypoint/statusline.ps1", "Waypoint/statusline.sh"],
  "route": ["survey", "design", "build", "verify", "land"],
  "class": "bounded",
  "configDir": "C:\\Users\\you\\.claude",
  "stage": "build",
  "active": true,
  "burn": { "survey": [120000, 342000] },
  "clock": { "survey": [1756659679797, 1756660399797] },
  "measure": { "tier": "bounded", "tierFrom": "class",
               "planTasks": { "docs/90-agent/plans/2026-08-21-deviation-ramp.md": 2 } },
  "notes": ["ANSI 256 has no true mid green; the 46→83→120 run is the only clean path"],
  "next": "wire the badge word into TokenBar",
  "guard": "ask",
  "started": "2026-08-21T15:00:00.000Z",
  "updated": "2026-08-21T16:30:00.000Z"
}
```

## Task memory, at length

Write a note with `task.js note "..."` when a dead end is reached or a decision is
made that would otherwise have to be rediscovered. One line, no preamble. Set
`task.js next "..."` before pausing, and whenever what comes next stops being
obvious.

A TODO the user asks for in a controlled stage is handled that turn. Dispatch
one `fankeel:fankeel-reader` with the user's words, to run
`node <plugin>/scripts/todo.js list` and grep the repository for what they
describe, returning `duplicate <id>`, `exists <path:line>` or `new`. A
duplicate or an existing feature goes back to the user as that one line. On
`new`, dispatch one `fankeel:fankeel-implementer`, without a worktree, with
the user's words and `session <id>`: it runs `node <plugin>/scripts/todo.js
new` with a body that says where it came from, then `## 要做的`, `## 驗收` (`run:`, `measure:` or `user:`) and `## 不算完成`, which `todo.js new` lints (title `對象｜狀態`, description `現在：… 缺什麼：… 不補會怎樣：…`, per [reference/todo.md](todo.md)), runs `todo-check.js`, writes a
commit file — the entry's path, a blank line, the message — and returns
`commit <file>`. Run `node <plugin>/scripts/commit.js <file>` yourself, in the
entry's repo:
`commit -o` takes only that path, so whatever the stage agent has staged
stays where it was. If the implementer reports its `todo.js` refused, do not
run it in its place; give the user the exact `!` line.

The TODO may also be a hand-written `TODO.md`; the headings an entry sits under
are `## Ready`, `## Needs a decision`, `## Blocked` and `## Watch`.

## While the mode is on

On a typed prompt the hook injects the task, its notes, the other live sessions,
the current stage's rules and the shape its report takes. On a machine turn (a
subagent hand-back or a background notification not answered before) it injects
only the stage's rules and the shape, short. A second hook
sends the stage and its rules back after every answered question, because that is
the other half of how this pipeline moves and no prompt is typed there. Follow
them; they are not advisory.

In a stage `stage.agents` hands to a stage agent, a prompt that is a subagent
hand-back or a background task notification gets a shorter block: the
controller rules that turn can act on, without `TODO wanted`, the dispatch
rule, the stage move, the answer relay or the neighbour lines (`renderMachine`,
`lib/render.js`). The full block comes back on the next typed prompt, on a
hand-back already answered once, at a change of stage, after a compaction and
on every tenth machine turn in a row (`machineState`, `lib/context.js`).

That block is long on purpose and will get longer. Input is cheap and output is
not — every word of instruction that buys a shorter, better-shaped answer is a
word the user does not have to read. The only limit worth keeping is whether it
still gets read to the end.

`[FANKEEL:CLASH]` means another live session has edited a file this task has also
edited. Say so before editing that file again, name the other task, and let the
user decide. Do not silently proceed.

Nothing has to be declared when the work reaches a new file. `hooks/touch.js`
claims it as the edit lands; a write that no hook matches — a shell `sed`, a
`node -e`, a build script — is picked up from git on the next prompt instead. The
injected block shows the newest 5 claims on the `touched:` line plus `… N total`,
and the first 5 plus the total on the `seen:` line; paths under `.fankeel/` are not
shown (display only, the registry keeps them; `lib/render.js:52`, `capPaths`). The
stage-agent and subagent brief still lists every touched path. There is no command
to run and nothing to keep up to date.

A session whose terminal is gone stops appearing under `also in progress:`,
because liveness is read from Claude Code's own session directory and checked
against the process behind the pid. Nothing announces the disappearance and
nothing needs to. When that directory cannot be read every entry is shown
instead, so a line carrying `(last seen 16d ago)` is an age note and not a
verdict — `/fankeel` → **Clear out** is how a record gets put down, and only on
the user's say-so.

A `context:` line means this session is busy or has already lost work to
compaction, and says which. It rides both blocks now, the one before a prompt
and the one after an answered question — because the gate itself is an
`AskUserQuestion`, and a session doing nothing but answer it would otherwise
never see the line at all. Pass it on rather than ignoring it: the statusline
shows a percentage, but only this knows there is a task in flight, and that
this stage's gate should offer a fourth option — hand off — that runs `task.js next --handoff --from-gate`,
then a new terminal and `/fankeel` → **Adopt** carries it — task, project,
claims, stage, route, notes, `next` and what the stages have cost in
wall-clock — into a fresh session in one step. Not `burn`: that measures a
session's own context, and the session is the thing changing. Say it once when
the line first appears, and again when its wording hardens. Repeating it every
turn is nagging, and nagging gets ignored exactly when it stops being nagging.

Claude Code 2.1.314 (observed 2026-11-02) compacts a 200K+ conversation by itself once idle past the cache expiry (`/config` → Idle compaction), so a `compact.at` of 350000 or more waits its turn, and an account without 1M never reaches it before the host does. Not re-measured on CLI 2.1.332 (2026-11-30): it needs a Desktop conversation past 200K left idle beyond the cache expiry, which `claude -p` cannot stand in for.

A `gate:` line, in the block that comes back after an answered question, means
the record carried no `gateAt` when the answer arrived: `hooks/gate.js` did not
run before the question went out, so `waited` will stay empty for as long as
this process lives. A process older than the manifest entry never runs
`gate.js` (see **What a stage cost** above) — and nothing but this line can
tell, because an empty `waited` reads exactly like a stage that opened no
gate. Say it once, with what fixes it: a new terminal, and `/fankeel` →
**Adopt**. The line comes back at every answer until then; repeating it does
not.

## The statusline badge, from task.js

`start`, `task`, `stage`, `route`, `guard`, `adopt` and `down` also set this
session's statusline badge, so it is there on the turn the change happened. The
hook keeps it current from then on.

`clear` is the one that does not. It takes the badge down on the session being
cleared and never touches this one, so a `clash` it resolves stays on this
statusline until the next prompt. Say so rather than promising it has gone.

## What orient reports

`orient.js` reports where the registry is or would be, then the project or projects it
found — each with its git branch, how dirty it is, and how many files — and, for
a single project, the directories inside it with their file counts, and a `todo:`
block — the Ready count, Needs a decision's newest few by last edit, every
Blocked timing, due ones first, and every Watch timing, stale ones first. It also prints a
`worktrees:` line — how many worktrees sit idle, how many `residue.js --sweep` could
clear, and `— 超過 worktree.limit <n>` when the idle count passes the limit — or
`worktrees: not read — …` when the sweep could not run; the line is left out when
nothing is idle or clearable. It reads this with a dry-run sweep, so it still writes nothing.

A TODO id that another live session linked with `task.js start --todo` (or a handed-off entry waiting for pickup) is marked `— 在做 <id8>` (`交棒 <id8>` for a handoff) in the `todo:` block; the `Ready` line then reads `Ready N — H 在做（別的 session），F 可拿`, a held Needs a decision is not offered, and the `patrol:`/`start:` lines count only unheld ids. Liveness that cannot be measured marks nothing. `task.js start --todo` prints a `refused:` line naming every held id and starts nothing; `--force` starts them anyway. There is no lock: two patrols starting at the same instant can both pass the check, a race accepted.

## The survey scanner, at length

**Before the terms, the tree.** `orient` has already listed the directories, the
map says what each of them is for where the project has written that down, and
`survey.js --tree` gives every one of them with its size. Those are the inputs
before the first term is typed, and what decides whether this is one scan here or
three readers with a lens each. Scope and dispatch go out in the **same
response**, saying how many readers and on which model. Neither waits on an
answer; a scope announced in one round and acted on in the next has spent a round
on nothing.

`survey` carries a scanner rather than an instruction to search. The injected
rule names the script as `<plugin>/scripts/survey.js`, and one line above the
rules the block says what `<plugin>` resolves to — stated once rather than spelled
out in every rule that names a script. Run it with the terms you would have
searched for, and quote what came back:

```
node <plugin>/scripts/survey.js badge colour ramp
node <plugin>/scripts/survey.js --root Waypoint badge     # one project of several
```

Pass `--root` whenever the registry covers more than one project and the terms
concern one of them. Without it the scan is the whole workspace, and the answer
comes back buried in projects nobody asked about.

It reads the working tree on every run, so there is no index to go stale. Inside
a repository it uses `git ls-files`; anywhere else it walks the directory,
skipping dot-directories, dependencies, build output and binary documents. A tree
holding a mix of both — which is what a workspace usually is — gets the better
source per subtree.

**The report says which source it used. Repeat that.** A walk only knows a fixed
skip list where git knows the project's own ignore rules, so the two do not cover
the same ground, and a coverage claim that hides the difference is worth less than
no claim. It reports files whose name matches, the declarations it can see —
JavaScript, TypeScript, Vue and Svelte, PowerShell, Python, shell, Go, Rust,
C#/Java/Kotlin/Swift, Ruby, and CSS classes, custom properties and mixins — and
markdown headings. Anything else is matched on filename alone, so say so rather
than reporting a clean sweep.

Declarations whose **name** carries the term are listed before ones that only
share a path with it; when both kinds appear, the heading says how many of each.
The list is capped, so on a large repository the tail is cut — if the count is
far above the cap, say so rather than treating what you see as the whole answer.

[Back to the index](../../README.md) · [Back to the front page](../../../README.md)
