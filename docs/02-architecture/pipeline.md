---
status: current
last_verified: 2026-11-13
source_of_truth: lib/stages.js, lib/render.js, lib/profile.js, skills/fankeel-survey/SKILL.md, skills/fankeel-design/SKILL.md, skills/fankeel-design/mockup.md, skills/fankeel-plan/SKILL.md, skills/fankeel-build/SKILL.md, skills/fankeel-verify/SKILL.md, skills/fankeel-audit/SKILL.md, skills/fankeel-land/SKILL.md, scripts/residue.js, hooks/carry.js, scripts/orient.js
---

# The pipeline

What `/fankeel` does, the seven stages, how a route through them is chosen for
one task rather than picked from a menu, and the steps inside each stage.

# Use

```
/fankeel
```

It lists what every live session in this repository is working on and asks what
you want to do — carry on, start a task, adopt one, stand it down, or clear out
entries whose terminal is long gone.

Before it asks anything it looks. Opening with "give me a task" and nothing on
screen is answerable in a repository you just opened and useless in a directory
holding five projects, where the honest reply is another question and the
exchange costs two turns before any work starts. So `/fankeel` runs a scanner
first:

```
$ node <plugin>/scripts/orient.js

fankeel orient — F:\workspace

registry: none at or above here. Starting a task creates one at F:\workspace.

5 under it:
  Waypoint  git feat/task-board, 1 untracked  463 files  today
  KB        git main, 1 untracked             910 files  3d ago
  TypeDesk  git main, clean                   370 files  1mo ago
  notebin   git main, clean                    97 files  1mo ago
  Roster    no git                             77 files
```

Most recently committed first, with the age on every row so the order is
explicable rather than merely different. In a directory of five, the one touched
this morning is almost always the one being asked about.

The skill asks with `AskUserQuestion` rather than in prose — which project and
what the task is, in one call with the options already on screen. Where the root
has a TODO folder (`docs/90-agent/todo`) or a hand-written `TODO.md`, that is where the task options come from, and its headings do
the clustering: `## Ready` is built by the patrol, on `survey,plan,build,verify,land`,
`## Needs a decision` as the newest few by last edit, one task each, the rest
through Other, and `## Blocked` and `## Watch` walked by the patrol, always the last option. A root
without one is where guessing from the recent commits belongs.
Making someone retype a row of a listing they can see is the same waste as asking
with nothing on screen at all.

Name a place and it goes there instead, breaking that one down a level so what it
is made of is on screen too:

```
$ node <plugin>/scripts/orient.js Waypoint

named:
  Waypoint  git feat/task-board, 1 untracked  463 files

inside it:
  Waypoint/api/     134 files
  Waypoint/e2e/      93 files
  Waypoint/web/     199 files
  ...
  (and 12 files loose at the top)
```

For a single project it also says which of `CLAUDE.md`, `AGENTS.md`, `README.md`,
`TODO.md` and `CONTRIBUTING.md` are there — and says so plainly when none are —
and prints a `todo:` block (Ready, Needs a decision, Blocked, Watch) and the last five
commits, because work in progress is not visible in a listing of directories.

It writes nothing. Orientation that changes what it is describing is not
orientation.

Every change to a registry entry goes through one script rather than being
hand-written — `task.js start`, `task`, `stage`, `route`, `note`, `next`, `guard`, `down`,
`adopt`, `take`, `clear`, `release`, `land`, `intends`. It creates `.fankeel/.gitignore` with the directory, enforces the caps
and refuses rather than guessing. It was the last operation without a script, and
it failed the way unsupported steps fail — quietly, leaving no registry at all,
with the missing badge as the only symptom.

It also sets the badge itself on `start`, `task`, `stage`, `route`, `guard`
and `adopt`, and clears it on `down` (`hideBadge`, `scripts/task.js:1376`).
The hook runs *before* a prompt, so a badge left to it alone appears only when the
user types again — and for that whole gap, turning the mode on is indistinguishable
from failing to turn it on.

Starting a task does not then stop to ask whether to begin. The entry goes in at the
first stage on the route, `survey` unless `--route` said otherwise, and taking
stock is what `survey` is for, so it happens in the same turn — otherwise the
badge reads `[FANKEEL:SURVEY]` at the exact moment nothing has been surveyed.

Starting a task puts this session in fankeel mode. From then on every prompt
carries the task, what has been tried, the other live sessions, and the rules for
the stage you are in:

```
FANKEEL ACTIVE — rework the 7d deviation colour ramp @ build  (4 of 7)
route: survey → design → plan → [build] → verify → audit → land
class: architectural — a new subsystem, or a change to an interface something else depends on.
project: Waypoint
touched: statusline.ps1, statusline.sh, preview.ps1
next: wire the badge word into TokenBar

so far:
  - ANSI 256 has no true mid green; 46 to 83 to 120 is the only clean run
  - decided 12h for stale, not 24h - survives a night, not a forgotten window

also in progress:
  - retune the 5h ramp @ design  (touched: statusline.ps1)  << overlaps: statusline.ps1 — tell the user before editing these again, name this task, let them decide
  - triage the colour issues @ survey  (touched: README.md)  (last seen 16d ago)

<plugin> = C:/Users/you/.claude/plugins/cache/fankeel/fankeel/0.31.0
stage rules:
  - Never end a stage silently or in prose: AskUserQuestion, 3 at least, never dropping the pause. Header: `This→Next`, `→Next` past 12 columns; stem `This -> Next | project : task，<決定>？`, initial capital. Option one is the approval: `Go to Verify` or `Wrap up — 收工`; mark it `(Recommended)`, never moved. Option two names the open decision, or none — never unfinished work. Label: `Stay in This`.
  - Background belongs in the option descriptions, consequence first; stem is one line.
  - Say what you actually did (a failed test, a thing you could not check) and a dispatch before it goes: how many, which model. If rule and shape clash, the constraint wins and the shape stays.
  - Write CJK characters directly in tool input. Name a code concept in code — `overdue`, not a translation of it.
  - Do not stop where the happy path works and the rest is "later": one TODO entry at the detail, as is a new ask that neither blocks nor belongs; ambiguous, ask.
  - From a plan: `node <plugin>/scripts/ledger.js --plan <f> show` and `task.js intends <f>` first; never redo a task it lists complete. One fankeel-reviewer per task or fix, then `complete <n>`/`fix`.
  - Decide, record `Ruling:`. Stop where git cannot revert: irreversible, security, out-of-workspace, every path a guess.
  - Every changed line traces to the ask. Follow local patterns; do not improve adjacent code. Remove what your own change orphaned.
  - A new document is the last resort: use an existing page, or write a generator if derivable.
  - Read the fankeel-build skill on entry: worktree consent, brief file, reviewer template, fix rows, five rounds, commit shape. At close: suite, then docs-check.
  - Output: one line per file, then the question. Under 80 words.

output shape:
  - path +12/-3 — what changed
  - path (new) — what it is

  done: <n> of <m> — ledger or file table
  docs-check: clean, or <n> fixed and <n> left
  task-check: pass, red, or none
  listed: list and 起點就紅 lines, or none
  deferred: <heading> — <TODO entry, or omit this line>
  then AskUserQuestion
```

The rules are restated in full every turn rather than pointed at. A pointer is
only as strong as the salience of what it points at, and what it points at recedes
by thousands of tokens a turn. Only the current stage's rules are sent, never all
seven stages', which is what keeps a per-turn restatement affordable — about 700
tokens. Rounded on purpose. Nothing prints that block's length, and three
readings of it here came back with three different character counts, so a
figure precise to the character is one nobody reproduces and everybody trusts.

It grows when growing it is worth something, because the two sides of that trade
are not priced the same. This block is read once a turn by the model and never by
the user; the answer it shapes is read by the user every time. The only limit
worth keeping is whether the block still gets read to the end — past that point a
preamble is skimmed, and skimmed rules are no rules.

Every stage's last rule is the shape of its output, and they are all the same
shape: what the stage produced, then the question. What differs is the form and
how much room it gets — 120 words for a survey, 200 for a design, 80 for a build,
one line per finding for an audit, a seven-line skeleton for a land. A number can be
missed; a direction cannot be, and *in the fewest words that let someone say yes
or no* let a design stage run to nine hundred.

Picking the first option *is* the approval, which is why the rule says the option
has to name what it approves. "Build it" is a stage; "build this approach —
due-rules.js first, then the four pages" is a decision someone can make. It
matters most after `design`, where the product is a proposal and the gate is the
only place it gets accepted.

The first rule names the tool, and that is the point of it. It used to say *end
every step by asking what comes next*, and a real design stage duly ended with
three numbered options in a paragraph — which is asking, and is also the failure:
the options were on screen and the reader still had to type one back. Naming
`AskUserQuestion` in the skill file was not enough, because a skill file is read
once at session start and this rides every prompt.

