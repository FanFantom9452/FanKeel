---
judged: 2026-11-04T11:21:17.355Z
model: fable
agent: fankeel-judge
task: "討論 fankeel 審查報告的問題，並比較 pstack 的自由組合 skill 入口"
session: 1b99770e-67ae-4fd0-b359-2450e21a8721
stage: design
human: yes
---

# Brief: verify an outside review of fankeel, draw its injection path, and judge a pstack-style "mode + free compositio…

## Question

# Brief: verify an outside review of fankeel, draw its injection path, and judge a pstack-style "mode + free composition" entry

html: yes
inflight: unlimited

## Question

Three parts, one answer.

1. **Is fankeel's fixed route the right shape, or should it become pstack-style?**
   pstack (cursor/plugins, `pstack/skills/poteto-mode/SKILL.md`) has one entry
   skill, `/poteto-mode`. It reads the request, matches one of 23 playbooks
   (`playbooks/bug-fix.md`, `feature.md`, `refactoring.md`, `perf-issue.md`,
   `shipping.md`, `autonomous-run.md`…), copies that playbook's steps into a
   todo list, and calls other skills (`how`, `why`, `blast-radius`, `swarm`,
   `arena`, `tdd`, verification skills…) only as a step needs them. 24
   `principle-*` skills are indexed inline and read at task start. As a Cursor
   custom mode it stays in context every turn; in Claude Code it is one skill
   plus `~/.claude/rules/pstack-models.md`. No hooks, no planning skills by design.
   fankeel instead has `/fankeel` + `task.js start --route`, seven stage skills,
   per-stage rules re-injected by `hooks/inject.js` every prompt, gates on
   AskUserQuestion, and ~20 hooks. The user asks: **should fankeel be designable
   that way — one mode entry that composes skills per task?**

