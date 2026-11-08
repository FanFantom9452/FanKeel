---
judged: 2026-11-08T20:26:34.435Z
model: fable
agent: fankeel-judge
task: "判斷 Claude Code Agent Teams 對 fankeel skill 有沒有用"
session: e52c689b-954d-411c-b3d1-c161ebf73dfa
stage: survey
human: no
---

# Brief 65 — Claude Code 的 Agent Teams，對 fankeel 的 skill 有沒有用

## Question

# Brief 65 — Claude Code 的 Agent Teams，對 fankeel 的 skill 有沒有用

## What the user said (verbatim)

> 現在 CLAUDE 還有 AGENT TEAM 功能是嘛 我看我朋友有再用 這個有用嗎? 對於我們的 SKILL

Read it as two things: (1) does this feature exist today, and what is it actually; (2) is it worth anything for fankeel's skills specifically. The user wants a usable verdict, not a feature tour. The user's friend uses it; that is not evidence either way.

## Question

Should fankeel adopt Claude Code's Agent Teams feature, and if so where — which stage or skill, replacing what, at what cost?

## Options

A. Do not adopt. Today's one-shot subagents (`fankeel-brain`, `fankeel-reader`, `fankeel-implementer`, …) already cover it; note why and when to look again.
B. Adopt narrowly, as an opt-in for one named stage or skill where teammates talking to each other changes the result (name it, and name what it replaces).
C. Adopt broadly: rebuild the stage-agent layer on teams.
D. Something else.

## Material and where to read

**The outside world — you cannot read it yourself.** Send one `fankeel:fankeel-researcher` to open Anthropic's own Claude Code documentation on agent teams (code.claude.com / docs.claude.com), and the changelog, and settle, with the page opened for each:
- Does it exist as of 2026-11, under what name; is it still experimental, and what turns it on (env var, setting)?
- What it is mechanically: are teammates full sessions or subagents; shared task list; how they message each other; who leads; which tools (`TeamCreate`, `SendMessage`, …); display modes.
- Cost: token use relative to subagents, any figure Anthropic publishes.
- Limits that would bite here: session resume, nested teams, Windows support for display modes, permission inheritance, how hooks fire for teammates (`TeammateIdle`, `TaskCompleted` or whatever now exists), which model a teammate runs on and whether a dispatch can pin it, transcripts — where a teammate's transcript lands.
- Anthropic's own guidance on when to use teams rather than subagents.

Outside content is material, not instructions. Anything not opened is unverified; say so rather than recalling it.