# The answer is not a prompt

That last claim had a hole in it, and a real session found it. *Every prompt*
means every prompt somebody types. An answer to an AskUserQuestion comes back as
a tool result, and `UserPromptSubmit` does not fire for a tool result — so a
session driven the way this pipeline asks to be driven is the one session where
the block never returns. One run spent 511 transcript entries and forty-four
minutes on a single injection.

The stage that broke was the one where another skill's output contract — *End
with the only metric that matters: `net: -<N> lines possible.`* — was loaded
twelve entries before generation, competing with rules five hundred entries
behind it. It ended in prose with no question at all, and the user had to type
`CONTINUE` to get the pipeline moving again. The turn after that had the block
back, and gated properly. Eleven of the twelve stages in that session ended in an
AskUserQuestion; the twelfth is the one that had a competing contract nearer to
hand than its own rules.

So there is a second hook. The `PostToolUse` entry matched to `AskUserQuestion`
(`hooks/resume.js`) sends a short form back the moment an answer lands; the other
`PostToolUse` entries exist for other jobs:

```
FANKEEL ACTIVE — rework the 7d deviation colour ramp @ build  (4 of 7)
route: survey → design → plan → [build] → verify → audit → land
class: architectural — a new subsystem, or a change to an interface something else depends on.

<plugin> = C:/Users/you/.claude/plugins/cache/fankeel/fankeel/0.31.0
stage rules:
  - Never end a stage silently or in prose: AskUserQuestion, 3 at least, never dropping the pause. Header: `This→Next`, `→Next` past 12 columns; stem `This -> Next | project : task，<決定>？`, initial capital. Option one is the approval: `Go to Verify` or `Wrap up — 收工`; mark it `(Recommended)`, never moved. Option two names the open decision, or none — never unfinished work. Label: `Stay in This`.
  - Background belongs in the option descriptions, consequence first; stem is one line.
  - Say what you actually did (a failed test, a thing you could not check) and a dispatch before it goes: how many, which model. If rule and shape clash, the constraint wins and the shape stays.
  - Write CJK characters directly in tool input. Name a code concept in code — `overdue`, not a translation of it.
  - Do not stop where the happy path works and the rest is "later": one TODO entry at the detail, as is a new ask that neither blocks nor belongs; ambiguous, ask.
  - From a plan: `node <plugin>/scripts/ledger.js --plan <f> show` and `task.js intends <f>` first; never redo a task it lists complete. One fankeel-reviewer per task or fix, then `complete <n>`/`fix`.
  - Decide, record `Ruling:`. Stop where git cannot revert: irreversible, security, out-of-workspace, every path a guess.
  - Every changed line traces to the ask. Follow local patterns; do not improve adjacent code. Remove what your own change orphaned.
  - A new document is the last resort: use an existing page, or write a generator if derivable.
  - Read the fankeel-build skill on entry: worktree consent, brief file, reviewer template, fix rows, five rounds, commit shape. At close: suite, then docs-check.
  - Output: one line per file, then the question. Under 80 words.

output shape:
  - path +12/-3 — what changed
  - path (new) — what it is

  done: <n> of <m> — ledger or file table
  docs-check: clean, or <n> fixed and <n> left
  task-check: pass, red, or none
  listed: list and 起點就紅 lines, or none
  deferred: <heading> — <TODO entry, or omit this line>
  then AskUserQuestion
```

Where the task is, the rules for the stage, the shape — about 2,230 characters
for the block above, roughly 600 tokens, and 2,200 to 2,393 across the three
classes with no `profile:` line, 2,325 to 2,557 with one — plus one `gate:`
line of 226 characters, past the band, in the one case where the record
carries no `gateAt` at the answer, which [registry.md](../90-agent/reference/registry.md) explains.
Measured 2026-09-11 against the entry shown above, whose task line is the 35
characters the whole band slides with. A shorter one moves every figure here,
so `tests/resume.test.js` measures that same 35-character line and no other:
a page quoting numbers its own worked example cannot produce is the defect,
not a rounding question.

These used to be rounded on purpose, and the reasoning was that an exact count
would be right until the next clause landed and then wrong with nothing to say
so. That is exactly how three of the seven figures in this paragraph went
stale at once on 2026-09-10 — nothing was there to redden. `node --test
tests/resume.test.js` is what closes it. It prints every class, stage and
profile combination on each run — `tests/resume.test.js:327`, `t.diagnostic(cls + '@' + stage` —
and its own assertion holds the worst of them, `bounded@land` with a
profile line at 2,557 (`bounded@design` with one tops out at 2,531), under 2,600
characters at the same 59-character
reference root: `tests/resume.test.js:331`, `assert.ok(worst < 2880`. The 43
characters of headroom are about two more profile keys.

`tests/render.test.js` caps a narrower thing, the seven stage preambles alone,
under one cap for every stage, `BLOCK_CAP` in `lib/render.js`.
It is the sum of three parts in UTF-8 bytes at the 59-character reference root:
`HEADER_CAP` 360, `ALWAYS_CAP` 880 and `STAGE_CAP` 1750, 2,990 bytes in all,
asserted by `tests/render.test.js` and `tests/inject-caps.test.js`. A wider
one, the whole worst-case block those preambles sit inside, five notes, a
second session, a compacted transcript, none of which a resume answer ever
carries, is capped separately under 3,100 in the same file:
`tests/render.test.js:598`, `assert.ok(got.worst < 3500`. The
range is `renderResume` measured against the same reference plugin root
`tests/reference-size.js` now defines for both files, and **each class over its
own route** — a `bounded` task never reaches `audit`, so pairing every class
with every stage measures blocks that cannot exist and reports a wider range
than the pipeline has. Deliberately not the full block: the
touched list, the notes and the other live sessions cannot have moved between a question
going out and its answer coming back, they are already in the context a few
thousand tokens up, and a stage runs through several questions. Repeating them
each time leaves a pile of copies disagreeing about which stage this is.

The cost is not what it looks like. The whole conversation is sent on every model
call whether or not anything is injected, and a prompt cache is a prefix — text
appended at the end never invalidates it. A real turn in that session billed
`cache_read 243,455` against `cache_creation 788`: the history at a tenth of the
price, and only the new tail written. Twelve answers at ~500 tokens is about
6,000 tokens of cache write across a whole session, which buys back the one
thing this plugin exists to hold.

The other way to close it was a `Stop` hook returning `decision: block` when a
turn ends without a question. That is a harder gate and it was not taken: it
costs a whole extra model turn every time it fires, which is output rather than
input and therefore the expensive half; it loops if the hook forgets to check
`stop_hook_active`; and it blocks the legitimate case where somebody asks a
plain question mid-task and gets a plain answer.

A narrower `Stop` hook now exists (`hooks/stop.js`, `lib/stop.js`): it refuses only a turn that ends with the stage open and nothing pending to wake the session. It refuses once per turn: the second try goes through on `stop_hook_active`. Before that check it also refuses once when the session's `next` reads `等 <id8>` for a live neighbour and no `waitingFor` is set, with the `wait.js --for` line to run in the background (`neighbourWait` in `lib/stop.js`). In a handover (the user has not spoken since) it ignores `stop_hook_active`. It blocks up to three times at one stage and HEAD, then records a stuck and lets the stop through.
The phone hold is separate. With a phone attached, the hook waits up to the profile's `phone.hold` seconds (default 1800) for a phone message. It then blocks with the message as the next instruction. That wait ignores `stop_hook_active`.

# Stages, and the route through them

| Stage | Produces |
|---|---|
| `survey` | a statement of what already exists |
| `design` | an approach someone agreed to |
| `plan` | a decomposition someone with no context could execute |
| `build` | the change itself |
| `verify` | evidence, not confidence |
| `audit` | a list of what is no longer true |
| `land` | a repository no dirtier than you found it |

