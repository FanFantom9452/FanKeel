---
status: current
last_verified: 2026-11-13
source_of_truth: .claude-plugin/plugin.json, hooks/hooks.json, lib/map.js, scripts/layout.js
---

# Layout

Where each part of the plugin lives, for someone about to change it. The user-facing summary is the root [README.md](../../README.md).

## What lives where

One row per directory, and under the three that run, every hook and the
`lib/` and `scripts/` files worth opening first: `hooks/` is what Claude Code
calls, `scripts/` is what a person or a skill runs, and `lib/` is what both of
them call.
`node scripts/layout.js` prints the half of this a listing can derive; the
right-hand column is the half it cannot.

<!-- flow:hand -->
```mermaid
%%{init: {"flowchart": {"rankSpacing": 30, "nodeSpacing": 24}}}%%
flowchart TB
  U(["使用者"])

  subgraph CC["主 session（Claude Code）"]
    CTL["控制者<br/>派出 · 轉述路徑 · 問關卡"]
    GATE{"關卡<br/>AskUserQuestion"}
  end

  subgraph HK["hooks/：Claude Code 在事件上呼叫"]
    hRule["inject.js · resume.js<br/>每則提示、答完關卡都注入規則"]
    hGate["gate.js<br/>關卡計時、核對問句逐字"]
    hGuard["guard.js<br/>範圍守衛、唯讀代理"]
    hBrief["brief.js<br/>子代理的開場簡報"]
    hRec["touch.js · leave.js<br/>碰過的檔、結束記帳"]
    hPane["pane.ts<br/>側欄面板"]
  end

  subgraph SK["skills/：規則與流程"]
    sk0["fankeel<br/>路線 · 登記"]
    sk7["七段 skill<br/>survey · design · plan · build<br/>verify · audit · land"]
    skx["ask · explain · init · weekly<br/>retro-all · phone · station · upgrade"]
  end

  subgraph AG["agents/：子代理"]
    brain["fankeel-brain<br/>階段代理"]
    agr["reader · reviewer · judge<br/>verifier · render-reviewer · mockup"]
    agw["implementer · fixer · writer<br/>mutator · mover"]
    agm["retro · slimmer · init-scout"]
  end

  subgraph SC["scripts/：指令列"]
    task["task.js"]
    await["await.js"]
    commit["commit.js"]
    sc2["survey.js · docs-check.js<br/>todo.js · weekly.js"]
  end

  LIB["lib/<br/>stages.js · render.js · handoff.js · registry.js"]
  REG[(".fankeel/sessions/<br/>registry")]
  HO[".fankeel/build/task-*/<br/>handoff 報告與 json gate"]

  subgraph STN["監控站"]
    station["station.js<br/>頁面與伺服器"]
    wk["週報<br/>weekly-render.js"]
    chart["lib/chartroom<br/>經 board.js 動態載入"]
  end

  U -- "/fankeel" --> CTL
  hRule -. "規則" .-> CTL
  CTL -- "讀" --> sk0
  sk0 --> sk7
  CTL -- "派出" --> brain
  hBrief -. "任務背景" .-> brain
  brain -- "照規則做" --> sk7
  brain -- "派出" --> agr
  brain -- "派出" --> agw
  skx -. "派出" .-> agm
  hGuard -. "擋越界寫入" .-> agw
  agw -- "commit 檔" --> commit
  brain -- "寫報告" --> HO
  CTL -- "背景等待" --> await
  await -- "等到" --> HO
  HO -- "gate 逐字抄" --> GATE
  hGate -. "核對" .-> GATE
  GATE -- "問，答完回控制者" --> U
  CTL -- "stage · down" --> task
  task --> REG
  hRec --> REG
  sk7 -. "執行" .-> sc2
  SC --> LIB
  HK --> LIB
  REG --> station
  sc2 --> wk
  station --> chart
  wk --> chart
  station -- "網頁" --> U
  hPane -. "側欄" .-> U
```
<!-- /flow -->