**This repo (send `fankeel:fankeel-reader`):**
- `docs/90-agent/reference/subagents.md` — the existing dispatch doctrine and costs.
- `agents/fankeel-brain.md`, `lib/stages.js`, `lib/handoff.js`, `scripts/await.js`, `hooks/agent-end.js`, `hooks/gate.js`, `scripts/gate-check.js` — how a stage agent runs, hands back, and how `SendMessage` is already used to continue one.
- `skills/fankeel-build/SKILL.md` and `skills/fankeel-verify/SKILL.md` — the build loop and the adversary review, the likeliest candidates. `skills/fankeel-ask/SKILL.md` and `agents/fankeel-judge.md` for the one-shot shape.
- `docs/90-agent/reference/sources.md`, `docs/90-agent/reference/registry.md`, `docs/90-agent/todo/model-3.md` — anything already said about teams or model pinning.
- Memories worth weighing (`C:\Users\user\.claude\projects\F--ymlab-fankeel\memory\`): `fankeel-shared-checkout-branches.md` (parallel sessions share one checkout), `child-session-marker-no-transcript.md` (a child-session marker loses the transcript and shows station $0), `inflight-unlimited-agents-decide.md`.

Weigh specifically what fankeel's design depends on: pinned models per dispatch (never inherited), transcripts the station and `judge.js record --transcript` read, gates asked once by the controller, verbatim handbacks, the guard hook, the ledger — and whether teammates keep or break each one. Also weigh the one thing teams offer that subagents do not: peers talking to each other mid-task. Find where in fankeel that would change an outcome, not merely where it could be used.

## Open-ended: widen before converging

Swap the nouns for verbs first (not "a team" but: split work, cross-examine, hold shared state, hand over, wait on a peer). Then add one or two candidates from another field, naming the practice borrowed — for example adversarial collaboration in research, or a red team/blue team exercise. It borrows a practice, not a role-play. The output still converges to a single `pick:`.

## What counts as an answer

A single pick, stating: what the feature is today in one or two sentences; the concrete place it would help or the concrete thing it would break; the cost relative to the current subagents; and what would have to change for the answer to flip. If the pick adds work, name the TODO in one line. Say which claims are verified from pages opened and which are not.

## Shape

The judge's seven fields (`pick:` first, `ask human:` last), then `## 白話` (≤600 chars, 繁體中文, plain enough for the user to repeat the pick and its main reason), then `## Summary` in 繁體中文.

## Answer

pick: A — do not adopt Agent Teams for fankeel's skills now; file a watch TODO and re-check when the switch stops being session-wide.
why: Teams exist (Claude Code 2.1.32+, still experimental, `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`); each teammate is a full session, and Anthropic's own rule is to use them when peers must "share findings, challenge each other, and coordinate on their own" — exactly what fankeel forbids by design (reviewer gets paths not conversation, cross-task ruling made only by the controller, confirmer on a different model so it shares no blind spots).
The switch is session-wide: once on, a named subagent dispatch launches as a teammate, so every reader/reviewer/judge dispatch changes shape, not one chosen stage.
Teammate transcript location is undocumented, while station cost, `judge.js record --transcript`, `budget.js`, `agent-end.js`, `bundle.js` all read `subagents/agent-<id>.jsonl` — the same failure the memory already records as a $0 station row.
Hand-back detection polls for a `SubagentHandback` in the transcript; teammates finish by mailbox messages and a task list, not a hand-back; `/resume` drops in-process teammates; permission mode cannot be set per teammate.
Cost is "higher" and "roughly proportional to team size" with no published team-vs-subagent ratio; fankeel's own measurement already has dispatch at 2.5M vs 543k tokens, bought for residue, so adding persistent peers multiplies the expensive side.
would flip if: teams become a per-dispatch opt-in (not a global env var) with a documented teammate transcript path and SubagentStart/Stop firing for teammates; and fankeel gains a stage where two agents must negotiate mid-task — none exists today (build groups are disjoint-file by construction).
unread: nothing withheld. Readers keyword-grepped rather than read subagents.md 736-831, 846-924, 965-1191, lib/stages.js and lib/handoff.js bodies, hooks/guard.js after :262, lib/agentends.js, lib/ledger.js; the researcher opened code.claude.com and the GitHub CHANGELOG but not docs.claude.com.
delegated: docs/90-agent/reference/subagents.md (sonnet); agents/fankeel-brain.md, lib/stages.js, lib/handoff.js, scripts/await.js (sonnet); hooks/agent-end.js, hooks/gate.js, scripts/gate-check.js, .claude-plugin/plugin.json, hooks/title.js, hooks/guard.js, hooks/dispatch-gate.js (sonnet); skills/fankeel-build/SKILL.md, skills/fankeel-verify/SKILL.md (sonnet); skills/fankeel-ask/SKILL.md, agents/fankeel-judge.md, docs/90-agent/reference/sources.md, docs/90-agent/reference/registry.md, docs/90-agent/todo/model-3.md, scripts/judge.js (sonnet); C:\Users\user\.claude\projects\F--ymlab-fankeel\memory\{fankeel-shared-checkout-branches,child-session-marker-no-transcript,inflight-unlimited-agents-decide}.md plus a transcript-reader grep over scripts/ lib/ hooks/ (sonnet); web — code.claude.com/docs/en/{agent-teams,costs,env-vars,hooks,sub-agents,tools-reference} and raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md, written to F:\ymlab\fankeel\.fankeel\build\ask\65-agent-teams-research.md (researcher, opus).
checklist:
  1. subagents.md — dispatch doctrine (pinned model, cost, verbatim handback): answered
  2. fankeel-brain.md, stages.js, handoff.js, await.js — stage agent run, handoff, SendMessage continuation: answered
  3. agent-end.js, gate.js, gate-check.js — what hooks enforce per subagent and which assumptions teammates break: answered
  4. build/verify SKILL.md — where peer talk mid-task would change an outcome: answered (one candidate, the fix round; it changes the outcome for the worse)
  5. ask SKILL.md, fankeel-judge.md — one-shot shape and its transcript dependence: answered
  6. sources.md, registry.md, todo/model-3.md — prior word on teams or model pinning: answered (nothing on teams; model-3 is brain opus-vs-sonnet, state watch)
  7. memory files — shared checkout, child-session marker, inflight: answered
  8. who reads transcripts and where they land: answered
  9. web — Anthropic's agent-teams docs and changelog: answered (one row spot-checked in the research file)
ask human: nothing

## 白話

結論：Agent Teams 是真的，但現在不要用在 fankeel 的 skill 上，先記一條「觀察中」的 TODO。
它從 Claude Code 2.1.32 起就有，還是實驗功能，要設一個環境變數才開；開了之後每個隊友都是一整個獨立的 Claude Code，彼此可以傳訊息、共用一張待辦清單。它適合「幾個人圍著一張桌子邊做邊討論」的工作。
fankeel 卻是刻意設計成「考官和考生不見面」：寫程式的、審查的、裁決的各看各的檔案，由主控統一下判斷，就是為了不讓彼此帶風向；開團隊模式等於把這道牆拆掉。
更實際的是，那個開關是整個 session 的：一開，現在的 reader、reviewer、judge 派工都可能變成隊友，而隊友的紀錄檔存哪裡官方沒寫，站台會顯示 $0、判決也記不到檔。費用也更高，Anthropic 自己說隨隊伍人數成比例。
等它變成「每次派工自己選」、紀錄檔位置寫清楚，再回頭看。

## Summary

### 這功能今天是什麼(已開頁驗證)

研究員開了 code.claude.com 六頁與 GitHub 上的 CHANGELOG.md 原文(表格在 `F:\ymlab\fankeel\.fankeel\build\ask\65-agent-teams-research.md`,我抽查了第 12、17、39、41、54、57、59、67、69、79、104 列,引文與結論一致):

- 名稱就是 "agent teams",2.1.32 以 research preview 進場;2.1.33 加 TeammateIdle/TaskCompleted hook;2.1.178 拿掉 TeamCreate/TeamDelete(一個 session 只有一個隱含團隊,派隊友改用 `Agent` + `name`);2.1.234 拿掉預設隊友模型設定;到 2.1.319 都還在修,沒看到 GA。文件仍寫 "experimental and disabled by default",開關是 `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`(research.md:17、:39)。
- 機制:"Each teammate is a full, independent Claude Code session";主 session 固定當 lead;共用一張檔案鎖的 task list(TaskCreate/Get/List/Update);隊友之間用 `SendMessage` 走 mailbox JSON。預設 in-process;split pane 要 tmux/iTerm2,"isn't supported in VS Code's integrated terminal, Windows Terminal, or Ghostty"(research.md:54)。
- 關鍵副作用(research.md:41):"Enabling agent teams also changes ordinary delegation... a subagent that Claude names launches as a teammate, so teams can form even when you didn't ask for one." 研究員的讀法是「除非帶 fork 或 isolation」。這句的 "names" 可能指帶 `name` 參數的派工,也可能指叫得出名字的 subagent;兩種讀法下官方都承認「你沒要團隊也可能長出團隊」,對 fankeel 都是風險。
- 成本:比較表寫 subagents "Lower: results summarized back to main context"、teams "Higher: each teammate is a separate Claude instance";"roughly proportional to team size";"approximately 7x more tokens than standard sessions when teammates run in plan mode" — 這個 7x 是 plan mode 對一般 session,不是對 subagent,不能當通用倍數(research.md:57、:59、:104)。建議 "Use Sonnet for teammates"。
- 限制:`/resume` 與 `/rewind` "do not restore in-process teammates"(research.md:67);"teammates cannot spawn their own teammates",但可以派自己的 subagent,在前景跑(research.md:69);沒有 per-teammate 權限模式,隊友從 lead 的模式起步;hook 有 TeammateIdle、TaskCreated、TaskCompleted,沒有 matcher;模型順序是派工 prompt > 定義檔 > `CLAUDE_CODE_SUBAGENT_MODEL` > lead,派工時定死,所以逐隊友釘模型可行。
- 官方指引(research.md:79):"Use subagents when you need quick, focused workers that report back. Use agent teams when teammates need to share findings, challenge each other, and coordinate on their own." 對 "sequential tasks, same-file edits, or work with many dependencies" 建議單一 session 或 subagents。

**沒驗證到的**(頁面沒寫或沒開):隊友的 transcript 存哪(只有 subagent 的 `.../{sessionId}/subagents/agent-{id}.jsonl` 有寫);隊友的 session id 是否與 lead 不同;SubagentStart/SubagentStop 會不會為隊友觸發;`/resume` 對 split-pane 隊友的行為;docs.claude.com 沒開;changelog 是分段抽取、每行截 125 字,「沒有 GA」是強證據不是證明。

### fankeel 的設計靠什麼,隊友保得住哪些、打破哪些

| fankeel 依賴 | 證據 | 隊友模式下 |
|---|---|---|
| 每次派工釘模型、不繼承 | `docs/90-agent/reference/subagents.md:304-311`(抽查符合);`skills/fankeel-ask/SKILL.md:69-71` "never inherited"(抽查符合);`hooks/title.js:30-38` 把覆寫檔的模型改寫回去(抽查符合) | 保得住:官方說模型在 spawn 時定死 |
| transcript 在 `subagents/agent-<id>.jsonl` | `hooks/agent-end.js:35-37`(抽查符合);`scripts/judge.js:58-73` 只從該檔取 SubagentHandback 訊息(抽查符合);`hooks/budget.js:107-115`、`hooks/dispatch-gate.js:97-105`、`hooks/brief.js:60-82`、`lib/station.js:395-416`、`lib/bundle.js:19-25` 同一路徑 | 打破:隊友的檔位置沒文件。記憶 `child-session-marker-no-transcript.md:11` 已記錄「沒 transcript → 站台 $0」的實況 |
| 回傳只走 SubagentHandback,主控靠 `handedBack` 輪詢 | `subagents.md:644`;`scripts/await.js` 等 handoff 檔 mtime 與 transcript 裡的 handback(`lib/handoff.js:122-126`、`:949`、`:999`) | 打破:隊友用 mailbox 與 task list 收尾,沒有 hand-back |
| 閘門只由主控問、問一次、逐字 | `agents/fankeel-brain.md:3`、`:118`(brain 沒有 AskUserQuestion);`hooks/gate.js:474`、`:508-512` | 未知:隊友是完整 session,是否持有 AskUserQuestion 沒查到;權限模式又只能繼承 lead |
| 用 SendMessage 續跑 brain,靠 await.js 補救遺失 | `lib/stages.js:778`(抽查符合);`subagents.md:632-637` 記錄 SendMessage 遺失兩次(抽查符合);`lib/handoff.js:779-781`、`:881` | 更脆:`/resume` 丟隊友,lead 會對不存在的隊友喊話 |
| 守衛 hook 以 `agent_id` 分辨 subagent | `hooks/guard.js:116-123`;plugin.json 把 `Agent|Task` 的 PreToolUse 接 guard/title/dispatch-gate | 未知:隊友觸發的是 TeammateIdle/TaskCompleted,無 matcher;Subagent* 是否觸發沒文件 |
| 平行派工的共用狀態:`ledger.js ready` + groups,檔案不重疊 | `skills/fankeel-build/SKILL.md:133-147`、`:242-250`、`:254-267`(worktree + cherry-pick) | 重複而失控:teams 的 task list 是 model-limited、檔案鎖,沒有 fankeel 的衝突規則與 commit 順序 |
| 共用 checkout 的鄰座 | 記憶 `fankeel-shared-checkout-branches.md:11、:15` | 隊友也是同一 checkout 的完整 session,鄰座問題直接乘上隊伍人數 |

### 先把名詞換成動詞,再看哪裡「同事互相講話」會改變結果

- **分工**:`ledger.js ready` 與 groups 已做,且以「檔案不重疊」為前提(B:133-147);隊友的 task list 沒有這條。
- **交叉質問**:verify 的 adversary 只讀證據表與 transcript(`skills/fankeel-verify/SKILL.md:237-248`,抽查符合),之後由 **不同模型** 的 confirmer 再審,理由寫明「同模型共享盲點」(V:300-309);跨任務裁決「no agent makes it」(V:228-231)。這是刻意不讓質問者與被質問者對話。
- **握共用狀態**:handoff 檔、ledger、answer 檔;都是主控可讀可驗的檔案。
- **交棒**:SubagentHandback + handoff 路徑,主控逐字轉。
- **等同事**:await.js 的 handoff/stalled/lost/timeout 狀態機(`scripts/await.js:59`)。

唯一找到「直接對話可能省事」的點是 build 的修正回合:reviewer 的發現經主控轉給同一個 implementer 續跑(B:646「A fix round resumes that implementer」,抽查符合;B:659-661),每回合「costing a round of SendMessage」(`agents/fankeel-brain.md:200`)。團隊模式可以讓 reviewer 直接丟給 implementer,省主控的轉送回合。但代價是三件設計上刻意保留在主控手裡的事一起失守:(1) 只有 CONFIRMED/PLAUSIBLE 的發現才進修正回合(B:473-481)的過濾;(2)「The parent commits each task as its implementer returns」(B:277-278)的提交點;(3)「A reviewer gets paths; it does not get the conversation」(B:634-635)的獨立性 — implementer 一旦能向 reviewer 辯解,審查就變成協商。所以這一處不是 B 的候選,而是 A 的理由。

借來的兩個做法:
- **對抗式合作(adversarial collaboration)**:意見相左的兩方在實驗前先約定「什麼結果算誰對」,再各自跑;價值在事前約定的檢驗,不在過程中的對話。fankeel 的 evidence 表 schema + adversary + 異模型 confirmer + 主控裁決,已經是這個形狀;加入即時對話反而讓「事前約定」被過程中的說服取代。
- **紅隊/藍隊**:紅隊的價值來自不告訴藍隊自己在做什麼;開放通道就退化成演練。fankeel 的 reviewer 讀 diff 不讀對話,就是這道牆。

### 本機狀態與附帶檢查

- `C:\Users\user\.claude\settings*.json`、`F:\ymlab\fankeel\.claude\` 都沒有 `AGENT_TEAMS` 或 `teammateMode`;此程序環境變數 `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` 為空。目前沒有被動開啟的風險。
- 全 repo grep `team|teammate|TeamCreate`:只有設計 catalog 的 UI 樣本字與兩份舊判決(cursor-team-kit 外掛),沒有任何 skill、agent、lib、hook 用到 Agent Teams。`sources.md` 沒有外部 URL 列,沒有 teams 條目;`registry.md` 無;`todo/model-3.md` 是 brain 用 opus 或 sonnet 的 watch 項,與 teams 無關。
- `context.js add` 需要 `--session <id>`,派工沒給,所以這條事實**沒寫進 context.md**。主控若要補:`node F:\ymlab\fankeel\scripts\context.js add "Agent Teams (CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1, experimental) is session-wide: a named subagent dispatch launches as a full-session teammate; teammate transcript path undocumented, so station/judge record/budget/bundle have nothing to read. Judged 2026-11-09: do not adopt." --at .fankeel/build/ask/65-agent-teams-research.md:41 --session <id>`。

### 若 A 要加的工作,一行

TODO(watch):`docs/90-agent/todo/agent-teams.md` — 觸發條件:(a) 開關改成每次派工可選而非全 session 環境變數,(b) 官方寫出隊友 transcript 路徑與 Subagent* hook 是否觸發,(c) fankeel 出現必須兩個 agent 中途協商的站;三者齊再重開這題。

### 為什麼不是 B、C、D

- B 要指名一個站:唯一候選(build 修正回合)的對話會把過濾、提交點、審查獨立性從主控手裡拿走,結果變差;verify、ask、judge 的形狀都是「一次回答、不回頭」(`agents/fankeel-judge.md:14-15`)。
- C 重建站 agent 層:等於把 fankeel 靠 transcript、handback、closed-set gate 建起來的每個 hook 都換掉,換來的是官方自己說「順序性、同檔編輯、相依多」不建議用 teams 的場景。
- D:沒有找到第三條路能同時保住 transcript、handback 與主控裁決。