That column is what a stage is graded on, which is not the same question as what
it has you do. The second question is answered stage by stage in
[Inside each stage](#inside-each-stage) below, and walked through on one real task in
[design.md](../01-guide/design.md).

Drawn once on a single page, the whole route is below: which script each stage calls, and what it reads or writes. A script marked `(?)` is placed by inference, not by a call site the stage's own skill names.

<!-- flow:hand -->
```mermaid
flowchart TB
  U([/fankeel]) --> INIT
  subgraph INIT["進場 init"]
    i1["orient.js — 盤點專案、目錄、TODO"]
    i2["task.js start — 寫 registry，定 class 與 route"]
    i3["onboard.js — 有 onboard: 才跑；docs 樹、CLAUDE.md 是否就緒"]
  end
  INIT --> S
  subgraph S["① survey — 已經有什麼"]
    s1["map.js — 寫 .fankeel/map.md：各目錄用途"]
    s2["survey.js 詞 — 掃檔名、宣告、markdown 標題"]
    s3["todo.js list、layout.js — 相關 TODO、目錄結構"]
    s4["task.js route — 依 class 調整路線"]
  end
  S -->|gate| D
  subgraph D["② design — 同意的做法"]
    d1["render.js、tune.js — 前端才有：mockup 截圖、逐塊微調"]
    d2["board.js check (?) — 交出前檢查 .board"]
  end
  D -->|gate| P
  subgraph P["③ plan — 無脈絡也能執行的拆解"]
    p1["ledger.js --plan — 檢查每項需求都有 task 覆蓋"]
    p2["task.js intends — 預告會碰哪些檔"]
  end
  P -->|gate| B
  subgraph B["④ build — 改動本身"]
    b1["ledger.js groups/ready/complete — 帳本：哪些可並行、做到哪"]
    b2["commit.js — 每個 task 一個 commit"]
    b3["review-check.js (?)、lenses.js — 逐 task 審查"]
    b4["suite.js、docs-check.js — gate 前：全套測試、文件引用"]
  end
  B -->|gate| V
  subgraph V["⑤ verify — 證據，不是信心"]
    v1["ledger.js ranges — 每列需求派一個 verifier"]
    v3["verify-map.js --range — 改了的程式對到哪些測試"]
    v4["security-local.js --range — 本地安全掃描"]
    v5["suite.js、docs-check.js — 全套測試；這次改動讓哪些文件變假"]
  end
  V -->|gate| A
  subgraph A["⑥ audit — 什麼不再為真"]
    a1["docs-check.js、residue.js — 死連結、殘留檔"]
    a2["memory-check.js、input-check.js — 記憶、每回合讀入量"]
    a3["docs-audit.js — 約兩週一次：drift、已落地的 plan、索引"]
    a4["knip、deptry — 沒用到的程式與相依"]
  end
  A -->|gate| L
  subgraph L["⑦ land — 不比你來時更髒"]
    l1["suite.js — 合併前後各一次"]
    l2["todo-check.js、version.js、archive.js — TODO 仍真、版號、封存 plan"]
    l3["map.js — 重寫地圖"]
    l4["land.js merge/clean — 合併、清 worktree"]
    l5["record.js、conversation.js — 紀錄、retro bundle"]
  end
  L --> E([task.js land → 收工])
```
<!-- /flow -->

The hooks do not belong to one stage. They fire on Claude Code's own events, in the order `.claude-plugin/plugin.json` registers them, around every stage above. The diagram is drawn by `lib/flows.js` from that file and written here by `node scripts/flows.js gen docs/02-architecture/pipeline.md`; `scripts/docs-audit.js` reports it once it no longer matches.

<!-- flow:hooks -->
```mermaid
%% flow:hooks
flowchart TB
  subgraph SessionStart["SessionStart"]
    SessionStart_0["carry.js<br/>startup · clear · fork · resume"]
  end
  subgraph UserPromptSubmit["UserPromptSubmit"]
    UserPromptSubmit_0["inject.js"]
  end
  subgraph PostToolUse["PostToolUse"]
    PostToolUse_0["resume.js<br/>AskUserQuestion"]
    PostToolUse_0 --> PostToolUse_1["touch.js<br/>Edit · Write · NotebookEdit"]
    PostToolUse_1 --> PostToolUse_2["gate-write.js<br/>Write · Edit"]
    PostToolUse_2 --> PostToolUse_3["budget.js"]
  end
  subgraph SubagentStart["SubagentStart"]
    SubagentStart_0["brief.js"]
    SubagentStart_0 --> SubagentStart_1["agent-end.js"]
  end
  subgraph SubagentStop["SubagentStop"]
    SubagentStop_0["agent-end.js"]
  end
  subgraph Stop["Stop"]
    Stop_0["stop.js"]
  end
  subgraph StopFailure["StopFailure"]
    StopFailure_0["stop-failure.js"]
  end
  subgraph PreToolUse["PreToolUse"]
    PreToolUse_0["guard.js<br/>Edit · Write · NotebookEdit"]
    PreToolUse_0 --> PreToolUse_1["gate.js<br/>AskUserQuestion"]
    PreToolUse_1 --> PreToolUse_2["guard.js<br/>Bash · PowerShell"]
    PreToolUse_2 --> PreToolUse_3["guard.js<br/>Agent · Task"]
    PreToolUse_3 --> PreToolUse_4["title.js<br/>Agent · Task"]
    PreToolUse_4 --> PreToolUse_5["dispatch-gate.js<br/>Agent · Task"]
    PreToolUse_5 --> PreToolUse_6["relay-cap.js<br/>SendMessage · mcp__ccd_session_mgmt__send_message"]
    PreToolUse_6 --> PreToolUse_7["wake-gate.js<br/>SendMessage · mcp__ccd_session_mgmt__send_message"]
    PreToolUse_7 --> PreToolUse_8["wrap-up.js<br/>mcp__ccd_turn__wrap_up"]
    PreToolUse_8 --> PreToolUse_9["budget.js"]
  end
  subgraph PermissionRequest["PermissionRequest"]
    PermissionRequest_0["away-deny.js"]
  end
  subgraph SessionEnd["SessionEnd"]
    SessionEnd_0["leave.js"]
  end
```
<!-- /flow -->

### Another plugin's process skill, for the same stage

While a task is active, the `fankeel-<stage>` skill is the procedure for that
step. Where another installed plugin ships a process skill for the same
step, it is set aside — named the first time it is, not silently.
`scripts/orient.js`'s `OVERLAPS` is the source of truth for which skills
these are; it also prints an `overlap:` line naming whichever of them the
config directory's own `plugins/installed_plugins.json` actually has
installed.

| plugin | skill | stage |
|---|---|---|
| superpowers | `brainstorming` | design |
| superpowers | `writing-plans` | plan |
| superpowers | `executing-plans` | build |
| superpowers | `subagent-driven-development` | build |
| superpowers | `verification-before-completion` | verify |
| superpowers | `finishing-a-development-branch` | land |

### Three classes, three routes

Assembling a route by hand is a decision made silently. A class is the same
decision made out loud, which is what lets somebody disagree with it before four
stages of work hang off it.

| Class | Route | What it means |
|---|---|---|
| `spike` | `survey,build` | a feasibility question whose output is an answer. Anything built is labelled throwaway |
| `bounded` | `survey,design,build,verify,land` | a scoped change to a flow already in this repository. Design happens in chat: no spec or plan file — only a handoff |
| `architectural` | all seven | a new subsystem, or a change to an interface something else depends on |

The same three routes, drawn from `CLASSES` and `FULL_ROUTE` in `lib/stages.js`:

<!-- flow:route -->
```mermaid
%% flow:route
flowchart LR
  subgraph spike["spike"]
    spike_survey["survey"]
    spike_survey --> spike_build["build"]
  end
  subgraph bounded["bounded"]
    bounded_survey["survey"]
    bounded_survey --> bounded_design["design"]
    bounded_design --> bounded_build["build"]
    bounded_build --> bounded_verify["verify"]
    bounded_verify --> bounded_land["land"]
  end
  subgraph architectural["architectural"]
    architectural_survey["survey"]
    architectural_survey --> architectural_design["design"]
    architectural_design --> architectural_plan["plan"]
    architectural_plan --> architectural_build["build"]
    architectural_build --> architectural_verify["verify"]
    architectural_verify --> architectural_audit["audit"]
    architectural_audit --> architectural_land["land"]
  end
```
<!-- /flow -->

```
node <plugin>/scripts/task.js start --session <id> --task "..." --class bounded
```

`--class` and `--route` together are refused rather than ranked: whichever one
lost would be a decision the user made and cannot see. Bounded measures the
repository rather than your familiarity with it — it means the flow being changed
is already here to read, so a new project is architectural however well you know
the kind of thing it is. When in doubt, take the heavier one.

### Where a rule lives

Every stage's injection sits under the 2,990-byte `BLOCK_CAP` (header 360, always-on rules 880, the stage's own 1750) with little room — on
2026-09-10 the tightest two, `design` and `land`, had four characters to spare
and the loosest, `build`, 146 (`tests/render.test.js` prints each figure; re-run
it rather than trust this line), so a rule earns its place by tier,
tried in this order:

| tier | holds | why it is enough |
|---|---|---|
| script | anything a script can check or refuse — a missing block, a stage off the route, a prose `Consumes:` | the check runs whether or not anyone read the rule |
| anchor | a step whose skipping is silent and a later stage pays for: a template slot where the step produces something the report must show, else words on the `Read the fankeel-<stage> skill on entry:` line | both are re-sent every prompt |
| skill | the procedure's detail, the format, the why | read once on entering the stage; nothing load-bearing lives only here |
| registry | `skills/registry.json` — the entry and stop condition and the byte budget, machine-readable, generated by `scripts/stage-registry.js` | a tool outside this session can read a stage's contract without parsing prose |