```
fankeel/
├── .claude-plugin/    plugin.json — the skills, the agents, every hook and its timeout — and marketplace.json
├── .fankeel/          this repository's own settings: docs.json files each page, profile.json answers gates, .gitignore; and, generated and ignored, .fankeel/station.bat and station.sh, which open this machine's station
├── agents/            every subagent the stages dispatch, one file each — reader, reviewer, verifier, judge, fixer, brain, implementer, mover, mutator, writer, render-reviewer, mockup and the rest — with its tools and model
├── assets/            station/, what the old station page left that something still reads: station.css (scripts/judge.js), quota-share.js (lib/station.js, scripts/weekly.js), flows.json (written by scripts/flows.js, served at /station/flows.json) and vendor/jsqr.js, the phone's QR decoder; station-v2/, station v2's build — index.html, app.js, app.css, editor.js, review.js and review.css, among others — which the station serves at /, /v2 and /m (STATIC_V2 in scripts/station.js lists seven names), while the write step (PAGE in lib/station.js) still copies only index.html, app.js and app.css beside the data it produces; station-v3/, station v3's build — index.html, app.js and app.css, built from station-ui/src/v3 by station-ui/vite.config.ts — which the station serves at /v3 and /station-v3/; tune/overlay.js, which scripts/tune.js serve injects into every page it sends; weekly/report.css, the weekly report's stylesheet, which lib/weekly-render.js inlines into every report; weekly/report.js, the report's own script, inlined by lib/weekly-render.js; weekly/reply.js, the old reply editor's script, which lib/weekly-reply.js still wraps in injectEditor but the station no longer injects (the v2 週報 page carries the reply box); ci/nightly.yml, a Gitea Actions schedule that runs suite.js --nightly, which init points at and fankeel never copies into a project
├── bench/             the fixed inputs and two-sided controls scripts/bench.js runs: add-feature/, fix-bug/ and review-planted/, the whole tasks `run` compares arms on; roles/, one directory per role, each holding twelve items in three tiers; drift/, the long task the drift 2×2 checks step by step
├── docs/              reference pages by audience: 01-guide/, 02-architecture/, 03-decisions/, and 90-agent/ (reference/, plans/, reports/, judgements/) with 99-archive/ for what it retires
├── evals/             behaviour eval cases, one directory each, graded by scripts/eval.js with claude -p
├── hooks/             every hook Claude Code runs; each reads stdin, exits 0 on every path and leaves the work to lib/. Nine are not rowed below: agent-end.js (SubagentStop and SubagentStart: when each subagent stopped, in .fankeel/build/agents-<session>.json, for the Pane's agent tree; a start takes the stop away; a stop whose final message runs past 3000 characters is refused once, the judge excepted), title.js (PreToolUse on Agent|Task: a dispatch's description opens with its model, version and effort, and a profile override's pinned model is swapped in), dispatch-gate.js (PreToolUse on Agent|Task: the fifth Agent or Task dispatch in one assistant message asks first, with a cost estimate), budget.js (PreToolUse and PostToolUse: of a registry session with a phone attached, each tool call is one step line in the phone's chat.jsonl, through lib/phone.js; for subagents, a soft context threshold nudges a handoff, the hard one refuses all but it, and a SubagentHandback is refused while an agent that subagent dispatched has not stopped), gate-write.js (PostToolUse on Write: a stage agent's handoff gate is checked the moment it is written), stop.js (Stop, main thread: a turn ending while the stage is open and nothing pending in the transcript will wake the session is refused once; lib/stop.js decides; every Stop's reply goes to the phone's chat.jsonl, and while the phone holds the session it waits up to phone.hold seconds for the phone's next message), relay-cap.js (PreToolUse on SendMessage and the session send_message tool: a message over 2000 characters is refused, and a file path asked for instead), stop-failure.js (StopFailure: a turn ended on an API error records one stuck entry and one intercept row; it prints nothing and cannot block) and wrap-up.js (PreToolUse on mcp__ccd_turn__wrap_up: while a task is active, a call carrying an ask or buttons is refused; with the user present AskUserQuestion is asked for instead, and after the handover or `task.js away` the recommended option is taken and noted for the 收工清單)
│   ├── inject.js      UserPromptSubmit: the block on every prompt, the init block on /fankeel, the badge
│   ├── resume.js      PostToolUse on AskUserQuestion: the stage's rules again once a gate is answered
│   ├── gate.js        PreToolUse on AskUserQuestion: stamps when a gate opened, so the wait can be timed; on a stage gate that matches the report's, or that it set right from it, it puts the report's four `plain` lines into the question card, under the first question; it sends a gate it could fix — the header, option one's case, or on a controlled stage the file's own gate in place of a copy that drifted — through `updatedInput`, lists every problem it still refuses in one refusal, and records each pass as a `gate-pass` intercepts row; with `gate.station` set, it first waits that many seconds for the station's answer; it also carries `gate.away` (past 200k tokens in play, a `/compact` hint, and with `ask` one more question; once that one is answered 要離開 the work goes on, the next question that needs the user is held back instead of asked, the turn ends, and compact.ts compacts)
│   ├── guard.js       PreToolUse on writes, shells and subagent dispatches: the scope guard, read-only agents kept read-only, no fankeel-brain for a stage stage.agents does not name, and no general-purpose dispatch without a model while a task runs; no edit of a front-end file that draws a new page or block until design.md holds a confirmed `## Situation` and a block table (a bug fix needs a `fix: <page>#<block> · Q<n> — <what>` line); and every git commit scanned for the words in .fankeel/sensitive.txt
│   ├── touch.js       PostToolUse on Edit, Write, NotebookEdit: the files this task touched
│   ├── brief.js       SubagentStart: what a subagent is told about the task it was sent from
│   ├── carry.js       SessionStart on clear or fork: offers the task a /clear left behind
│   ├── compact.ts     not a command hook: an engine module that hooks/mod.ts, declared in hooks/hooks.json, registers, compacting the main session at the profile's `compact.at` (350k tokens by default, `off` never), or at the end of the turn in which hooks/gate.js held a question back from a user who answered 要離開 (`awayAt`), while it owns an active fankeel task, in an interactive session where the module was enabled; pane.ts beside it, with pane-bar.ts, pane-band.ts, pane-status.ts, pane-gate.ts, pane-svg.ts, pane-agents.ts, pane-shell.ts (the Pane's background-shell list), pane-tabs.ts (the Client hit layer over the Desktop Pane's Svg drawings (the six-tab bar, the fold heads, the count cards, the foot) that posts the target under the pointer, the left button's press cell and the release), pane-limits.ts (each change of the 5h or 7d percentage, or of the stage, appended as one row to .fankeel/build/limits/<session>.jsonl and read back by scripts/limits.js) and pane-lang.ts (the band's and the Pane's words in Chinese or English, by the machine profile's `ui.lang`, read every tick), is the same module's two drawings: two rows above the prompt while the session owns a task (the stage, the route as dots, tasks N/M and the minutes, with a badge and a countdown while a gate waits; then context, the 5h quota and the 7d quota as bars, and a count of the live sessions in the same files), and the Pane, opened by itself at /fankeel init, never closed by itself, and toggled by the /fankeel-panel command pane.ts registers (the task and next in full with the route row, the files a live session shares and who shares them, the plan's tasks, a row each with its status and who it went to — the subagent whose description names task N, with its model, minutes and tokens, or before one goes out the plan's Dispatch model — the task's subagents as a tree, context against the compact threshold, the three newest notes, while a station is up the project's open TODO entries under four buttons — Ready, Needs a decision, Blocked and Watch, each with its count — the one pressed listing up to six of its titles, each a button that opens the station's TODO panel on that entry, then 還有 N 條 for the rest, and a foot with the session id and two buttons, one that opens the station and one that opens this session's page on it; the route, tasks, agents and TODO each sit under a ▾ head button that folds the block to that one row, and a new session starts with every block open; tasks, TODO, agents, context and notes on one grey rail); on Claude Desktop the band's two rows and the Pane's route and clash are drawn as Svg from the same rows, and the Pane is a tab bar (six tabs: overview, agents, shell, tasks, todo, spend), and every other surface draws the text; Remote Control and the mobile app draw neither, and Claude Desktop runs the snapshot taken at install, so a new version shows there only after claude plugin update fankeel@fankeel
│   └── leave.js       SessionEnd: how the session ended and what it spent, the station rewritten, render browsers left over 15 minutes reaped, and its .fankeel/tmp/<id8>/ removed
├── lib/               the logic, as functions tested directly; nothing here reaches into scripts/ or hooks/
│   ├── registry.js    one entry per session under .fankeel/sessions/, written by rename so no read is torn; ended ones may sit on the shelf (shelf.js)
│   ├── stages.js      the seven stages, the three classes and their routes, every stage's rules and output shape
│   ├── render.js      the injected blocks: every prompt, after a gate, on /fankeel, when a task is renamed, for a subagent, after /clear
│   ├── live.js        which sessions are running, read from Claude Code's own sessions/<pid>.json; overlap.js is which of them have touched the same files
│   ├── guard.js       the scope guard's answer to an edit in another live session's files: nothing, ask or deny
│   ├── badge.js       the statusline word and lead line TokenBar draws
│   ├── docs.js        docs.json: buckets, roles, and which pages may be out of date
│   ├── onboard.js     the three cheap onboarding checks task.js start runs on a task's project
│   ├── sensitive.js   the words in .fankeel/sensitive.txt, found in what a commit carries; zip.js is a ZIP container by hand — STORED on write, STORED or DEFLATE on read, CRC32 checked, `..` names refused — for record.js export and import
│   ├── station.js     the station's model: finding every registry, the rows, the data and detail scripts; detail.js takes one session apart, cached by its files' size and mtime; mobile.js and phone.js are the phone page's data and its channel to a session; board.js lists a task's Chartroom .board files and board-edit.js applies the gate page's edits to them, drawn by the vendored chartroom/ (core/ 6, geometry/ 7, dynamic import() only); weekly-*.js are the weekly report (git, collect, modules, render, store, and reply, which saves a reader's reply to a question into the archived <until>.json); diagram/ guards the vendored chartroom/ render of a board: measure.js a conservative text width, wrap.js labels broken at 240px, verify.js I1–I6 as checkBoard warnings
│   ├── usage.js       what a transcript spent: requests, models, agents and every dispatch; session-cost.js is one session's spend with no registry entry, the figure record.js costLine gives, read by the weekly report's 製作成本; replay.js is a session's events in time order, and one agent's own steps
│   ├── plantasks.js   a plan's tasks, and which of them may run at once
│   ├── handoff.js     a stage agent's report and the user's answer, under .fankeel/build/task-<started>/; upstream.js is what a handoff is checked against: sources (the judgements and 使用者原話 a TODO links), negations (prohibitions a product never mentions), brief (the cold reader's prompt) and tally (its reply counted, cites checked)
│   └── profile.js     the project and machine profile: the standing answers to a gate
├── scripts/           the command line, thin wrappers over lib/. Five are not rowed below: map.js (writes .fankeel/map.md), layout.js (prints the half of this tree a listing can derive), survey.js (what already exists here, for the survey stage), residue.js (what is in the tree that nobody decided about) and upgrade.js (which migrations an older project still needs, and --apply for the safe one)
│   ├── task.js        start a task, move its stage, note, pause, stand it down
│   ├── orient.js      what is under this directory, before /fankeel asks anything
│   ├── onboard.js     prints the onboarding checks, pass or fail; --full adds docs-check and drift
│   ├── ledger.js      the build ledger: init, complete, groups, lint, brief
│   ├── station.js     writes the station page, or serves it live; board.js checks a .board before it is handed on, weekly.js is the weekly report's command line
│   ├── docs-check.js  every reference in the documents still resolves
│   ├── docs-audit.js  which pages stopped being true, and which two disagree; upstream.js compares a product against the judgements and the user's words it came from: negations, brief, tally
│   ├── todo-check.js  whether the TODO entries are still an index
│   └── version.js     the release number, in every place that carries it
├── skills/            one directory per skill — fankeel, one per stage, ask, audit, explain, init, phone, retro-all, station, upgrade — and registry.json
├── station-ui/        station v2's React + Vite source; its builds are committed under assets/station-v2/ and assets/station-v3/, and the release clone leaves this directory out
├── tests/             node --test, one file per module or behaviour; tmp.js is where every scratch directory comes from
├── CONTRIBUTING.md    the rules a change to fankeel keeps; it stands in for CLAUDE.md and AGENTS.md, which this repository does not have
├── NOTICE.md          third-party licence notices for the copied icons (Lucide/Feather), which must ship with every copy
├── README.md          what fankeel is, how to install it, and where to start reading
├── knip.json          knip's entry and ignore lists, used to find unused files and exports
└── package.json       name, version (version.js keeps it in step), MIT licence, and the test, test:fast and clean scripts
```