2. **Verify the outside review below, claim by claim.** It was written by
   another session reading the repo; four claims were flagged as not yet
   spot-checked (brain's git restriction, stop/gate waits, sensitive.js
   timeout, land's fourth option). For every numbered claim: CONFIRMED /
   PARTIAL / FALSE with path:line, and a disposition: fix now / discuss with
   user / reject (with why).

3. **Draw it.** Mermaid diagrams (```mermaid fences in the Summary):
   (a) from the fankeel entry (`/fankeel` skill load, SessionStart `carry.js`,
   then every UserPromptSubmit `inject.js`, PostToolUse `resume.js`, SubagentStart
   `brief.js`, Stop `stop.js`) — what each hook injects, from which source
   (`lib/stages.js` ALWAYS/INIT/per-stage rules, profile `prompt.*`, context.md,
   SKILL.md loads), roughly how many bytes; (b) where the same rule text exists
   in two or more places (SKILL.md ↔ stages.js ↔ agents/*.md ↔ docs/90-agent/reference),
   marking each duplicate edge with what is duplicated.

## Options for part 1

- A. Keep the fixed route — the route picker in `task.js start` already chooses a subset per task; pstack's playbooks are what fankeel's classes + routes are.
- B. Hybrid — keep registry, hooks and gates; add playbook-shaped routes (bug-fix, refactor, perf…) the entry picks, each naming which stage skills and helper skills it composes; slim stage skills toward pstack's on-demand loading.
- C. Rewrite toward pstack — one mode skill, playbooks, principles; drop most per-prompt injection and many hooks.
- D. Something else the evidence points to.

## The outside review (claims to verify)

S1 main `skills/fankeel/SKILL.md` is ~1107 lines / 66.7KB; procedure buried at ~674-785; "This section is the short form, not the only copy" ×6.
S2 dated anecdotes/measurements inside SKILL.md files (survey:142 "74 surveys, 33%", verify:141 "11.46×/0.95×", "Seventeen questions in one real session"); `rationale.md` files are never loaded by code (lib/render.js:643 only points stage agents at SKILL.md) — ~30KB dead weight.
S3 "One path / No fallback / missing script" paragraph verbatim in 10 skills; `context.js add` paragraph in 7.
S4 dispatch model rule stated four ways (main: architectural ≥ opus; survey/audit: `dispatch.floor`; verify: confirmer must be opus; build: confirmer with no model).
S5 main SKILL.md 371-376 "no fourth option besides hand off" vs land SKILL.md 263-274 shipping four options.
S6 build 51-54 asks consent to implement on main though `task.js start` already opened a worktree per profile `worktree`.
S7 init sets `commit.format` to `type(scope):` while build/land skeletons write `type: what changed`.
S8 hard-coded versions/counts (Claude Code 2.1.302/304/314, TokenBar v1.4.1, "25 rows", "8,000 characters", "eighteen places", "319 pages").
S9 `ALWAYS[0]` (lib/stages.js:125) telegraphic: "3 at least" ambiguous, "the pause" undefined, `{{NEXT}}` fallback on the last stage yields ungrammatical "Option one is the approval: standing the task down — `Go to` it"; `ALWAYS[2]` "the constraint wins" defined only in main SKILL.md:876; INIT rule 2 ~420 chars mixed zh/en.
H1 budget.js has no matcher → runs on every Pre/PostToolUse of every session, appends chat.jsonl twice per tool call regardless of phone attach. (Note: plugin.json shows it under PostToolUse with no matcher — check if also PreToolUse.)
H2 lib/sensitive.js:138,142 `spawnSync('git', …)` with no timeout before every `git commit`.
H3 hooks/stop.js:67 holds up to 1800s whenever attach.json exists; a dead phone/station never detaching stalls every turn.
H4 hooks/gate.js:134 `stationAnswers` waits without checking a station is alive (profile here has `gate.station off`).
H5 inject.js main path: git status, two 512KB transcript tail reads, three locked writes, scan of `~/.claude/modes/*`; output written after all reads, so a 5s timeout drops the whole injection.
H6 inject.js:144 calls `writeSession` bypassing `withLock`; `LOCK_STALE_MS` 5s while gate.js/stop.js live hundreds of seconds; liveness by `process.kill(pid,0)` without start-time check (pid reuse).
H7 lib/guard.js:322 redirection matched on quote-masked line → `sh -c 'echo x > f'` passes; python heredoc, node, touch/mkdir/ln/curl -o, git mv|rm|push not covered; skill text should not present it as a security boundary.
A1 agents/fankeel-brain.md:139 says `git commit`/`git add` are refused, but lib/guard.js:304 READ_ONLY_AGENTS omits brain → text only.
A2 brain prompt ~2700 words; survey brain loads build's commit choreography; reviewer packs nine modes in one file.
A3 mod (hooks/*.ts) only runs in interactive sessions after Enable; headless / Remote Control silently lose the protections it provides.
A4 brief.js inlines `context.md` (fed by `context.js add` from repo text) into every subagent brief — an injection channel; station answer file and phone inbox.json can answer gates.
D1 repo 64MB without .git; docs/90-agent/reports 25MB (evidence 24MB), docs/99-archive 18MB; plugin install copies all of it.
D2 no CI (.github absent); 619 test files local only.
D3 evals: 12 cases, regex/tool_used graders; no gate-shape, guard-no-detour, dispatch-announce, handoff cases; no baseline stored.
D4 version string in 18 files synced by scripts/version.js.
D5 local paths in comments (lib/render.js:716, hooks/pane-bar.ts:41).

## Background

- Earlier judgements already compared pstack: `docs/90-agent/judgements/2026-10-18-cursor-plugins-pstack.md`
  (full file-by-file read of the 10-18 clone) and `docs/90-agent/judgements/2026-11-02-pstack-video-summary.md`
  (picked a blast-radius lens, since built: `verify.blast` profile key). Also
  `docs/90-agent/judgements/2026-11-03-pace-workflow-vs-fankeel.md`,
  `docs/03-decisions/2026-10-19-no-unattended-gate.md`, `docs/90-agent/reports/2026-10-19-memory-vs-pstack.md`.
  Do not redo those; part 1 is the new question of **entry shape and composition**, which those did not decide.
- The local clone `F:/ymlab/_ext/cursor-plugins` is gone; the pstack facts above come from the GitHub tree page fetched today. If a reader needs more, the 10-18 judgement is the source.
- Profile here: `stage.agents survey,build,verify`, `dispatch.inflight unlimited`, `gate.station off`, `phone.hold 60`, `worktree false`, `commit.format` unset.
- The user wants every issue discussed with them, not silently fixed. So `ask human:` should carry the decisions that are genuinely theirs (at most 4 questions, each with 2–4 options), and the Summary should group the rest.

## Paths to read (fankeel root `F:/ymlab/fankeel`)

- `.claude-plugin/plugin.json` (hook wiring, matchers, timeouts), `hooks/hooks.json`
- `hooks/inject.js`, `hooks/carry.js`, `hooks/resume.js`, `hooks/brief.js`, `hooks/stop.js`, `hooks/gate.js`, `hooks/budget.js`, `hooks/guard.js`
- `lib/stages.js` (ALWAYS, INIT, per-stage rules, `{{NEXT}}`), `lib/guard.js`, `lib/sensitive.js`, `lib/registry.js` (withLock, LOCK_STALE_MS, liveness), `lib/render.js`, `lib/context.js`
- `skills/*/SKILL.md` and any `rationale.md`; `skills/registry.json`
- `agents/fankeel-brain.md`, `agents/fankeel-reviewer.md`
- `scripts/task.js` (start, route picking, worktree), `scripts/version.js`, `scripts/commit.js`
- `evals/`, `docs/90-agent/reference/subagents.md`, `CONTRIBUTING.md`
- `du -sh` on `docs/90-agent/reports`, `docs/99-archive`; `ls -a` for `.github`

## What counts as an answer

- Every S/H/A/D claim gets a verdict with path:line on fankeel's side. A claim the reader could not check is `unverified`, not guessed.
- Part 1's pick names what fankeel would concretely change (files) and what it would lose (which hook/gate guarantee), and says how fankeel's existing route picker and classes already overlap pstack's playbooks.
- The mermaid diagrams are built from code read today, not from the review's prose.

## Answer shape

The usual seven fields (`pick:` = the part-1 option, `why:`, `would flip if:`, `unread:`, `delegated:`, `checklist:`, `ask human:` last), then `## 白話` (≤600 chars, 繁體中文), then `## Summary` (繁體中文) holding: the claim table (id | verdict | path:line | disposition), the mermaid diagrams, the part-1 comparison table (fankeel vs pstack, row per mechanism), and a proposed order of work grouped into "fix now / discuss / reject".

## Answer

pick: D — keep A's fixed route, three classes and every hook as they are; take from pstack only its text shape: entry and stage SKILL.md cut to procedure + gate, the 10× boilerplate single-sourced, rationale.md and dated narrative moved to docs/90-agent/reference; no new playbook routes.
why: Route choice already is pstack's playbook match at stage granularity — `scripts/task.js:604-623` picks from CLASSES (`lib/stages.js:499-511`) or a hand `--route`; 23 playbooks were rejected on 10-18 (judgement:172) and their differences are lens-level, which fankeel keys (`verify.blast`, `sensitive.review`).
What pstack lacks is exactly what C would drop: gate shape/pre-answer (`hooks/gate.js:136-244`, decision 2026-11-03), guard denials (`lib/guard.js:304`, `hooks/guard.js:92-161`), cross-session adoption (`hooks/carry.js`), phone (`hooks/stop.js:66`), context to subagents (`lib/render.js:757`).
The review's real weight is text, not mechanism: main SKILL.md 66,714 B once per session, stage skills 8.9–43.5 KB, "One path" ×10, 30,331 B rationale.md nobody loads, brain.md 16,490 B sending build's commit text to a survey brain.
Per-prompt injection is ~2.1 KB bare for design (`render()` measured) — pstack's Cursor mode "stays in context every turn" is the same thing done by the host; keeping it costs little.
Of 27 claims: 11 CONFIRMED, 12 PARTIAL, 4 FALSE/reject — actionable, but it misquotes several lines (S1 ×6 is ×2, S2 lines, S5 wording, H3 "every turn", H4).
would flip if: a task type whose stage order (not lens) differs from the three classes keeps recurring — then B's extra routes earn their place; or the user keeps the narrative-rich skills (q1) → pick becomes A unchanged.
unread: `docs/90-agent/judgements/2026-11-03-pace-workflow-vs-fankeel.md` and `docs/90-agent/reports/2026-10-19-memory-vs-pstack.md` beyond pick/why (brief: do not redo); `lib/context.js`, `lib/dirty.js`, `lib/phone.js` internals (H5 byte counts unverified); `hooks/compact.ts` (A3); `skills/*/rationale.md` contents; `profile suggest` output (S7); whole-tree `du` timed out (D1 64 MB unverified).
delegated: skills/fankeel/SKILL.md (sonnet); skills/*/SKILL.md + rationale.md + lib/render.js:636-650 (sonnet); skills/fankeel-land|build|init|survey|audit|verify/SKILL.md + scripts/commit.js + scripts/task.js worktree (sonnet); .claude-plugin/plugin.json + hooks/hooks.json + hooks/budget.js (sonnet); lib/sensitive.js + scripts/commit.js (sonnet); hooks/stop.js + hooks/gate.js + lib/phone.js + lib/handoff.js + profile show (sonnet); hooks/inject.js + lib/registry.js + lib/live.js + lib/render.js render path (sonnet); lib/guard.js + hooks/guard.js + agents/fankeel-brain.md (sonnet); agents/fankeel-brain.md + agents/fankeel-reviewer.md + hooks/*.ts + hooks/brief.js + lib/render.js:710-770 (sonnet); du/.github/tests/evals/scripts/version.js (sonnet); scripts/task.js start + lib/stages.js CLASSES + skills/registry.json + hooks/carry.js + hooks/resume.js (opus); duplicate-phrase grep across skills/ lib/stages.js agents/ docs/90-agent/reference/ CONTRIBUTING.md (sonnet); lib/stages.js ALWAYS/INIT/{{NEXT}} + lib/render.js:156 (sonnet); docs/90-agent/judgements/2026-10-18-cursor-plugins-pstack.md + 2026-11-02-pstack-video-summary.md + docs/03-decisions/2026-10-19-no-unattended-gate.md + 2026-11-03 pick/why (sonnet).
checklist: 1 main SKILL.md S1/S5/S9/S4/S8 — answered. 2 skills duplication/anecdotes/rationale — answered. 3 land/build/init/commit S4-S7 — answered (S7 `profile suggest` output not run). 4 plugin.json/hooks.json/budget.js H1 — answered. 5 sensitive.js H2 — answered. 6 stop.js/gate.js H3/H4/A4 — answered. 7 inject.js/registry.js H5/H6 + diagram a — answered (transcript tail byte sizes not). 8 guard.js/brain.md H7/A1 — answered. 9 agents/mod/brief.js/local paths A2-A4/D5 — answered (compact.ts not). 10 du/CI/evals/version D1-D4 — answered (whole-tree du timed out). 11 route picker/registry/carry/resume — answered. 12 duplicate edges — answered. 13 stages.js S9 — answered. 14 prior judgements — answered.
ask human:
  - q: 主 SKILL.md（66.7 KB）與七個 stage SKILL.md 要不要瘦身成「程序＋gate」，把敘事、量測數字與 rationale.md 搬到 docs/90-agent/reference？
    option: 瘦身 (assumed)
      pro: 每個 session 少載約 40 KB、每站少 5–20 KB，重複的十段樣板只剩一份。
      con: 作者刻意留在模型眼前的「為什麼」離開 skill，行為可能退化（SKILL.md:99 自述 short form 不是唯一版本）。
    option: 維持現狀 → pick 變 A：路徑與文字都不動
      pro: 零風險，不打擾已經校準過的行為。
      con: 審查指出的重複段落、過時數字、沒人載入的 30 KB 全留著。
    option: 只去重、不搬敘事 → pick 仍 D，但只做 S3/S8（樣板單一來源、數字換成指令或日期）
      pro: 改動小，一次 commit。
      con: 66.7 KB 的入口不變。
    reason: 文字密度是作者對模型行為的風格賭注，沒有檔案或指令能替使用者決定。
  - q: brain 的「`git commit`／`git add` 是拒絕你的」要變成 hook 的機械拒絕，還是保留為文字？
    option: hooks/guard.js 為 fankeel-brain 加 git commit/add 的 deny (assumed)
      pro: agents/fankeel-brain.md:139 的句子變成真的。
      con: brain 多一處會被擋的地方，land 站若需 brain 自己 commit 要另開口。
    option: 保留文字、改寫成「不要 commit」→ A1 處置變成只改字
      pro: 零程式碼。
      con: 審查 A1「只是文字」會一直成立。
    reason: 要不要把一條規範升級為機械限制，是使用者對 brain 信任程度的決定。
  - q: budget.js 要不要只在手機接上（attach.json 存在）時才寫 chat.jsonl？
    option: 只在接上時寫 (assumed)
      pro: 沒接手機的 session 每次工具呼叫少兩次帶鎖寫檔。
      con: 中途接上手機時看不到之前的工具步驟。
    option: 維持一律寫 → H1 處置變 reject（視為刻意設計）
      pro: 手機接上就看到全程。
      con: 每次工具呼叫兩個 node 程序加兩次鎖寫，與手機無關的 session 也付。
    option: 加 profile 鍵開關 → H1 變「加一個鍵」
      pro: 兩種行為都保留。
      con: profile 多一鍵。
    reason: 這是手機體驗的取捨，程式碼只能告訴我代價，不能告訴我偏好。
  - q: docs/90-agent/reports（23 MB）與 docs/99-archive（19 MB）要不要離開 plugin 的來源樹？
    option: 搬到另一個 repo 或 git-lfs (assumed)
      pro: 每次 plugin install/update 的快取少 42 MB。
      con: judgement 與 report 之間的相對連結要改。
    option: 維持現狀，只用發版 clone（README.md:24 已建議）→ D1 處置變 reject
      pro: 不搬任何檔案。
      con: GitHub marketplace 來源仍複製整個 tree。
    option: 只搬 evidence/ 子目錄 → D1 變部分處理
      pro: 最大的一塊先走。
      con: archive 的 19 MB 還在。
    reason: 歷史紀錄放哪裡是使用者對專案記憶的決定，不是程式碼能回答的。

## 白話

fankeel 不必改成 pstack 那種「一個模式入口、臨場組合技能」的樣子；該學的只有它的文字很短、用到才讀。打個比方：pstack 像一本薄薄的菜單，點什麼現做；fankeel 像一條有閘門的生產線，每一站有人檢查。生產線的閘門、守衛、跨視窗接手、手機遙控，pstack 全沒有，改過去就是把這些拆掉。而且 fankeel 選路早就有菜單：三種任務等級各對一條路。真正重的是說明書——入口那份 66 KB、每站 9 到 43 KB、十份一字不差的樣板、三份沒人讀的 30 KB 理由書。審查的 27 條裡 11 條對、12 條半對、4 條不對，最常錯在引用的行號與數字。建議：路徑與鉤子不動，只替說明書減重，其餘逐條和你討論。

## Summary

### 第一部分：入口形狀——fankeel 對 pstack，一機制一列

| 機制 | pstack（10-18 判斷書 :129-137、本簡報） | fankeel（今日讀碼） |
|---|---|---|
| 入口 | `/pstack:poteto-mode <任務>` 每次手打；Claude Code 內無常駐，Cursor 才是 custom mode | `/fankeel` 載入 `skills/fankeel/SKILL.md` 66,714 B（1,107 行）一次；之後 `hooks/inject.js:287-292` 每個 prompt 注入 `render()` 約 2.1 KB（design 裸量測 2,095 B；含鄰居、so far、facts 行約 2.1–3 KB） |
| 選路 | 模型讀需求對 23 本 playbook，步驗逐字進 todo，可 `skip: <reason>` | 模型選 class（`lib/stages.js:499-511`：spike=survey,build；bounded=survey,design,build,verify,land；architectural=全七站）或手寫 `--route`，否則 `class.default`，再否則七站（`scripts/task.js:604-623`）；不從任務文字推斷；ratchet 單向（SKILL.md:285-290） |
| 站內程序 | playbook 10–155 行 | stage SKILL.md 8,909–43,490 B，一站載一次（主控 Skill load；brain 由 `lib/render.js:643` 指去讀） |
| 呼叫其他技能 | 觸發條件路由到 how/why/blast-radius/swarm/arena…，模型自行 `/名稱` | 子代理（reader/reviewer/implementer/mutator…）由 stage skill 規定何時派；lens 以 profile 鍵（`verify.blast`、`sensitive.review`）開關；helper skill（ask/explain/phone/station/weekly/upgrade/retro-all）使用者手打 |
| 原則 | 24 個 `principle-*` 葉檔 9–34 行，索引內嵌，用到才讀 | ALWAYS 4 條 785 字 + 每站 7–9 條 471–970 字（`lib/stages.js:124-129`、STAGES），每 prompt 重注入 |
| 站末 gate | 無（「never block on the human」） | AskUserQuestion + `hooks/gate.js`：驗形狀、去重、station 等答（`gate.station` 整數才等 :136-137）、預答放行（:220；決策 2026-11-03-preanswered-gate.md:8，push/刪除/merge/外部程式照停） |
| 跨 session | 無 | registry + `hooks/carry.js` 認養孤兒任務 + handoff |
| 守衛 | 無 hook | `hooks/guard.js`：read-only 代理的寫檔指令 deny（:92-97）、受控站主控寫檔 refuse（:134-144）、預答停點 ask（:146-148）、brain Write refuse（:156-161） |
| 預算／並行 | 無 | `hooks/budget.js` 子代理 token 上限；`dispatch-gate.js` inflight |
| 手機／監控站 | 無 | `hooks/stop.js:66-67` phone hold；station 答案檔 |

**D 具體會改哪些檔**：`skills/fankeel/SKILL.md`（保留 :251-448 路徑程序、:654-785 入口與提問、:1074 scope guard；:18-240、:787-1073 的敘事搬去 `docs/90-agent/reference/`）；七個 `skills/fankeel-<stage>/SKILL.md` 的「One path／No fallback／missing script」三段改為一處（`lib/stages.js` 的一條 rule 或 `lib/render.js` 在 brief 內渲染）；`skills/{audit,build,plan}/rationale.md` 搬去 reference（沒有程式載入它們，搬走零行為差異）；`agents/fankeel-brain.md` 的 build 專段（:29,:36,:128-130,:138-140）改由 `lib/render.js:630-660` 依站渲染。**不改**：`lib/stages.js` CLASSES、`hooks/*`、`hooks/gate.js`、registry。

**C 會失去的保證**：gate 形狀與預答放行（gate.js）、read-only 代理寫檔 deny 與受控站寫檔 refuse（guard.js:92-161）、跨 session 認養（carry.js）、子代理 token 上限（budget.js:114-129）、context.md 自動進 brief（render.js:757-765）、手機（stop.js）。pstack 在 Claude Code 只是一個 skill 加 `~/.claude/rules/`，每次要手打，無跨 session 狀態。

**為何不是 B**：B 的前半（加 bug-fix/refactor/perf 路線）在 10-18 已拒（判斷書 :172「以 lens 形式加…不引入 23 本」），且 pstack 這些 playbook 的差異是站內步驐與 lens，不是站的順序；fankeel 的三個 class 已經覆蓋站序的選擇。B 的後半（瘦身 stage skill）正是 D 採納的部分。

### 第二部分：審查逐條

| id | 判定 | path:line | 處置 |
|---|---|---|---|
| S1 | PARTIAL | 1,107 行／66,714 B 對；路徑程序在 :251-448，入口提問程序在 :654-785；「short form, not the only copy」只有 2 處（:99、:603），不是 6 | 討論（q1 瘦身） |
| S2 | PARTIAL | rationale.md 無任何程式載入（lib/scripts/hooks/agents/registry.json 零命中；`lib/render.js:643` 只指 SKILL.md），三檔 30,331 B 對；「Seventeen questions」在 main:431 對；但 survey:139-145 不含「74 surveys／33%」、verify:138-144 不含「11.46×」——那兩行是「researcher／grep 先於 read」與「五萬字元，2026-08-26 量測，刻意四捨五入」；引用數字 unverified | 討論：rationale 搬 reference；量測句有日期是設計（verify:141-142 自述），拒「死重」之說 |
| S3 | CONFIRMED | 「One path」10 檔（ask:21 audit:23 build:22 design:18 init:20 land:18 plan:21 retro-all:16 survey:19 verify:20），7 檔 hash 相同、3 檔只差尾端空行；「No fallback」8 檔；「missing script」9 檔；`context.js add` 7 檔指令相同、引言各異 | 討論：單一來源 |
| S4 | PARTIAL | main:983,989「sonnet 預設，architectural ≥ opus」；survey:136,247、audit:81,236,273、verify:165-166 都是 `dispatch.floor`（同一規則的引用）；verify:325 confirmer 走 opus 是刻意（比被確認的檔高一級）；build:474 講的是 mockup agent（pinned opus），非 confirmer | 討論：main 留一句、他處只引鍵名；拒「矛盾」 |
| S5 | CONFIRMED | main:374-379「the fourth is free…hand off…Nothing else ships a fourth」；land:263-274 卻帶四項（收工、Stay in Land、匯出並回顧、暫停） | 立刻修（main:378 一句補 land 的 匯出並回顧） |
| S6 | PARTIAL | build:53-55 要求在 main 上實作先取得同意；`task.js:690` 只在 `profile.wantsWorktree` 為真時開 worktree（`lib/profile.js:399-405`：true／bounded／architectural）；本 profile worktree=false，故此問在這裡是活的，不是多餘 | 討論：build:53 改成「`start` 已印 `worktree:` 就用它，否則才問」 |
| S7 | PARTIAL | init:68-70 建議 `type(scope): `；build:308、land:299 骨架 `type: what changed`；`commit.js:216-219` 只在 `commit.format` 有設時檢查（此處未設） | 討論：骨架改引 profile 的 commit.format |
| S8 | CONFIRMED | main:832（2.1.314）:944（2.1.302）:446（TokenBar v1.4.1）；init:112（2.1.314）:120（2.1.304）；audit:248「319 pages」；land:202「eighteen places」；survey:162「25 rows」:187「8,000 characters」 | 討論：版本號標記觀察日可留；指 repo 狀態的計數（eighteen places）換成「version.js 發現的全部」 |
| S9 | CONFIRMED | ALWAYS[0] `lib/stages.js:125` 含「3 at least」「the pause」「{{NEXT}}」；`lib/render.js:156` 末站 fallback 'standing the task down' → 「Option one is the approval: standing the task down — `Go to` it or `Wrap up — 收工`」；ALWAYS[2] :127 無定義，定義只在 main:876-877；INIT[1] :158-166 427 字，中文只有標籤 `TODO 全表盤點` | 立刻修 render.js:156 末站句；其餘討論 |
| H1 | CONFIRMED | `plugin.json:75`（PostToolUse）與 :217（PreToolUse）皆無 matcher；`budget.js:48` 無 registry entry 即返；有 entry 則 :52/:56 各 append 一行 chat.jsonl（`lib/phone.js:96-106` 帶鎖＋裁切），無 `isAttached` 檢查 | 討論（q3） |
| H2 | CONFIRMED | `lib/sensitive.js:138,142` spawnSync 無 `timeout`；`scripts/commit.js:301,315` 每次 commit 前跑，無 try/catch | 立刻修（一行加 timeout） |
| H3 | PARTIAL | `stop.js:66` 只在 attach.json 存在時等；上限 `phone.hold`（此處 60；`HOLD_DEFAULT` 1800 :27）；無心跳；但逾時即 detach（`lib/phone.js:165-167`），死手機只卡一回合，非「每回合」 | 討論：預設 1800 降低或加心跳；拒「每回合」 |
| H4 | FALSE | `gate.js:136-137` `gate.station` 非正整數即 return null，本 profile `off` 從不等；有設時上限即該秒數；確無 station 存活檢查 | 拒（鍵即開關、有上限）；可討論心跳 |
| H5 | PARTIAL | 輸出在 `inject.js:287`，之後才是副作用 :299-354；之前有 readSession、readActive、`live.readLive` 掃 `<configDir>/sessions/*.json`（非 `~/.claude/modes/*`）、profileFor、render 內 inspectContext 讀 transcript 尾（位元組數未查）、contextText；claimWrites 的 git status 未追；5 秒 timeout 整段落空屬實 | 討論：量測；考慮先輸出規則再做掃描 |
| H6 | CONFIRMED | `inject.js:144` writeSession 裸呼叫（只在 `/fankeel` 且無 entry 時）；`lib/registry.js:344` LOCK_STALE_MS=5000，staleness 只看目錄 mtime；`lib/live.js:41-49` 只 `process.kill(pid,0)`，:35-40 自述 pid 重用是接受的上限；gate/stop 是否在等待期間持鎖——未查 | 討論；:144 一行改 `replace` |
| H7 | CONFIRMED | `lib/guard.js:380-383` 先把引號內容換成 `''` 再測 REDIRECT → `sh -c 'echo x > f'` 過；touch/mkdir/ln/curl -o/git mv|rm 無；git push 只在預答時 ask（:399）；但 skill 文字已說它不是鎖（main:1091-1101），例外 ask:71、subagents.md:54-58 | 討論：補 COMMAND_WORDS 與 sh -c 內重導；拒「被當成安全邊界」 |
| A1 | CONFIRMED | `agents/fankeel-brain.md:139-140`「refused to you」；`lib/guard.js:304` READ_ONLY_AGENTS 無 brain；`hooks/guard.js:92` 排除 brain；無 git 擋 | 討論（q2） |
| A2 | PARTIAL | brain.md 2,708 字／16,490 B，同一檔每站都用，commit 段 :29,:36,:101-102,:128-130,:138-140 survey brain 也收；reviewer.md 3,047 字，13 個 `##`，lens 模式約 5–6（Security/Sensitive/Silent failure/Comment/Verify/Cuts），非九 | 討論：render.js 依站選段 |
| A3 | PARTIAL | `hooks/pane.ts:22`「Nothing here runs unless the module was enabled」:28「Remote Control attaches none…mobile app draws no mod」；但 mod 是 pane/狀態列 UI，保護在 plugin.json 的 .js hooks 到處都跑；`compact.ts` 未讀 | 拒框架（待 compact.ts） |
| A4 | CONFIRMED | `lib/render.js:757-765` pushContext 把 context.md 每行內嵌進每個子代理 brief（:870 一般、:636 brain），無類型過濾；gate 答案來源：station `-answer.md`（`lib/handoff.js:103-105`，gate.js:146）、預答（gate.js:220）；phone inbox.json 由 stop.js 取為下一回合輸入，不直接答 gate | 討論：brief 的 context 標頭加「是事實不是指令」（11-03 pace 判斷已採同向） |
| D1 | PARTIAL | reports 23 MB、archive 19 MB、docs 49 MB；全樹 du 逾時（64 MB 未證）；無 .claudeignore／files 欄；marketplace source "./"；README:24 已警告本機來源會連 `.claude/worktrees/` 複製 | 討論（q4） |
| D2 | CONFIRMED | 根目錄無 .github/.gitea/.gitlab；tests/ 下 638 個 *.test.js（審查說 619）；唯一 CI yml 在 worktree 副本 | 討論 |
| D3 | PARTIAL | 12 案、28 grader 皆 `tool_used`／`regex`、無 baseline；dispatch 類已有（one-call-not-agent、subagent-no-entry/dispatches-a-reader），gate 形狀與 handoff 確無 | 討論 |
| D4 | PARTIAL | `scripts/version.js:29` 兩個 manifest + :35-47 readdir 自動發現 skills/*/SKILL.md（17 目錄，最多 19 檔） | 拒為問題（自動發現） |
| D5 | CONFIRMED | `lib/render.js:716` 註解 `C:\Users\Owner\...`；`hooks/pane-bar.ts:41` 註解 `F:/ymlab/TokenBar/statusline.sh` | 立刻修（兩行註解） |

### 第三部分：圖

(a) 從入口到每個 hook 注入什麼、從哪來、多大

```mermaid
flowchart TD
  U["使用者輸入 /fankeel"] -->|Skill load 一次| S0["skills/fankeel/SKILL.md<br/>66,714 B / 1,107 行"]
  S0 --> TS["task.js start --class|--route<br/>lib/stages.js:499-511 CLASSES → route"]
  TS --> SK["開站：Read skills/fankeel-&lt;stage&gt;/SKILL.md<br/>8,909–43,490 B，一站一次（brain 由 render.js:643 指去讀）"]
  SS["SessionStart carry.js (5s)<br/>matcher startup|clear|fork"] --> C1["registry.readActive + live.readLive<br/>renderCarry/renderHandoff：平常 0 B；<br/>每個孤兒任務 ~61 B + 69/78 B 框"]
  UP["UserPromptSubmit inject.js (5s)<br/>無 matcher，每個 prompt"] --> R["render() lib/render.js:253-345<br/>輸出於 inject.js:287，所有讀取之後"]
  R --> R1["where：task@stage / route / class<br/>← registry entry"]
  R --> R2["facts: 行 ← .fankeel/context.md<br/>只給路徑與數量，不內嵌"]
  R --> R3["stage rules ← lib/stages.js rulesFor()<br/>ALWAYS 4 條 785 字 + 本站 7–9 條 471–970 字<br/>{{NEXT}} 由 render.js:156 代入"]
  R --> R4["prompt.all / prompt.&lt;stage&gt; ← profile"]
  R --> R5["output shape ← templateFor() ~400 字"]
  R --> OUT["additionalContext ≈ 2.1–3 KB／prompt<br/>（design 裸量測 2,095 B）"]
  PT["PostToolUse AskUserQuestion<br/>resume.js (5s)"] --> RS["renderResume render.js:450-459<br/>where + rulesLines ≈ 同 inject 的規則塊<br/>每答一題一次 (+216 B 離開提示)"]
  SA["SubagentStart brief.js (5s)<br/>無 matcher，每個子代理"] --> B["renderBrief render.js:843-887<br/>header / touched / worktree / RETURN_RULES /<br/>map.md 指標 / context.md 全文內嵌 (:757) /<br/>answered ≤6×~340 字 / 類型行；上限 BRIEF_MAX ~10,000 字"]
  SA --> BB["brain：renderBrainBrief<br/>+ SKILL.md 路徑 (:643) + gate 規則 (:647-651)<br/>agents/fankeel-brain.md 16,490 B 由 Agent 定義帶入"]
  SP["Stop stop.js (1805s)"] --> SPo["attach.json 存在才等 phone.hold 秒（此處 60，預設 1800）<br/>輸出 decision:block + 手機文字；無 additionalContext"]
  PRE["PreToolUse AskUserQuestion<br/>gate.js (605s)"] --> G["gate.station 正整數才等；preanswer :220<br/>輸出 permissionDecision + updatedInput.answers"]
  BUD["Pre/PostToolUse 無 matcher<br/>budget.js ×2 每次工具呼叫"] --> BU["主線：有 registry entry 即寫 chat.jsonl 各 1 行<br/>子代理：token 上限 → deny / additionalContext"]
```

(b) 同一條規則文字出現在兩處以上

```mermaid
graph LR
  M["skills/fankeel/SKILL.md"]
  ST["lib/stages.js"]
  SK["skills/fankeel-&lt;stage&gt;/SKILL.md ×7<br/>(+ask, init, retro-all)"]
  AG["agents/*.md"]
  REF["docs/90-agent/reference/*.md"]
  M ---|"「the constraint wins」main:876 ↔ ALWAYS[2] :127"| ST
  ST ---|"「the constraint wins」:127 ↔ improvement-brief.md:897,903"| REF
  M ---|"class→route 表 main:275-283 ↔ CLASSES :499-511"| ST
  M ---|"gate 三選項形狀 main:365-379 ↔ ALWAYS[0] :125"| ST
  M ---|"(Recommended) main:899 ↔ :68,125,635-720"| ST
  SK ---|"「One path」段 ×10 逐字相同<br/>「No fallback」×8、「missing script」×9"| SK
  SK ---|"context.js add 指令 ×7 ↔<br/>brain.md:61,115 implementer.md:25 judge.md:56"| AG
  SK ---|"dispatch.floor / opus-if-architectural<br/>survey:136,247 audit:81,236,273 verify:165-166 ↔ main:983,989"| M
  AG ---|"run_in_background: false<br/>brain.md:108 judge.md:44 ↔ subagents.md:699"| REF
  SK ---|"(Recommended) land:266 survey:420 ↔ enforcement.md:26"| REF
```

未發現逐字重複的：subagents.md 的散文（六個特徵片段在 agents/ 與 skills/ 零命中，只共用鍵名 `dispatch.inflight`）；CONTRIBUTING.md 的規則（五個片段中只有 `node --test` 在 land:47 命中一次）。

### 建議工作順序

**立刻修（都是一行到一段，仍先給你看）**
1. `lib/sensitive.js:138,142` spawnSync 加 `timeout`（H2）。
2. `lib/render.js:156` 末站 fallback 改成讓 ALWAYS[0] 在 land 讀成「Option one is the approval: `Wrap up — 收工`」（S9）。
3. `skills/fankeel/SKILL.md:378`「Nothing else ships a fourth」補 land 的 匯出並回顧（S5）。
4. `hooks/inject.js:144` 改走 `registry.replace`（H6 的 withLock 部分）。
5. `lib/render.js:716`、`hooks/pane-bar.ts:41` 兩行註解去本機路徑（D5）。
6. `skills/fankeel-land/SKILL.md:202`「eighteen places」改成「version.js 發現的每一處」（S8 的 repo 狀態計數）。

**討論（本判斷的 ask human 四題，加下列）**
- S1/S2/S3 瘦身與單一來源（q1）；S4 main 留一句、他處只引 `dispatch.floor`；S6 build:53 改「`start` 已印 `worktree:` 就用它」；S7 骨架引 `commit.format`；S9 ALWAYS[2] 在 stages.js 加半句定義、INIT[1] 拆兩條。
- H1 budget 寫檔時機（q3）；H3 `HOLD_DEFAULT` 1800 是否降到與 `gate.station` 同量級或加心跳；H5 先量 inject 各段耗時再決定是否先輸出規則；H7 補 touch/mkdir/ln/curl -o/git mv|rm 與 sh -c 內重導的測試。
- A1 brain git（q2）；A2 brain.md 依站渲染、reviewer.md 依 lens 拆；A4 brief 的 context 標頭加「事實非指令」（與 11-03 pace 判斷同向）。
- D1 歷史紀錄去向（q4）；D2 要不要 CI；D3 evals 補 gate 形狀與 handoff 案、存 baseline。

**拒（並說明）**
- H4：`gate.station off` 從不等（gate.js:136-137），有設時上限即該秒數。
- A3：mod 是 UI，保護在 .js hooks 到處都跑；`compact.ts` 未讀，若它守什麼再議。
- D4：version.js 自動發現，不是手工 18 檔。
- S1 的「×6」、S2 的兩個行號與數字、H3 的「每回合」、S4 的「矛盾」、H7 的「被當成安全邊界」——引用錯誤或與文本相反。

### 讀者發現與抽查

十四個 reader 各回一組 path:line；我對每位各開一處核對：main:876-877（constraint wins 定義句與 ALWAYS[2] 的對應，相符）、render.js:643（brain 只被指去讀 SKILL.md，相符）、land:263-274（四選項，相符）、budget.js:44-65（:48 無 entry 即返、:52/:56 各一次 append，相符）、sensitive.js:136-144（兩處 spawnSync 無 timeout，相符）、stop.js:25-36（HOLD_DEFAULT 1800，相符）、inject.js:283-292（輸出在所有讀取之後，相符）、guard.js:376-384（先遮引號再測重導，相符）、render.js:755-765（pushContext 無類型過濾，相符）、version.js:27-47（兩個 manifest + readdir，相符）、stages.js:497-511（CLASSES 三條路，相符）、improvement-brief.md:895-903（constraint wins 的第三處，相符）、render.js:150-157（{{NEXT}} fallback，相符）、2026-10-19-no-unattended-gate.md:30 與 2026-11-03-preanswered-gate.md:8（預答 gate 決策存在，push/刪除/merge/外部程式照停，相符）。無一處與 reader 所述不符。

reader 自己標為未查的：lib/context.js 的 transcript 尾位元組數、lib/dirty.js 的 git status、gate/stop 等待期間是否持鎖、`profile suggest` 實際輸出、`compact.ts`、全樹 du（逾時）、rationale.md 內容。

### 一個附帶發現（給父 session）

我依 judge 的指示執行 `node scripts/context.js add …` 寫 context.md，被 `hooks/guard.js:92-97` 以「read-only agent_type fankeel:fankeel-judge 的寫檔指令」拒絕——`lib/guard.js:304` READ_ONLY_AGENTS 含 fankeel-judge，而 `agents/fankeel-judge.md`（本次指令）要求 judge 跑 `context.js add`。兩者其一要改；我沒有繞過。下列十條事實因此未入 context.md，請父 session 代加：
1. `scripts/task.js:604` — 路徑只來自 --class（CLASSES stages.js:499-511）、--route、class.default，否則七站；不從任務文字推斷。
2. `hooks/inject.js:287` — 每 prompt 注入 = render()：where + facts 指標 + ALWAYS 785 字 + 本站 471–970 字 + template ~400；design 裸量 2,095 B；輸出在所有讀取之後、副作用之前。
3. `lib/render.js:757` — brief.js 把 context.md 每行內嵌進每個子代理 brief，無類型過濲；brain 只被指去讀 stage SKILL.md（:643）。
4. `hooks/budget.js:48` — Pre/PostToolUse 皆無 matcher；無 registry entry 即返；有 entry 每事件 append 一行 chat.jsonl，無 isAttached 檢查。
5. `lib/sensitive.js:138` — :138,:142 spawnSync git 無 timeout；commit.js:301,315 每次 commit 前跑，無 try/catch。
6. `hooks/stop.js:66` — 只在 attach.json 存在時等 phone.hold 秒（此處 60，HOLD_DEFAULT 1800 :27）；逾時即 detach；gate.js:136-137 gate.station 非正整數不等。
7. `lib/guard.js:304` — READ_ONLY_AGENTS 無 brain；brain.md:139 的 git 拒絕只是文字；writesFiles :380-383 先遮引號，`sh -c 'echo x > f'` 過。
8. `lib/render.js:156` — {{NEXT}} 末站 fallback 'standing the task down'，ALWAYS[0] 在 land 讀成「approval: standing the task down — Go to it or Wrap up」。
9. `lib/render.js:643` — rationale.md 三檔 30,331 B 無程式載入；「One path」×10、「No fallback」×8、「missing script」×9 逐字相同；main SKILL.md 1,107 行 66,714 B，「short form, not the only copy」2 處非 6。
10. `skills/fankeel-land/SKILL.md:263` — main:378「Nothing else ships a fourth」與 land 四選項衝突。

## 人類的回答

answered: 2026-11-04T11:30:59.017Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 主 SKILL.md（66.7 KB）與七個 stage SKILL.md 要不要瘦身成「程序＋gate」，把敘事、量測數字與 rationale.md 搬到 docs/90-agent/reference？ | 瘦身 | 瘦身 | 照 pick: |
| brain 的「`git commit`／`git add` 是拒絕你的」要變成 hook 的機械拒絕，還是保留為文字？ | hooks/guard.js 為 fankeel-brain 加 git commit/add 的 deny | hooks/guard.js 為 fankeel-brain 加 git commit/add 的 deny | 照 pick: |
| budget.js 要不要只在手機接上（attach.json 存在）時才寫 chat.jsonl？ | 只在接上時寫 | 只在接上時寫 | 照 pick: |
| docs/90-agent/reports（23 MB）與 docs/99-archive（19 MB）要不要離開 plugin 的來源樹？ | 搬到另一個 repo 或 git-lfs | 我不太懂這邊 為甚麼 ARCHIVE 和 REPORTS 會影響? | 分支外 |
decision: 分支外 — 第二次 /fankeel-ask 帶 --record F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-04-review-findings-pstack-compose.md