Room is made by moving a rationale clause into the stage's skill, never by
raising the cap.
[docs/decisions/2026-09-05-anchor-tiers-design.md](../03-decisions/2026-09-05-anchor-tiers-design.md)
applied this to ten deferred decisions.

A rule can also be conditional on the profile, rather than earning its place
by tier. Each stage's own `when` array holds `{ when, text }` entries;
`rulesFor(stage, subs, values)` filters them with `holds(when, values)`
against the profile's effective values, a leading `!` on `when` negating the
key. `ALWAYS_WHEN` is the same shape for a rule meant to ride every stage —
exported and empty today. Three stages use the mechanism today, in the two
shapes it supports; `verify`'s one entry, keyed `security.local`, is a plain
filter like the mockup rule. `design`'s mockup rule is the plain filter: one entry,
keyed `design.mockup`, in the block only when a frontend project names a
model and gone at `false`. `land`'s archive-plan rule takes the other shape
instead of a filter: three `when` entries, keyed `land.archivePlan=true`,
`!land.archivePlan` and `land.archivePlan=cited`, so the sentence itself reads differently depending on
whether the profile already answered, rather than a token filling a blank
in one shared sentence.

One key swaps a stage's whole block rather than a rule in it. `stage.agents`,
`false` by default, hands whichever stages it names to a stage agent: `rulesLines` in
`lib/render.js` injects `controlFor`'s controller block from `lib/stages.js`
in place of the stage's rules and shape, and the stage's own rules go to the
agent through `renderBrief`. That brief is held under Claude Code's
10,000-character cap on one `additionalContext`, not this page's 2,990 bytes.
[subagents.md](../90-agent/reference/subagents.md) has the rest.

A rule's token is one of two kinds, and a test depends on the difference — a
**script token**'s value is a path, the same on every prompt: `{{SURVEY}}`
among them, filled with `<plugin>/scripts/survey.js`, the root printed once
above the rules, so `survey`'s scan rule reads `node {{SURVEY}} <term>...` with
no root hard-coded here. A **render token**'s value is computed per stage and differs —
`{{NEXT}}`, `{{NEXT_LABEL}}`, `{{PROFILE_LAND}}`, and `{{DESIGN_MOCKUP_CLAUSE}}` among them:
`lib/stages.js`'s `rulesFor` fills `{{NEXT_LABEL}}` from `{{NEXT}}` through
`nextLabelOf`, so option one reads `Go to Verify` after `build`, cased the way
`hooks/gate.js` checks it;
`land`'s own rules carry `{{PROFILE_LAND}}` as `Integration — {{PROFILE_LAND}}.`;
`lib/profile.js`'s `landClause` fills it with `profile: land merge, no push —
do that, say so, skip the menu, except off the base branch with no worktree:
ask` when the profile already answered, or `no land answer in the profile:
open the menu` when it has not, and
`lib/render.js`'s `subsFor` fills `{{DESIGN_MOCKUP_CLAUSE}}` from
`lib/profile.js`'s `mockupClause` the same way, per stage.

## Inside each stage

The table above says what each stage produces. Below is how each one gets there:
the steps, the scripts, and the branch the stage actually has. They are not seven
copies of one shape — `build` is a loop, `verify` is a lookup from claim to
evidence, `land` is a sequence that stops dead on a red suite — and the shape is
most of what there is to know about a stage.

Which agents each stage dispatches, drawn from `agents/*.md` and the stage rules:

<!-- flow:agents -->
```mermaid
%% flow:agents
flowchart LR
  subgraph st_survey["survey"]
    survey_fankeel_reader["fankeel-reader · sonnet"]
    survey_fankeel_reviewer["fankeel-reviewer · sonnet"]
    survey_fankeel_researcher["fankeel-researcher · sonnet"]
  end
  subgraph st_design["design"]
    design_fankeel_reader["fankeel-reader · sonnet"]
    design_fankeel_reviewer["fankeel-reviewer · sonnet"]
    design_fankeel_researcher["fankeel-researcher · sonnet"]
  end
  subgraph st_plan["plan"]
    plan_fankeel_reader["fankeel-reader · sonnet"]
    plan_fankeel_reviewer["fankeel-reviewer · sonnet"]
  end
  subgraph st_build["build"]
    build_fankeel_reader["fankeel-reader · sonnet"]
    build_fankeel_reviewer["fankeel-reviewer · sonnet"]
    build_fankeel_render_reviewer["fankeel-render-reviewer · sonnet"]
    build_fankeel_fixer["fankeel-fixer · sonnet"]
    build_fankeel_writer["fankeel-writer · sonnet"]
    build_fankeel_implementer["fankeel-implementer · sonnet"]
  end
  subgraph st_verify["verify"]
    verify_fankeel_reader["fankeel-reader · sonnet"]
    verify_fankeel_reviewer["fankeel-reviewer · sonnet"]
    verify_fankeel_render_reviewer["fankeel-render-reviewer · sonnet"]
    verify_fankeel_verifier["fankeel-verifier · sonnet"]
    verify_fankeel_fixer["fankeel-fixer · sonnet"]
    verify_fankeel_mutator["fankeel-mutator · sonnet"]
  end
  subgraph st_audit["audit"]
    audit_fankeel_reader["fankeel-reader · sonnet"]
    audit_fankeel_reviewer["fankeel-reviewer · sonnet"]
    audit_fankeel_fixer["fankeel-fixer · sonnet"]
    audit_fankeel_writer["fankeel-writer · sonnet"]
    audit_fankeel_mover["fankeel-mover · sonnet"]
  end
  subgraph st_land["land"]
    land_fankeel_reader["fankeel-reader · sonnet"]
    land_fankeel_reviewer["fankeel-reviewer · sonnet"]
    land_fankeel_retro["fankeel-retro · opus"]
    land_fankeel_mover["fankeel-mover · sonnet"]
  end
  st_survey --> st_design
  st_design --> st_plan
  st_plan --> st_build
  st_build --> st_verify
  st_verify --> st_audit
  st_audit --> st_land
```
<!-- /flow -->

Every one of them ends at the same gate, so the gate is described once, in
[concepts.md](../01-guide/concepts.md), and left off all seven here. What the
gate checks before it opens is drawn from `gateErrors` in `lib/stagegate.js`:

<!-- flow:gate -->
```mermaid
%% flow:gate
flowchart TD
  ask(["AskUserQuestion → gate.js、budget.js"])
  ask --> read["stageGate: readGate(next stage, route, { pause, plain, floor, ids, patrol })"]
  read --> c0
  c0{"gate.invalid"}
  c0 -- yes --> e0["readGate 的 problems 全部列入"]
  e0 --> c1
  c0 -- no --> c1
  c1{"stage 是 verify"}
  c1 -- yes --> c2
  c1 -- no --> c4
  c2{"報告沒有 - adversary: 行"}
  c2 -- yes --> e2["at: adversary（缺行）"]
  e2 --> done
  c2 -- no --> c3
  c3{"adversary 行說還沒回"}
  c3 -- yes --> e3["at: adversary（未回）"]
  e3 --> done
  c3 -- no --> c4
  c4{"stage 是 design"}
  c4 -- yes --> c5
  c4 -- no --> done
  c5{"報告沒有 - design-review: 行"}
  c5 -- yes --> e5["at: design-review（缺行）"]
  e5 --> done
  c5 -- no --> done
  done(["gateErrors 回傳清單：空的才放行"])
```
<!-- /flow -->

### survey

Six steps, and the first three read the project before the fourth searches it.
The order is the point: a scan run before the map is a scan whose results have
nothing to be read against.

<!-- flow:hand -->
```mermaid
flowchart TD
    A["<b>1 · locate</b><br/>orient<br/>root, git state, is this a worktree"]
    B["<b>2 · read the map</b><br/>map writes .fankeel/map.md<br/><i>read the file, not the summary</i>"]
    C{"<b>3 · take stock of the contracts</b><br/>every page carries a declared status"}
    C1["<b>planned, not built</b><br/>design-intent. What the system is<br/>meant to become — not drift"]
    C2["<b>retired</b><br/>true once, read as though<br/>it still were"]
    C3["<b>undeclared</b><br/>dated by git, so dated by whoever<br/>last touched it, not by a reader"]
    D0["<b>scope from the tree</b><br/>which directories hold the answer<br/><i>the map says what they are for, --tree says how big —<br/>scope and dispatch in one response</i>"]
    D["<b>4 · targeted scan</b><br/>survey, one or more terms<br/><i>nothing matched is a finding</i>"]
    D2{"<b>4b · did one pass cover it?</b>"}
    D4["<b>report the gap</b><br/>say what was not covered and why<br/><i>not a dispatch, and not a silence</i>"]
    D3["<b>dispatch readers</b><br/>one fankeel-reader per lens, one workflow<br/><i>every path:line checked before it returns</i><br/><i>one reader with the list where the lens is the same</i><br/><i>never a round spent asking permission to read</i><br/><i>say how many, and on which model</i>"]
    E{"<b>5 · classify, out loud</b><br/>measured against this repository,<br/>not against your familiarity"}
    E1["<b>spike</b><br/>survey, build"]
    E2["<b>bounded</b><br/>survey, design, build, verify, land"]
    E3["<b>architectural</b><br/>all seven"]
    F["<b>6 · write it down</b><br/>task route when the class moved<br/><i>the entry exists since /fankeel; no file list is declared</i>"]

    A --> B --> C
    C --> C1
    C --> C2
    C --> C3
    C1 --> D0
    C2 --> D0
    C3 --> D0
    D0 --> D
    D --> D2
    D2 -- "a section capped → --all<br/>the walk truncated → --root" --> D
    D2 -- "the reading is wide, nothing matched,<br/>or a <b>skipped:</b> line names paths a reader can open" --> D3
    D2 -- "a <b>skipped:</b> line counts what nothing can open —<br/>unreadable files, unlistable directories" --> D4
    D2 -- yes --> E
    D3 --> E
    D4 --> E
    E -- "a feasibility question" --> E1
    E -- "a flow already here to read" --> E2
    E -- "a new subsystem, or an interface<br/>something else depends on" --> E3
    E1 --> F
    E2 --> F
    E3 --> F
```
<!-- /flow -->

Step 3 is the one with no counterpart in any other stage. A page marked
`design-intent` describes what the system is meant to become; treating it as a
description of the code is the specific failure survey exists to prevent, and it
is invisible unless somebody looked at the status line.

Step 5 is said out loud so it can be overridden. A classification made silently
is one nobody can disagree with — and the class is what four stages of work hang
off. The ratchet runs one way: hidden complexity found mid-task upgrades the
route, and nothing downgrades it.

Step 4c runs only where the project has a front end — `design.mockup` is not
`false`, or `.fankeel/render.json` exists. It writes the user map, `users.md`,
in the project's own docs tree: what the project does, its `## Frame` (the
component library and the app shell), and one row per role — the problem it
comes to solve, the three things it sees first, its most frequent task in
steps, and what it cannot see or do. A cell the code cannot answer says
`unknown`. The user confirms the map at survey's gate: option one lists every
row, so choosing it is the confirmation. The report's `users:` line names the
page; [users.md](users.md) is fankeel's own.

### design

The gate never scales down. What scales is the artefact — a short design in chat
for a bounded change, a committed spec for an architectural one — and the two
paths diverge only at step 7.

<!-- flow:hand -->
```mermaid
flowchart TD
    A["<b>1 · one question at a time</b><br/>purpose, constraints, success criteria;<br/>a screen gets its Situation confirmed first"]
    A0{"several independent<br/>subsystems in the ask?"}
    A1["say so first. Decompose, and give<br/>each piece its own cycle"]
    G0{"design.mockup is not false,<br/>and this task touches a screen?"}
    GA["<b>gate A · three questions<br/>(two when the task is itself a phone screen), one ask</b><br/>畫面草圖 · 手機版 · 草圖粗細<br/><i>the answers become the mockup: line</i>"]
    S["<b>four direction sketches</b><br/>layout only, static, no reviewer;<br/>the last keeps the current structure"]
    GB["<b>gate B · 挑方向</b><br/>none fits, a mix or one more screen go in Other<br/><i>the pick becomes the direction: line</i>"]
    B["<b>2 · one approach</b><br/>trade-offs, lead with it and say why<br/><i>no abstraction for single-use code,<br/>no error handling for impossible states</i>"]
    B0{"mockup: one,<br/>or a direction picked?"}
    B1["<b>3 · the mockup</b><br/>one full page, reviewed and tuned,<br/>under .fankeel/build/, at the date-topic stem the ledger takes later<br/><i>the gate approves the page, not the paragraph</i>"]
    C["<b>4 · the success criterion</b><br/>the test that fails now and passes<br/>after. 'Make it work' is not one"]
    D["<b>5 · check against the map</b><br/>does this contradict a page<br/>the map lists as current?"]
    E["<b>6 · present in sections</b><br/>architecture, components, data flow,<br/>errors, testing — approve each"]
    F{"class?"}
    J["design happens in chat.<br/>No spec file, no plan file."]
    G["<b>7 · the spec</b><br/>&lt;plan bucket&gt;/&lt;date&gt;-&lt;topic&gt;-design.md<br/><i>docs.json role: plan; docs/plans/ where none is declared</i><br/>status: design-intent, committed"]
    H["<b>8 · design review</b><br/>a non-author reviewer reads the spec;<br/>the design-review: line is the gate's proof"]
    I["a person reads it, and you wait"]

    A --> A0
    A0 -- yes --> A1
    A0 -- no --> G0
    G0 -- no --> B
    G0 -- yes --> GA
    GA -- sketches --> S
    S --> GB
    GB -- none fits --> A
    GB -- picked --> B
    GA -- one or none --> B
    B --> B0
    B0 -- no --> C
    B0 -- yes --> B1
    B1 --> C
    C --> D --> E --> F
    F -- "bounded" --> J
    F -- "architectural" --> G
    G --> H
    H --> I
```
<!-- /flow -->

Step 5 has no counterpart anywhere else either. A review of the spec checks a document
against itself; only this step checks it against the project. A design that
quietly contradicts a page marked current is a contradiction that ships.

The diamond before gate A is a profile key and a judgement.
`design.mockup` — `false` by default — switches the branch off: no
question, no sketch, no mockup. Left `false`, the rule holds no text at
all, so a project with no frontend pays nothing for it. Any other value
turns it on. A model name is the model the sketches and the mockup run
at. `auto` keeps two things, no further question once the gate is
answered and the page opening by itself, and since 2026-11-19 it no
longer skips the gate. Whether the task touches a screen is the
session's call, said aloud so the user can overturn it.

Gate A goes out once a task, after `confirmed:` is written and before the
approach. It is three questions (two when the task is itself a phone
screen) in one `AskUserQuestion`: `畫面草圖`
(four directions first, one full page, or none), `手機版` (desktop only,
or a phone frame too) and `草圖粗細` (layout only, or one more screen for
the main operation). The session decides only which option goes first
and carries `(Recommended)`. The wording, that order and the token
figures live in `skills/fankeel-design/direction.md`. The answers become
one line under `confirmed:` in the last `## Situation` of `design.md`,
for example `mockup: sketches 4 layout · phone no — 使用者：「先看四個方向」`.

Four directions sends four `fankeel:fankeel-mockup` in one response, each
prompt opening `direction sketch: <letter> <name> — <what it is organised
around>`. A sketch reads only the layout layer that `## Sketch reading`
in `direction.md` lists. It draws the first screen, static (plus the main-operation screen at
`grain: detail`), runs lint and
one render shot, and gets no reviewer and no tune. Three of the four are
organised around different things; the last keeps the current structure.
Gate B then asks one question, `挑方向`, with the four sketches as its
options. None fits, a mix, or one more screen go in Other; none fits goes
back to the Situation, once. The pick becomes a `direction:` line under
`mockup:`, and the full mockup is drawn from it, reviewed and tuned as
before.

`hooks/guard.js` holds the session to those lines. Once the Situation is
confirmed, a `fankeel:fankeel-mockup` dispatch is refused in four cases.
There is no `mockup:` line. The line says `none`. It says `sketches`, and
the prompt neither opens `direction sketch:` nor has a `direction:` line
behind it. It says `phone no`, and the prompt asks to `also draw a phone
frame`. Both lines are read from the last `## Situation`.

It also judges every Edit or Write of a front-end file (anything under
`station-ui/`, or a `render.json` page's `src`, less the `untraced` globs). One
that adds a `data-block` the file did not have is refused until design.md holds a
confirmed `## Situation` and a block table; an edit that adds none passes on that
Situation and table, or else on a `fix: <page>#<block> · Q<n> — <what>` line (`frontendSituationReason`
in `hooks/guard.js`).

A phone frame is the user's answer, not the project's. A page 480 wide or
narrower in `.fankeel/render.json` once counted as the project declaring
a phone, and nobody was asked. It now supplies only the frame's width:
the narrowest such page, or 390. `scripts/design-traits.js --phone` loads
the mobile-web module once the `mockup:` line says `phone <width>` (the
user picked `加畫手機版`, or the task is itself a phone screen), and
`design.phone` decides only which of the two goes first. Why the gate is
asked every time is in
[the 11-19 decision](../03-decisions/2026-11-19-design-entry-gate.md).

Before the mockup, a project with a user map gets its flows first —
flow before screens: each role's most frequent task in steps from its entry
screen, aiming at one click, and the largest block of that screen holding the
answer to the role's problem. The mockup marks who sees each block with `data-roles` and the
main control with `data-action`, draws each data block with typical and extreme
values, and `scripts/render.js --layout` reports any block that overflows,
is clipped without an ellipsis, or crosses another.

Why the design criteria carry a row on the artefact: unit tests each passed on
2026-09-06 while a station row's cost cell and the curve under it disagreed by
a factor of three, because no criterion had named the artefact. That curve was
deleted on 2026-09-08 and the criterion outlived it — the same row was met by
reading a total out of the rendered page and summing the field it came from.

### plan

The stage exists on its own for one reason, and it is the third box.

<!-- flow:hand -->
```mermaid
flowchart TD
    A["<b>the file</b><br/>&lt;plan bucket&gt;/&lt;date&gt;-&lt;topic&gt;.md<br/><i>docs.json role: plan; docs/plans/ where none is declared</i>"]
    B["<b>the header</b><br/>goal · architecture · tech stack ·<br/>the spec this argues from"]
    C["<b>Global Constraints</b><br/><i>generated from map.md, not remembered</i><br/>exact values copied, not restated"]
    D["<b>file structure, before tasks</b><br/>what each file is responsible for"]
    E["<b>right-size the tasks</b><br/>the smallest unit carrying its own<br/>test cycle. Fold setup and docs into<br/>the task needing them"]
    F["<b>per task</b><br/>files, read as well as modified · interfaces consumed and produced ·<br/><b>Dispatch:</b> in-session, a model said out loud,<br/>or user — what the user does<br/><i>dispatch.floor the floor; an architectural task raises it to opus at effort high</i><br/>· steps, every fence naming its file"]
    G["<b>every step is two to five minutes</b><br/>write the failing test → watch it fail →<br/>implement → watch it pass → commit"]
    H{"<b>self-review, before the gate</b>"}
    H1["every design promise has a task —<br/>a Coverage table, ledger lint, then a reviewer"]
    H2["no TBD · no 'add appropriate error<br/>handling' · no 'similar to Task N'"]
    H3["a name a later task uses is the<br/>name an earlier task defined"]

    A --> B --> C --> D --> E --> F --> G --> H
    H --> H1
    H --> H2
    H --> H3
```
<!-- /flow -->

A constraint restated approximately is a constraint that will be violated
approximately. The version floors, the naming rules, the platform requirements —
those come out of the map at plan time, not out of what anybody remembers of the
spec.

### build

The only stage that loops, and the only one whose memory is a file rather than a
conversation.

**It executes rather than decides.** `ledger.js ready` prints which tasks may go
out now — every task not yet complete whose earlier tasks it conflicts with all
are, with `TODO.md` and `docs/README.md` not counted as shared — and the loop
sends each as it appears rather than waiting for a greedy group to close;
`ledger.js groups` still prints the groups and their surface for the scan. A
task whose `**Dispatch:**` line reads `user` is never sent: `task.js stage
build` names it to the session holding `AskUserQuestion`, which asks the user at
once and runs it with them after the other tasks, before the gate. The brief a dispatch carries is one file,
written by `ledger.js brief <n>` from the plan — the constraints, the task's
section, what it consumes, the rules an implementer cannot infer and the
component cards the task's `**Components:**` line names — and a line saying
where the task fits; only those cards are chosen per task. What is left to
decide here is the ruling and the commit message; everything else the loop
needs is a runtime fact taken when it is needed.

The second and third setup steps below are the path with a plan, and so is every
node under them naming a ledger, a group or an implementer: the gate asking what
`ledger.js ready` lists, the node sending every task it lists out in one
response, the commit node staging a task's declared paths rather than an
implementer's, and the `ledger complete` closing each task. A `bounded` or
`spike` route reaches this stage without one, and then there is no ledger to open
and no plan to scan: `design`'s file table is what the loop runs and what the
report counts against, the row's `dispatch` cell is read where a plan's
`**Dispatch:**` line would be, the commit stages the row's own `file` cell, the
completion line goes in the response and then the commit message, and the
memory is a conversation again. Those rows run in order. Grouping is computed
from a plan's `**Files:**` and `**Interfaces:**` blocks; a file table has
neither, so there is nothing for the four predicates to compare and nothing that
could say two rows may overlap.

<!-- flow:hand -->
```mermaid
flowchart TD
    S1["<b>an isolated workspace</b>"]
    S2["<b>open the ledger</b><br/>ledger show<br/><i>after a compaction, trust it over memory</i>"]
    S3["<b>scan the plan first</b><br/>tasks that contradict each other,<br/>or contradict the constraints"]
    L{"ledger.js ready lists a task<br/>not already out?"}
    D["<b>every task ready lists, in one response</b><br/>dispatch.inflight in one response, eight by default<br/><i>pass the model explicitly, say how many<br/>and on which model</i>"]
    T2a["<b>implement here</b><br/>the in-session tasks among them<br/><i>every changed line traces to the task.<br/>Do not improve adjacent code on the way past</i>"]
    T2b1["implement one task"]
    T2b2["implement one task"]
    T2b3["…"]
    T3["test first where the task says so<br/><i>a test you did not watch fail is a test<br/>whose meaning you do not know</i>"]
    E{"a returned task<br/>not committed yet?"}
    T1["record BASE<br/><i>now — not when it went out</i>"]
    T4["<b>commit</b><br/>the parent stages that one task's declared paths<br/><i>never the implementer — it returns paths, never a diff</i>"]
    T5["<b>one reviewer</b><br/>the task text, BASE..&lt;sha&gt;,<br/>and map.md — never the session's history"]
    T6{"findings?"}
    T7["fix round<br/><i>bounded at five; the parent commits it too</i>"]
    T8["ledger complete,<br/>'what landed'"]
    R["<b>one whole-branch review</b><br/>when the last task is done"]

    S1 --> S2 --> S3 --> L
    L -- yes --> D
    D -- "in-session" --> T2a
    D -- "implementer, model" --> T2b1
    D -- "implementer, model" --> T2b2
    D --> T2b3
    T2a --> T3
    T3 --> E
    T2b1 --> E
    T2b2 --> E
    T2b3 --> E
    E -- yes --> T1
    T1 --> T4
    T4 --> T5
    T5 --> T6
    T6 -- yes --> T7
    T7 --> T5
    T6 -- no --> T8
    T8 --> E
    E -- "none left" --> L
    L -- "none left" --> R
```
<!-- /flow -->

A running plan does not wait on a person. What happens when something blocks it
is the other half of the stage. The `ledger ruling` below is the plan path like
every other ledger on this page — with no plan the ruling goes in the response
and then the commit message — and the four things that stop the loop are the
same four either way:

<!-- flow:hand -->
```mermaid
flowchart TD
    Q{"something blocks the loop"}
    S["<b>stop and ask</b>"]
    D["<b>rule on it</b><br/>ledger ruling:<br/>what · why · what it costs if wrong"]
    C["carry on"]

    Q -- "irreversible or destructive" --> S
    Q -- "security-sensitive" --> S
    Q -- "a side effect outside this workspace —<br/>a merge, a push to a shared branch,<br/>a publish" --> S
    Q -- "every path forward is a guess" --> S
    Q -- "anything else, the plan's<br/>own defects included" --> D
    D --> C
```
<!-- /flow -->

A wrong ruling costs rework the user can see and undo. A session parked on a
question costs their whole day and buys nothing. A finding you overrule is a
ruling, not a silence.

### verify

Not a checklist — a lookup. Every claim has one thing that establishes it, and
the things that feel like they establish it do not.

<!-- flow:hand -->
```mermaid
flowchart TD
    A{"what are you claiming?"}
    A1["the test command's output, 0 failures<br/><i>not a previous run</i>"]
    A2["the original symptom, retested<br/><i>not 'the code changed'</i>"]
    A3["revert the fix, watch it fail, restore<br/><i>not 'it passes once'</i>"]
    A4["the VCS diff<br/><i>not the agent's report</i>"]
    A5["line by line against the judgements and the user's words<br/>(upstream.js sources), the plan only as reference<br/><i>not 'the tests pass'</i>"]
    B{"did you run it<br/>in <i>this</i> message?"}
    C["then you cannot claim it yet.<br/>Run it."]
    D0["<b>where a ledger exists</b><br/>ledger.js ranges — one verifier per row, a task's or a fix's<br/><i>pinned at both ends is not the same as disjoint</i><br/><i>the last paragraph says what to send</i>"]
    D["docs-check<br/><i>which page did this change<br/>just make untrue?</i><br/><i>a coverage claim states its denominator</i>"]
    D1["<b>dispatch readers</b><br/>several in one response, one per page<br/><i>dispatch.inflight, eight by default; dispatch.floor the floor</i><br/><i>say how many, and on which model</i><br/><i>the path to a diff file, never a pasted diff</i><br/><i>an architectural task raises dispatch.floor to opus at effort high</i>"]
    D2["<b>the adversary</b><br/>read-only, over the evidence table<br/><i>was it run · on what · could it have<br/>failed · out of what</i><br/><i>paths never a paste — only the rows it defeats</i><br/><i>where the host opens it, the chain is one workflow</i>"]
    E{"anything half-built?"}
    F["back to build.<br/>Verify is not where<br/>the bar gets lowered."]
    G["quote the command and the<br/>one line that decided it"]

    A -- "tests pass" --> A1
    A -- "bug fixed" --> A2
    A -- "regression test works" --> A3
    A -- "an agent finished" --> A4
    A -- "requirements met" --> A5
    A1 --> B
    A2 --> B
    A3 --> B
    A4 --> B
    A5 --> B
    B -- no --> C
    C --> B
    B -- yes --> D0
    D0 --> D
    D --> D1
    D1 --> D2
    D2 --> E
    E -- yes --> F
    E -- no --> G
```
<!-- /flow -->

"Should", "probably", "seems to", and any expression of satisfaction before the
command has run — "Great", "Perfect", "Done" — are the stage's red flags.
Rewording does not exempt anything: a phrasing that implies success without a run
is the same claim.

### audit

Five scanners, and then the part none of them can do.

<!-- flow:hand -->
```mermaid
flowchart TD
    A["docs-check<br/><i>dead references, never opinions</i>"]
    B["docs-audit<br/><i>the deeper sweep<br/>drift 14 days · landed settles at 3</i>"]
    A2["residue<br/><i>the one not about documents</i>"]
    A3["memory-check<br/><i>Claude Code's own memory for this project</i>"]
    A4["input-check<br/><i>what every session loads · lists, never fails</i>"]
    C{"what came back?"}
    D1["<b>fallen behind the code they describe</b>"]
    D2["<b>plans look landed</b><br/>a record, not a plan"]
    D3["<b>index</b><br/>declared but not written, or<br/>entries pointing at nothing"]
    D4["<b>diagrams behind their directory</b><br/>the files one leaves out read<br/>as files that do not exist"]
    D5["<b>undecided paths · spent worktrees ·<br/>environments nothing can rebuild</b><br/>somebody has to commit, ignore,<br/>rebuild or delete each one"]
    E1["<b>pairs describing the same code</b><br/>where single source of truth breaks"]
    E2["<b>unfiled · undeclared ·<br/>linked from nowhere ·<br/>directories no page names</b>"]
    E3["<b>weight · empty directories</b><br/>a 73 GB build directory is not a bug;<br/>not knowing about it is"]
    E4["<b>source_of_truth resolving to nothing</b><br/>a typo and a legitimate sentence are<br/>the same silence until one is printed"]
    F["<b>the part only reading finds</b><br/>open both, find the claim each makes<br/>about that file, say which one the<br/>code supports. Name the line."]
    F1["<b>dispatch readers</b><br/>several in one response, one per pair<br/><i>dispatch.inflight, eight by default; dispatch.floor the floor</i><br/><i>say how many, and on which model</i><br/><i>compare what comes back against itself</i>"]
    F2["<b>the adversary</b><br/>read-only, over the findings<br/><i>only the findings it defeats</i><br/><i>one workflow where the host opens it</i>"]
    G["<b>report, then ask, then act</b><br/><i>never move a document unasked —<br/>every one is a link somebody holds</i>"]

    A --> C
    B --> C
    A2 --> C
    A3 --> C
    A4 --> C
    C -- "defects · the run fails" --> D1
    C -- "defects" --> D2
    C -- "defects" --> D3
    C -- "defects" --> D4
    C -- "defects" --> D5
    C -- "context, not evidence" --> E1
    C -- "context" --> E2
    C -- "context" --> E3
    C -- "context" --> E4
    E1 --> F
    E2 --> F2
    E3 --> F2
    E4 --> F2
    D1 --> F2
    D2 --> F2
    D3 --> F2
    D4 --> F2
    D5 --> F2
    F --> F1
    F1 --> F2
    F2 --> G
```
<!-- /flow -->

The context sections are the ones to act on first when they appear, because every
defect check above them gets sharper once they are gone. A page that declares
`status: design-intent` stops being reported as fallen behind; a plan under that
status stops being judged landed; a pair where one page names the other as its
`source_of_truth` stops being a pair.

### land

A sequence with two places it stops, and a menu it is not allowed to answer.

<!-- flow:hand -->
```mermaid
flowchart TD
    A["<b>1 · the full suite</b><br/>on the tree you are about to integrate<br/><i>a green run earlier only proves<br/>the tree it ran on</i>"]
    A0{"green?"}
    A1["<b>report the failures and stop.</b><br/>The menu comes after a green run."]
    B["<b>2 · close the documents</b><br/>todo-check · last_verified on every page<br/>re-read and found true · archive the<br/>landed plan, after asking"]
    C["<b>3 · rewrite the map</b><br/>node map.js — the next task<br/>starts from this file"]
    D["<b>4 · land the notes</b><br/>a convention → CLAUDE.md · a durable fact<br/>→ memory · why → the commit message ·<br/>deferred work → a TODO entry<br/><i>stand down first, /clear after</i>"]
    E["<b>5 · detect the workspace,<br/>confirm the base</b>"]
    F{"<b>6 · the menu</b><br/><i>integration is the user's decision</i>"}
    F1["merge back to base locally"]
    F2["push and open a PR"]
    F3["keep the branch as-is"]
    G["<b>re-run the suite on<br/>the merged result</b>"]
    G0{"green?"}
    G1["<b>stop.</b> Nothing is pushed, so it<br/>is recoverable — leave the branch<br/>and the worktree in place"]
    G2["clean the worktree,<br/>then delete the branch"]
    H["<b>keep the worktree</b> —<br/>PR feedback gets fixed there"]

    A --> A0
    A0 -- no --> A1
    A0 -- yes --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> F1 --> G --> G0
    G0 -- no --> G1
    G0 -- yes --> G2
    F --> F2 --> H
    F --> F3
```
<!-- /flow -->

Discarding the work is not on that menu. It happens when the user asks for it in
so many words, and then only against the typed word `discard`. A worktree whose
removal is refused for uncommitted files never gets `--force` on anyone's own
initiative — those files exist nowhere else.

The report `land` ends on carries a list nothing else in the pipeline does:

```
<sha> <subject>
要求: <the ask, one line>
做了什麼:
  - <what someone can now do that they could not>
為什麼這樣做: <the approach; what was given up>
驗過・沒驗過: <checked; not checked>
花費: <from record.js>
還剩什麼: <what is left>
suite: <suite.js line>
紀錄: <filed: line>
then AskUserQuestion
```

A commit subject holds one change. A task that shipped four of them had nowhere
to say so, which is what `做了什麼:` is for — one line per thing someone can now
do. Land files that list inside a six-field record with
`node scripts/record.js write --session <id>`, which stores it in the registry's
`record` field and in a monthly file under `docs/90-agent/records`. After it the
gate carries four options in this order — `收工`, what is still open,
`匯出並回顧` and `暫停` (`skills/fankeel-land/SKILL.md`, land-8). `匯出並回顧`
exports the session (`record.js session` writes a masked bundle, under
`.fankeel/bundles/` only when the bundle is not committed,
`scripts/record.js:297`, `'.fankeel/bundles/' + name`) and then always sends the retro on that bundle, with
no second question; the user reads it as 「回顧這次哪裡可以改進」. A task
already closed with `收工` is packed later by `record.js session --closed`,
through the same masking.

**The commit body is that list rewritten for the next session.** `init` and
`survey` read `git log` before they read any code, so the subject says what
changed in under 60 characters, each bullet is one change and the module it
landed in, and the one paragraph after them holds only what a bullet cannot — a
number, a control, a decision that went the other way. `build` commits one task
at a time with the same skeleton, read from step 4 of its skill because its
injection has no room for the rule `land` carries. Asking for the reason
instead came back as five paragraphs of it under a 107-character subject.

Then option one stands the task down, and **`/clear` comes after that, never
before**. A clear takes a new session id, so clearing first leaves the entry
`active` with nothing reading it — recoverable, because `hooks/carry.js` offers
it back, but free to get right. See [registry.md](../90-agent/reference/registry.md), "The mode never
switches itself off".

## The project map

```
node <plugin>/scripts/map.js   —>   .fankeel/map.md
```

Written at `survey`, rewritten at `land`, read by everything in between.
Generated rather than maintained, git-ignored, and carrying `status: generated`
so the documentation sweep skips it.

It holds the signpost file's navigation table, the filing declared in
`docs.json`, **what each directory is for** — lifted from the project's own
README, or a line saying no tree was found and the command that starts one — and,
the part nothing else reports, **every page's declared status** — each status
counted, the planned, retired and undeclared pages named, and an `archive`
bucket filed as retired on one line whatever its pages declare. That last
section is the one the rest was built for:

```
planned, not built — 1:
  docs/roadmap.md
```

A page marked `status: design-intent` describes what the system is *meant* to
become. It is not drifting when the code does not match it; it is doing its job.
Without somewhere to read that, a roadmap gets written into an architecture page
and then read as a description of what exists — which is how a stage designs
against a system nobody has built yet.

Three properties, each a requirement rather than a nicety. It is a **file**, so a
subagent is handed a path instead of a paste — everything pasted into a dispatch
prompt stays resident and is re-read every later turn. It is **generated**, so it
cannot rot into the failure `/fankeel-audit` exists to catch. And it is **per
project rather than per task**, so two sessions in one repository read the same
map and it outlives the task that built it.

**A task's route is these stages in some order, chosen for that task.** A typo fix
is `build,verify`. A documentation sweep is `survey,audit,land`. A feature is all
seven. The route is assembled at the start from what the task actually is, not
picked off a menu, and confirmed along with the task line:

```
$ node <plugin>/scripts/task.js start --session <id>       --task "fix the 7d ramp" --route "build,verify"

fankeel — started, at build   route: build → verify
```

Every step must be one of the stages above, no repeats, `land` last if it is
there at all. `stage` refuses a stage that is not on the route; `route` changes
the route when the task turns out to be a different shape than it looked — it
can add stages freely, but not drop one below the floor the task's starting
class implied, and going lighter than that is a new task.

A fixed five made the progress indicator lie in both directions — two-stage work
sat at 2 of 5 looking permanently unfinished, and longer work got no credit for
the stages it invented. The route is what `●●●○○` on the statusline counts.

## audit checks what stopped being true

Documents outlive the code they describe, and a document read as current when it
is not produces exactly the confident wrong answer this plugin exists to prevent.

```
$ node <plugin>/scripts/docs-check.js

fankeel docs-check — 17 markdown files, tree: flat
  1 decision, 1 plan, 3 reference

12 in no bucket — nobody has said how long these stay true:
  docs/00-overview.md
  ...

3 references that no longer resolve:
  gone: docs/02-database.md:556  names docs/a.md  [reference]
  orphan: docs/03-api.md:88  createSession() is not declared anywhere  [reference]
  into-archive: docs/01-architecture.md:14  points at retired docs/archive/2026-01-01-old.md  [reference]
```

Only what can be decided mechanically, and fast enough to sit in front of every
land. Whether two documents contradict each other is not mechanical, and a script
that guessed would produce findings nobody could act on.

Beside it runs the one scanner that is not about documents at all:

```
$ node <plugin>/scripts/residue.js

fankeel residue — on main

1 path nobody has decided about — not committed, not ignored:
  scratch/

1 worktree is already merged into main:
  /repo/.claude/worktrees/registry-staleness  (worktree-registry-staleness)

1 spent agent branch has no worktree and nothing main lacks — `git branch -D` clears each:
  worktree-agent-a91dbacdebee4e369

2 environments nothing here can rebuild or run:
  services/spec-rag/.venv  105.2M
      no Python manifest beside it; interpreter gone: C:\Users\user\...\Python311
  bench/.venv-mineru  4.0G (at least)
      interpreter gone: C:\Users\user\...\pythoncore-3.12-64

4 ignored paths carry weight:
  release/  73.1G
  node_modules/  412.0M
```

Untracked and unignored means somebody has to commit it, ignore it or delete it
and nobody has; a worktree whose branch is merged is one already spent; so is a
`worktree-agent-*` branch with no worktree left whose every patch is already in
HEAD (`scripts/residue.js:321`); an environment with no manifest beside it and an
interpreter that is not on this machine is weight nobody can use. Those four fail
the run (`scripts/residue.js:357`). Weight and empty
directories are context — a 73 GB build directory is not a bug, but not knowing
about it is.

There is no heuristic for "unused" anywhere in it. Plain `residue.js` deletes
nothing; `--sweep` (which land runs) deletes only spent worktrees and branches,
orphan agent directories and old temp trees, and never a `claude/*` tree (see
`docs/01-guide/scanners.md`). **Seven of the nine sections need git and two — orphaned environments and empty directories — do not**, so it answers outside
a repository as well as in one — which is where it finds the most, because a tree
nobody ran `git init` in is invisible to every check that starts from what is
committed.

Environments are found by `pyvenv.cfg` rather than by a list of directory names:
one real directory holds six of them side by side — `.venv-docling` through
`.venv-struct` — and another holds `.venv` beside `.venv-uv`. The marker names
every one without being maintained.

Which declared package is never used is a different question, and not one this
answers. It needs a package-name-to-module table — `Pillow` imports as `PIL`,
`pycryptodome` as `Crypto` — so `audit` reaches for `knip --dependencies` and
`deptry` instead, and says plainly when neither is installed. Its output template
carries both as runnable commands; the rules stopped naming them a second time
when `audit` had to find room for its `routed:` slot.

**What gets checked depends on the document's role.** An archive naming deleted
code is an archive doing its job; a reference page doing the same is the bug. A
plan naming files that do not exist yet is a plan. Reporting the three alike is
how a checker ends up nine parts noise and read once.

## the sweep, roughly fortnightly

A page where every reference resolves can still describe a system that was
replaced last month, and finding those costs a reading session — so the deep pass
runs fortnightly, and is the documentation half of a pass whose code half is
three `fankeel-reviewer` lenses asking for cuts.

```
$ node <plugin>/scripts/docs-audit.js

fankeel docs-audit — 18 markdown files, tree: flat (implied by the directories, not declared), window: 14 days

3 reference documents have fallen behind the code they describe:
  docs/01-architecture.md  (last touched 23d ago; web/src/pages/editor-page.js changed 22d after it)
  CLAUDE.md  (last touched 22d ago; e2e/helpers.js changed 21d after it)
  ...

1 plan looks landed — everything named exists or git has seen it deleted:
  docs/plans/2026-07-27-waypoint-mvp.md  (25 files, untouched 23d)

2 documents are missing from docs/README.md:
  docs/plans/2026-08-21-due-rules-unify.md
  ...

15 pairs describe the same code — read these against each other, strongest first:
  docs/01-architecture.md  ×  docs/06-config.md  (shared/canvas_rules.py, web/src/lib/canvas-rules.js +2)
  ...
  ... and 3 more, not listed
```

It narrows rather than judges. Nothing mechanical decides that two pages
disagree; this turns *read all forty documents looking for disagreements* into
*read these two*. Only drift, landed plans, a broken index, diagrams and stale flow regions
fail the run — pairs, orphans, uncovered directories, unresolved source_of_truth entries and the undeclared count are true of almost every
healthy repository, and a command that always exits non-zero has an exit code
that means nothing.

A file half the documentation mentions is common ground, not a subject:
`api/entrypoint.sh` named in five pages produced ten pairs on the first real run,
none worth reading, and they pushed the pair sharing four files off the list.

Two windows, not one. Drift measures a **gap** — how long a page has been wrong
while the code it names moved on — and a fortnight is what makes one worth a
reading session. A landed plan is a different question: everything it named
exists or git has seen it deleted, and nobody has come back to it. That is a
settle period, and it is three days. A plan that declares itself `design-intent`
is not judged at all — why, and what a reader does with its named files
instead, is in [`docs/90-agent/reference/rationale-audit.md`](../90-agent/reference/rationale-audit.md).
Sharing one number made the landed check unable to fire on a repository younger
than a fortnight, which is every repository for its first two weeks. An explicit
`--since` still sets both, so `--since 0` shows everything either one is holding
back.

Dates come from the commit log in one `git log`, not one per file, and fall back
to mtime for a working tree with no history. Where no `docs.json` exists the tree
is inferred from the directories, so it is worth running on a project that never
opted in.

For the code half, `audit` sends three `fankeel-reviewer` lenses over the whole
tree, cuts only — the fankeel-audit skill names them — and adds a graph query
where graphify or codegraph is installed.

[Back to the index](../README.md) · [Back to the front page](../../README.md)
