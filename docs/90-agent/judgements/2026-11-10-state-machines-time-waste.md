---
judged: 2026-11-10T13:44:28.699Z
model: fable 5.2
agent: fankeel-judge
task: "審查兩段外部 prompt（隱性狀態機、session 工具呼叫計時）並與 fankeel 比對，不融合"
session: e448b7c4-aa3f-4dab-b859-a91d8f0c7134
stage: survey
human: yes
---

# 74 — 兩段外部 prompt（隱性狀態機、session 工具呼叫計時）對 fankeel 值不值得收

## Question

# 74 — 兩段外部 prompt（隱性狀態機、session 工具呼叫計時）對 fankeel 值不值得收

html: yes

## Question

使用者貼了兩段在社群流傳的 prompt，要先審查、比對、討論，**不要馬上融合進 fankeel**。請判斷每一段對 fankeel 的價值，以及若要收，收成什麼形狀。

**Prompt 1（隱性狀態機）**，原文：

> "Find all of the implicit state machines in my app. Make the best decision that will elevate all three: the user experience (UX), developer experience (DX), and agent experience (AX) always, without breaking anything."

**Prompt 2（找出在這個 repo 浪費時間的地方）**，原文：

> Find where you waste time in this repo.
> 1. Read your session logs for this repo in ~/.claude/projects/ (last 90 days).
> 2. Time every tool call: tool_result timestamp minus its tool_use timestamp. Dedupe by tool_use id. Cap single waits at 15 min.
> 3. Group Bash calls by what they run (typecheck, tests, build, lint, install, git, sleep). Show hours, count, median, p90.
> 4. Check CLAUDE .md / AGENTS .md for rules that make you run slow commands more often than needed.
> Don't change code yet.

要回答的：

1. 每段 prompt 的主張是什麼、哪裡站得住、哪裡是口號（例如 Prompt 1 的「always, without breaking anything」、「best decision」沒有可失敗的準則）。
2. fankeel 現在已經有什麼等價或部分等價的東西（路徑:行），差在哪。
3. 對 fankeel 自己這個 repo，Prompt 2 的量測**實際跑一次**會看到什麼：請派一位 reader 只讀地量 `C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl`（近 90 天，含 `subagents/` 子目錄可另列），照 Prompt 2 的第 2、3 步算出各類 Bash 的小時數、次數、中位數、p90，並列出最慢的前 10 種指令。這個數字決定收不收第二段：若時間主要花在 fankeel 自己的 suite 或 await，那它是 fankeel 的診斷工具該有的東西；若分散、無明顯熱點，收它只是多一個報表。reader 不寫任何檔（輸出貼回即可），不改 code。
4. 第 4 步：讀 `CLAUDE.md`、`F:/ymlab/CLAUDE.md`（若有）、`C:/Users/user/.claude/projects/F--ymlab-fankeel/memory/` 裡與跑 suite 相關的規則（例如「Release on every fankeel change」要求每次跑 full suite），配合第 3 題的數字，判斷有沒有規則讓慢指令跑得比需要的多。
5. Prompt 1 套到 fankeel：fankeel 自己有哪些「隱性狀態機」（散在 flag／時間戳欄位裡、沒有明確轉移表的狀態，例如 registry 的 leavingAt/awayAt/preanswer、await.js 的狀態、gate 的 pending 狀態）？它當作一個 audit lens 或 survey 的一個問題有沒有價值，還是 fankeel 的 route 本身已是顯式狀態機、這段只是口號？

### Options

- **A. 兩段都不收** — fankeel 已有等價物，或價值不足。
- **B. 只收 Prompt 2，做成一次性量測** — 跑一次、出一份報告歸檔、依報告開 TODO，不做成常駐功能。
- **C. 收 Prompt 2 成常駐工具** — 例如一支 `scripts/` 腳本或 station 頁，加第 4 步的規則檢查（可能併入 slimmer／input-check 或 retro-all）。
- **D. 收 Prompt 1 成一個 lens** — 例如 audit 或 verify 的 reviewer 多一個「隱性狀態機」lens，帶可失敗的準則（不是 UX/DX/AX 口號）。
- 也可以組合（例如 B+D），或你提出別的。

這是開放題：請把名詞換成動詞（「狀態機」→「把散落的狀態收成一張轉移表」、「計時」→「從紀錄量出等待」），再從別的領域借一兩個做法當候選（例如 SRE 的 toil 量測、精實的 value stream mapping、編譯器的 profile-guided optimisation），寫明借的是哪個做法；借做法，不扮角色。最後收斂到一個 `pick:`。

## Background

- 使用者明確說「不要馬上融合進 fankeel，先做比對」：本次只判斷與討論，不開實作。
- fankeel 長期方向是長成一整套工具（memory: fankeel-whole-suite-direction），判斷若落在「交給外部工具」請明說。
- fankeel 的 route（survey→design→plan→build→verify→audit→land）由 `scripts/task.js` 管，是顯式狀態機；2026-09-02 有一份 `docs/90-agent/reports/2026-09-02-process-state-review.md` 第 72 行起「### A. 狀態機本身：只有集合檢查，沒有順序，也沒有棘輪」。
- 已有的量測／讀 transcript 的東西（請 reader 確認現況）：`scripts/conversation.js`（retro 讀 transcript）、`.fankeel/build/ask/measure-sessions.js`（一次性量 stage 時長的舊腳本，DIR 寫死 `C:/Users/Owner/...` 已過時）、station 的花費頁、`fankeel-slimmer` 與 `scripts/input-check.js`（瘦身每輪讀的 CLAUDE.md／MEMORY.md）、`fankeel-retro-all`。
- 相關的舊判決（brief 在 `.fankeel/build/ask/`，判決在 `docs/90-agent/judgements/`）：`1-land-slow`、`1-suite-parallel`、`1-plan-stage-duration`、`42-uncle-bob-measure-not-read`、`46-verify-bounce-small-fix`、`2026-11-08-agent-teams-for-fankeel.md:131`（await.js 的 handoff/stalled/lost/timeout 狀態機，`scripts/await.js:59`）。

why.js 列出的相關列（`狀態機`）：

```
2026-11-08  判決  docs/90-agent/judgements/2026-11-08-agent-teams-for-fankeel.md:131  - **等同事**:await.js 的 handoff/stalled/lost/timeout 狀態機(`scripts/await.js:59`)。
2026-11-04  紀錄  docs/90-agent/records/task-20261104T200130/survey.md:59  class: bounded — …若改成新的離開狀態機取代 leavingAt/awayAt/preanswer，或做推送通知…
2026-09-02  報告  docs/90-agent/reports/2026-09-02-process-state-review.md:72  ### A. 狀態機本身：只有集合檢查，沒有順序，也沒有棘輪
```

why.js 列出的相關列（`tool_use timestamp`）：

```
2026-11-04  現行  docs/90-agent/reference/subagents.md:647  in an unanswered `tool_use`, or in a shell result saying the command still runs in the background (`backgroundedShell`, …
2026-10-30  現行  docs/90-agent/reference/station.md:568  `tool_use`, every `tool_use` it made has its `tool_result`, and that line …
2026-11-07  封存  docs/99-archive/2026-11-07-patrol-2-b-await.md:65  （await 的 tool_use/tool_result 時間戳測試樣本）
```

## Paths to read

- `F:/ymlab/fankeel/CLAUDE.md`、`F:/ymlab/CLAUDE.md`（若存在）
- `C:/Users/user/.claude/projects/F--ymlab-fankeel/memory/MEMORY.md` 與 `fankeel-release-every-change.md`
- `C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl`（量測用，只讀）
- `F:/ymlab/fankeel/scripts/task.js`、`scripts/await.js`、`scripts/conversation.js`、`scripts/input-check.js`
- `F:/ymlab/fankeel/docs/90-agent/reports/2026-09-02-process-state-review.md`
- `F:/ymlab/fankeel/.fankeel/build/ask/measure-sessions.js`
- 上列舊判決

## What counts as an answer

- 每段 prompt 一個明確結論（收／不收／收成什麼），附 fankeel 現有等價物的 path:line。
- Prompt 2 必須附實測數字（小時、次數、中位數、p90 的表，最慢前 10 種指令），不是推測。
- 第 4 步若找到讓慢指令多跑的規則，指名規則原文與它造成的估計時數。
- 不開實作、不改 code；若建議收，寫成下一步可以開的 TODO 標題與完成條件，讓使用者討論後再決定。

## Answer shape

七個欄位（`ask human:` 最後），然後 `## 白話`（600 字內，繁體中文），然後 `## Summary`：含一張「prompt 主張 × fankeel 現有 × 差距 × 建議」比較表，以及 Prompt 2 的實測表；可用 ```chartroom 圖畫出各類 Bash 的時數。

## Answer

pick: C 的縮小版，且不選 D — Prompt 2 收成既有 `scripts/sessions.js` 的 `--waits` 輸出（照 fankeel 的情況重寫算法，不做 station 頁、不進每輪注入）；Prompt 1 不收成 lens，本次清點當一次性報告；兩段本次都只列 TODO 候選，不實作。
why: 實測只涵蓋 31 天（最早 2026-10-10）：suite 佔 Bash 等待 34.9%（主）與 33.1%（子），加背景補回共約 52.4 h；suite 加 `node --test` 約佔一半，熱點集中在 fankeel 自己的測試，符合 brief 的「診斷工具該有」條件。
原文算法在此會算錯：1736 個背景指令只算到約 1 秒（await 0.81 h 對補回後 128.91 h；suite 7.71 h 對另加 18.20 h），且此 repo 沒有 CLAUDE.md，規則在 memory 與 skill；所以只能收成程式，不能照抄 prompt。
現況沒有等價物：唯一做 result 減 use 的是 `lib/detail.js:689-705`（只認 AskUserQuestion）；`measure-sessions.js` 不讀時間戳也跑不起來；近三週四份判決各自手量。
規則：docs-only land 仍付一次完整 suite（memory `fankeel-release-every-change.md:17`），30 天 19 次純 .md release，估約 2 h，只佔 suite 約 4%；較大的是 273 次 `--fast`（約 15.4 h），其中多少是重複要按 sha 分組才知道，本次未量。
Prompt 1：await、todo、子代理存活已是單一函式；真散的只有 away 欄位、gate pending、route 重入，後者 09-02 已查到且四項中三項未修，缺的是修不是找。另：lens reader 對 `agents/fankeel-reviewer.md:77-83` 的轉述比原文寬（原文講的是追不到呼叫者的假設不報）。
would flip if: 按 sha 分組後若同一棵樹的重複 suite 佔 suite 時數三成以上，重心從加量測改成直接改規則；若 suite 單次已降到 2 分鐘內，B 就夠。
若 Claude Code 的紀錄保留期改不了而又要看超過 31 天的趨勢，就得加定期存檔，形狀會接近完整的 C。
unread: `F:/ymlab/fankeel/CLAUDE.md`、`F:/ymlab/CLAUDE.md`（reader 以 ls 確認都不存在，`C:/Users/user/.claude/CLAUDE.md` 也不存在）；`MEMORY.md`（reader 未另開，索引已在 context）；`.fankeel/build/ask/` 下五份舊 brief（只讀了判決檔）；`docs/99-archive/2026-11-07-patrol-2-b-await.md:65`（why.js 列出但未開）；`skills/fankeel-land/SKILL.md:110-250`（reader 未讀這段）。
delegated: opus — `C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl`（164 檔）與其下 `subagents/*.jsonl`（4232 檔）、同名開頭的鄰近目錄。sonnet（規則）— memory 的 `fankeel-release-every-change.md`、`fankeel-browser-chrome-path.md`、`gitea-push-twice.md`、`fankeel-shared-checkout-branches.md`，`skills/fankeel-{plan,build,verify,land}/SKILL.md`，`agents/fankeel-{brain,mutator,reviewer}.md`，`scripts/suite.js`，`package.json`。sonnet（route）— `docs/90-agent/reports/2026-09-02-process-state-review.md`、`scripts/task.js`、`lib/stages.js`、`lib/registry.js`。sonnet（狀態清點）— `scripts/await.js`、`lib/handoff.js`、`lib/registry.js`、`hooks/gate.js`、`hooks/guard.js`、`lib/guard.js`、`lib/stop.js`、`hooks/inject.js`、`hooks/compact.ts`、`lib/mobile.js`、`lib/station.js`、`lib/todo.js`、`lib/detail.js`、`docs/90-agent/records/task-20261104T200130/survey.md` 與 `design.md`、`docs/03-decisions/2026-11-05-away-entrance.md`。sonnet（現有量測）— `scripts/conversation.js`、`lib/conversation.js`、`.fankeel/build/ask/measure-sessions.js`、`scripts/sessions.js`、`scripts/input-check.js`、`agents/fankeel-slimmer.md`、`agents/fankeel-retro.md`、`skills/fankeel-retro-all/SKILL.md`、`lib/spendrange.js`、`lib/usage.js`、`lib/detail.js`、`lib/replay.js`、`lib/suite.js`、`docs/90-agent/reference/station.md`、`subagents.md`。sonnet（舊判決）— `docs/90-agent/judgements/` 的 `2026-10-21-land-slow.md`、`2026-11-03-suite-parallel.md`、`2026-10-21-plan-stage-duration.md`、`2026-10-28-uncle-bob-measure-not-read.md`、`2026-10-31-verify-bounce-small-fix.md`、`2026-11-08-agent-teams-for-fankeel.md`，`scripts/why.js`。sonnet（lens）— `agents/fankeel-reviewer.md`、`lib/lenses.js`、`scripts/lenses.js`、`skills/fankeel-{audit,verify,build,survey,design}/SKILL.md`、`tests/agents.test.js`。sonnet（格式）— `docs/90-agent/reference/plain-language.md`、`lib/chartroom/README.md`、`lib/chartroom/core/fields.js`、`format.js`、`validate.js`、`lib/board.js`、`scripts/board.js`、`lib/judgepage.js`、`agents/fankeel-judge.md`。
checklist: 1 transcript 實測 — answered（只有 31 天，趨勢無法回答）。2 讓慢指令多跑的規則 — answered（無 CLAUDE.md，規則在 memory 與 skill）。3 route 是否顯式 — answered（部分顯式）。4 隱性狀態機清點 — answered。5 現有量測等價物 — answered（沒有）。6 舊判決 — answered。7 lens 形狀與 survey 問題 — answered（一處轉述偏寬）。8 白話規則與 chartroom 格式 — answered（沒有長條圖種類，用節點矩形畫，檢查器回 ok）。
ask human:
  - q: 這個量測你想要常駐，還是量這一次就夠？
    option: 量這一次就夠 → pick 變成 B：本判決的表就是報告，只開「docs-only land 免跑整套」與「數同一棵樹跑了幾次 suite」兩個 TODO，不加 `--waits`。
      pro: 不多一段要維護、要測試的程式，suite 也不會因此再變長。
      con: 下次有人問時間花去哪，仍得像前四份判決一樣手寫腳本，背景指令很容易再算錯一次。
    option: 在 sessions.js 加 --waits (assumed)
      pro: 重用既有的讀檔函式，一道指令就能在改規則前後各量一次，確認改動有沒有效。
      con: 多一段程式與測試；沒人定期看的話就只是多一張表。
    option: 做成 station 的一頁 → pick 變成完整的 C：花費頁旁多一個「等待」分頁，含趨勢。
      pro: 不用下指令就看得到，還能和花費擺在一起比。
      con: 工最大，而且紀錄只留 31 天，趨勢要另外存檔才畫得出來。
    reason: 這是你想養多少常駐功能的偏好；檔案只能說明這個需求出現過四次，不能替你決定值不值得養。
  - q: 「離開／回來」的狀態，在你的畫面上出過錯嗎（例如人回來了還被當成離開、問題被扣住沒出現）？
    option: 沒有出過錯 (assumed)
      pro: 維持 11 月 5 日保留這幾個欄位的決定，不動穩定的程式。
      con: 約十個讀取點各讀各的欄位，之後每加一個讀取點都可能讀錯組合。
    option: 出過錯 → pick 多一項：把 away 候選升為正式 TODO（收成一個推導函式加全組合測試），仍不設常設 lens。
      pro: 用一個函式和一張表統一十處判斷，讀錯的組合會被測試抓到。
      con: 11 月 4 日的 survey 把這種改法列為架構級，工不小。
    reason: 這是你在自己螢幕上看到的現象；紀錄、判決與報告裡找不到歸因到這組欄位的 bug。

## 白話

第二段值得收，但只收成一支小工具；第一段不收成常設檢查，這次的清點結果留著討論就好，兩段這次都不動程式。
第二段像看電費單：先知道哪台電器最耗電，再決定關哪台。讀取員量了近 31 天的紀錄，整套測試合計跑了約 52 小時，光是看得到的部分就佔指令等待的三分之一，熱點很集中。
但原文的算法在這裡會算錯。丟到背景跑的指令它幾乎看不到，等子代理的 129 小時只算到不到 1 小時；紀錄也只留 31 天，不是 90 天。所以要收就得照 fankeel 的情況重寫。
「只改文件也要跑整套測試」確實多跑了，30 天約 19 次、約 2 小時，但只佔一小部分。
第一段像盤點家裡哪幾個開關其實連動。讀取員找到三處真正散開的狀態：一處九月就查到還沒修完，一處你十一月才決定保留，沒有新發現，所以不值得每次審查都查。

## Summary

### 1. 比較表：prompt 主張、fankeel 現有、差距、建議

| 項目 | prompt 的主張 | fankeel 現有（path:line） | 差距 | 建議 |
|---|---|---|---|---|
| P1 找出所有隱性狀態機 | 程式裡有散在旗標與時間戳的狀態，值得找出來 | 狀態宣告在 `lib/stages.js:475`、`:491`；不在 route 上就拒絕在 `scripts/task.js:950-954`；await 是單一純函式 `lib/handoff.js:956-983`；todo 在 `lib/todo.js:315-317`；子代理存活在 `lib/detail.js:1048-1060`；09-02 報告 `docs/90-agent/reports/2026-09-02-process-state-review.md:72-92` | 沒有任何 lens 或 survey 問題問「狀態是否散落」；整個 repo 真正散的只有三處 | 不收成 lens；清點表留在本判決 |
| P1 「best decision、elevate UX/DX/AX always、without breaking anything」 | 一次同時提升三種體驗且不弄壞任何東西 | reviewer 的每條 finding 要能寫成「fails when 輸入，得到錯誤結果」（reader 引 `agents/fankeel-reviewer.md:295-299`）；DX 與 AX 在 skills、agents、reference 裡出現零次 | 沒有可以失敗的準則；把「找」和「改」綁在同一句，而 fankeel 用 gate 把兩者分開 | 不收 |
| P2 讀 90 天 session log | 紀錄裡有每次工具呼叫的時間 | 共用讀檔函式 `lib/usage.js:400`；`scripts/sessions.js:4-8` | 本機只留 31 天 | 收；輸出第一行印實際涵蓋期間 |
| P2 result 減 use、依 id 去重、單次封頂 15 分 | 這樣就量得出等待 | `lib/detail.js:689-705`（只算 AskUserQuestion）；`lib/detail.js:140`（只留 task.js 呼叫）；`lib/shells.js:77-88`（背景 shell 配對）；`lib/suite.js:284-298`（suite 自己記 ms 與最慢十檔） | 沒有程式對 Bash 做這個減法；原文不處理背景指令，也把等人和等機器混在一起 | 收成 `sessions.js --waits` |
| P2 Bash 依用途分組 | typecheck、tests、build、lint、install、git、sleep | 無 | 原文的類別在此幾乎是零（install 7 次、typecheck／lint／build 5 次）；這裡的熱點是 suite、await、畫面擷取、claude 指令 | 類別照 fankeel 的指令重訂 |
| P2 查 CLAUDE.md／AGENTS.md 的規則 | 規則會讓慢指令多跑 | `scripts/input-check.js:238-277` 只查大小與 token；`agents/fankeel-slimmer.md:18-47`；`agents/fankeel-retro.md:31-56`（靠閱讀，不計時） | 此 repo 沒有 CLAUDE.md，規則在 memory 與 skill；沒有任何東西查這件事 | 不做成文字檢查；改成一個可數的量：同一棵樹跑了幾次 suite |
| P2 Don't change code yet | 先量再改 | 與 `docs/90-agent/judgements/2026-10-28-uncle-bob-measure-not-read.md:64` 的立場一致 | 無 | 已符合 |

這個判斷不是「交給外部工具」：建議是把量測做進 fankeel 自己的腳本，外部 prompt 不照抄。

### 2. 兩段 prompt 哪裡站得住、哪裡是口號

**Prompt 1。** 站得住的是動詞：把散落的狀態收成一張轉移表。口號有四處。「Find all」沒有邊界，也無法驗證找完了沒。「best decision」沒說拿什麼比。「elevate all three … always」否認了取捨的存在。「without breaking anything」是願望，不是測試。它還在同一句裡授權直接改動，fankeel 的做法是先查、過 gate、再改。

**Prompt 2。** 站得住的有三點：紀錄確實帶時間戳（reader 配對了 83,563 次呼叫，零筆負值）；先量不改；規則會造成多跑這個方向是對的。在 fankeel 上會出錯的有五點：

1. 背景指令一秒就回，照原文算法幾乎量不到。主 session 有 1736 個。
2. 15 分封頂把等人的時間削掉 133 小時，而且等人和等機器不該放同一張表。
3. 中位數在這裡沒用：suite 的中位數是 1 秒，因為 `--check` 和背景啟動都算一次。要看的是時數與 p90。
4. 90 天做不到，只有 31 天。使用者層設定檔裡找不到 `cleanupPeriodDays`，推定是預設值。
5. 它只量工具等待。主 session 的 Bash 只佔活動時數 6.1%；`docs/90-agent/judgements/2026-10-21-plan-stage-duration.md:58` 早已量出 plan 的時間主要是模型自己在寫。

### 3. Prompt 2 實測

Reader（opus）用一段不落地的行內腳本量。我另外用自己寫的短腳本重算了分類表，主要數字到小數第二位都相同。兩次執行之間本 session 的紀錄還在長，所以子代理的「其他」差 0.02 h。

**涵蓋範圍**

| 集合 | 檔數 | 配對呼叫 | 未配對 | 活動時數 | 封頂筆數 | 封頂後總時數 | 未封頂總時數 |
|---|---|---|---|---|---|---|---|
| 主 session | 164 | 20104 | 0 | 360.01 | 92 | 95.73 | 228.88 |
| 子代理 | 4232 | 63459 | 2 | 253.41 | 8 | 136.26 | 138.61 |

最早 2026-10-10T20:32，最晚 2026-11-10T13:31。「近 30 天對前 60 天」的趨勢因此是空的。

**依工具（封頂後）**

| 工具 | 主：時數／次數／中位秒／p90 秒 | 子：時數／次數／中位秒／p90 秒 |
|---|---|---|
| AskUserQuestion（等人） | 63.99／1374／62／574，88 筆被封頂，最長 49744 秒 | 0 |
| Bash | 22.00／12028／1／6 | 68.97／35816／1／7 |
| Agent | 7.70／1872／4／23 | 55.01／2324／61／176 |
| Edit | 0.45 | 6.02 |
| Read | 0.05 以下 | 2.17 |
| 其他 | MCP 0.59、SendMessage 0.58、Write 0.12、PowerShell 0.08（88 次） | SubagentHandback 1.74、Write 0.96、Grep 0.91 |

**Bash 依用途（前景，封頂 15 分；PowerShell 併入）**

| 類別 | 主：時數 | 佔比 | 次數 | 中位秒 | p90 秒 | 最長秒 | 子：時數 | 佔比 | 次數 | 中位秒 | p90 秒 | 最長秒 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| suite | 7.71 | 34.9% | 560 | 1 | 246 | 612 | 22.83 | 33.1% | 669 | 6 | 320 | 603 |
| node --test | 2.83 | 12.8% | 581 | 3 | 34 | 577 | 13.16 | 19.1% | 5492 | 3 | 18 | 900 |
| 畫面擷取／瀏覽器 | 2.05 | 9.3% | 271 | 1 | 13 | 461 | 5.62 | 8.1% | 2273 | 2 | 10 | 581 |
| 其他 | 1.91 | 8.7% | 4022 | 1 | 2 | 182 | 11.74 | 17.0% | 16665 | 1 | 3 | 359 |
| claude 指令 | 1.76 | 8.0% | 176 | 34 | 82 | 169 | 0.08 | 0.1% | 未列 | 未列 | 未列 | 未列 |
| git（不含 push） | 1.55 | 7.0% | 1867 | 2 | 5 | 124 | 8.06 | 11.7% | 7023 | 2 | 7 | 900 |
| await（前景） | 0.81 | 3.6% | 1457 | 1 | 5 | 122 | 0.27 | 0.4% | 288 | 1 | 7 | 121 |
| sleep／輪詢 | 0.32 | 1.5% | 156 | 2 | 11 | 401 | 3.59 | 5.2% | 589 | 2 | 61 | 567 |
| git push | 0.02 | 0.1% | 6 | 未列 | 未列 | 未列 | 0.00 | 0% | 2 | 未列 | 未列 | 未列 |
| install | 0.00 | 0% | 3 | 未列 | 未列 | 未列 | 0.00 | 0% | 4 | 未列 | 未列 | 未列 |
| typecheck／lint／build | 0 | 0% | 0 | – | – | – | 0.00 | 0% | 5 | 未列 | 未列 | 未列 |
| fankeel 小腳本合計 | 約 3.11 | 14.1% | – | – | – | – | 約 3.64 | 5.3% | – | – | – | – |
| 合計 | 22.07 | | 12117 | | | | 68.99 | | 35825 | | | |

「未列」是我的重算只印前 15 列。小腳本合計是總數減去其他各列。子代理兩個 900 秒是封頂值，未封頂分別是 1403 秒（`node --test` station-desktop）與 5645 秒（`git merge-base`／`git cherry`，2026-11-06）。

**最慢的前 10 種指令（依總時數）**

| 名次 | 主 session：種類／時數／次數／中位／p90／最長 | 子代理：種類／時數／次數／中位／p90／最長 |
|---|---|---|
| 1 | suite／7.71／560／1／246／612 | suite／22.83／669／6／320／603 |
| 2 | node --test／2.83／581／3／34／577 | node --test／13.16／5492／3／18／900 |
| 3 | 畫面擷取／2.05／271／1／13／461 | 其他／11.74／16665／1／3／359 |
| 4 | 其他／1.91／4022／1／2／182 | git／8.06／7023／2／7／900 |
| 5 | claude 指令／1.76／176／34／82／169 | 畫面擷取／5.62／2273／2／10／581 |
| 6 | git／1.55／1867／2／5／124 | sleep／輪詢／3.59／589／2／61／567 |
| 7 | task.js／1.19／1149／3／6／76 | gate-check.js／0.91／751／1／2／124 |
| 8 | await／0.81／1457／1／5／122 | docs-check.js／0.89／277／3／12／358 |
| 9 | commit.js／0.74／563／3／9／54 | ledger.js／0.47／620／2／4／253 |
| 10 | ledger.js／0.33／502／1／3／164 | review-check.js／0.39／174／2／23／121 |

主 session 單次最慢的前 10 筆全是 AskUserQuestion（18675 到 49744 秒）。

**suite 細項**

- 主：560 次呼叫，其中 199 次丟背景，0 次碰到封頂，23 天有跑，每天中位 11 次、最多 102 次。`--fast --session` 35 次，中位 190 秒。`--check --session` 86 次，中位 1 秒。不帶旗標的完整執行 119 次，其中 86 次是背景。
- 子：669 次，53 次背景，21 天，每天中位 27 次、最多 94 次。`--fast --session` 238 次，中位 237 秒，共 13.52 h。

**原文算法看不到的部分（reader 用 task-notification 配對補回，我沒有重算）**

| 項目 | 次數 | 未封頂時數 | 封頂時數 | 中位秒 |
|---|---|---|---|---|
| 主 await（背景） | 1330 | 186.45 | 128.91 | 198 |
| 主 suite（背景） | 198 | 18.75 | 18.20 | 316 |
| 主 tune.js（背景） | 43 | 27.30 | 7.35 | – |
| 主 Agent（背景） | 539 | – | 22.01 | – |
| 子 suite（背景） | – | – | 3.70 | – |
| 子 node --test（背景） | – | – | 7.39 | – |

通知的時間戳是送達時間，可能比實際結束晚。tune 多半是長駐的服務，不算等待。await 的 129 小時是主 session 在等子代理做事，是設計上的等待，不是浪費。

**合起來看。** suite 共 7.71 + 18.20 + 22.83 + 3.70 = 52.44 h。加上 `node --test` 的 25.62 h，測試約 78 h。suite 加 `node --test` 佔前景 Bash 的 47.8%（主）與 52.2%（子）。Bash 佔活動時數 6.1%（主）與 27.2%（子）。等人佔主 session 活動時數 17.8%，未封頂約 197 h。重疊很小：Bash 的聯集時間是 22.03 h 對加總 22.07 h（主）、65.85 h 對 68.97 h（子）。

```chartroom
{"chartroom":1,"title":"近 31 天各類指令的等待時數","root":"main"}
{"view":"main","title":"近 31 天各類指令的等待時數（主 session＋子代理）","dir":"LR"}
{"node":"l0","in":"main","label":"suite 整套測試（前景）30.5 h","shape":"text","x":0,"y":0,"w":360,"h":40}
{"node":"b0","in":"main","label":" ","shape":"rect","x":370,"y":0,"w":611,"h":40,"fill":"#c0392b"}
{"node":"l1","in":"main","label":"suite 丟背景跑的部分 21.9 h","shape":"text","x":0,"y":52,"w":360,"h":40}
{"node":"b1","in":"main","label":" ","shape":"rect","x":370,"y":52,"w":438,"h":40,"fill":"#e59866"}
{"node":"l2","in":"main","label":"node --test 單檔測試 16.0 h","shape":"text","x":0,"y":104,"w":360,"h":40}
{"node":"b2","in":"main","label":" ","shape":"rect","x":370,"y":104,"w":320,"h":40,"fill":"#c0392b"}
{"node":"l3","in":"main","label":"其他雜項指令 13.6 h","shape":"text","x":0,"y":156,"w":360,"h":40}
{"node":"b3","in":"main","label":" ","shape":"rect","x":370,"y":156,"w":273,"h":40,"fill":"#95a5a6"}
{"node":"l4","in":"main","label":"git（不含 push）9.6 h","shape":"text","x":0,"y":208,"w":360,"h":40}
{"node":"b4","in":"main","label":" ","shape":"rect","x":370,"y":208,"w":192,"h":40,"fill":"#95a5a6"}
{"node":"l5","in":"main","label":"畫面擷取與瀏覽器 7.7 h","shape":"text","x":0,"y":260,"w":360,"h":40}
{"node":"b5","in":"main","label":" ","shape":"rect","x":370,"y":260,"w":153,"h":40,"fill":"#95a5a6"}
{"node":"l6","in":"main","label":"fankeel 小腳本 6.8 h","shape":"text","x":0,"y":312,"w":360,"h":40}
{"node":"b6","in":"main","label":" ","shape":"rect","x":370,"y":312,"w":135,"h":40,"fill":"#95a5a6"}
{"node":"l7","in":"main","label":"sleep 與輪詢 3.9 h","shape":"text","x":0,"y":364,"w":360,"h":40}
{"node":"b7","in":"main","label":" ","shape":"rect","x":370,"y":364,"w":78,"h":40,"fill":"#95a5a6"}
{"node":"l8","in":"main","label":"claude 指令 1.8 h","shape":"text","x":0,"y":416,"w":360,"h":40}
{"node":"b8","in":"main","label":" ","shape":"rect","x":370,"y":416,"w":37,"h":40,"fill":"#95a5a6"}
{"node":"l9","in":"main","label":"await 前景 1.1 h","shape":"text","x":0,"y":468,"w":360,"h":40}
{"node":"b9","in":"main","label":" ","shape":"rect","x":370,"y":468,"w":24,"h":40,"fill":"#95a5a6"}
```

圖裡每小時 20 像素；紅色是測試，橘色是原文算法看不到的背景 suite。背景 await 的 129 小時不畫，否則其他長條會被壓扁。chartroom 沒有長條圖這個種類，這張是用節點矩形排的；檢查器回 ok，只對最短那條有一則文字溢出的警告。第 7 條我在檢查後把 5.6 改成 6.8、寬度 112 改成 135，這一行沒有再跑檢查。

分類用的規則，依序比對，先中先算：

```
suite        \bsuite\.js\b
await        \bawait\.js\b
node-test    \bnode\b[^|;&\n]*\s--test\b
claude-cli   (^|[\s;&|(\x60\x27\x22])claude(\.exe)?\s+\S
render       render\.js|playwright|chrome   (不分大小寫)
sleep        (^|[\s;&|(])(sleep|until|while)\b|(^|[\s;&|(])timeout\s+\d|Start-Sleep
git-push     (^|[\s;&|(])git\s+(-C\s+\S+\s+)?push\b
git-other    (^|[\s;&|(])git\s
install      \bnpm\s+(install|ci|i)\b|\bpnpm\b|\byarn\b
tsc-lint     \btsc\b|\beslint\b|\bnpm\s+run\s+(build|lint|typecheck)\b
script:<名>  \bnode\s+(?:-\S+\s+)*[\x22\x27]?[^\s\x22\x27]*scripts[\/\x5c]([\w.-]+)\.js
```

### 4. 第 4 步：哪些規則讓慢指令多跑

三個 CLAUDE.md 都不存在，規則在 memory 與 skill。

| 規則原文（節錄） | 位置 | 觸發 | 估計 |
|---|---|---|---|
| 「the docs-only skip above does not get through `task.js land`: the bump changes package.json and plugin.json, which `lib/suite.js` counts as code, so `task.js land` refuses until a full suite runs」；加上「Docs- or TODO-only lands are not features → patch」與「don't ask, do it at the end of each land」 | memory `fankeel-release-every-change.md:17`、`:23`、`:30` | 只改文件的 land 也要一次完整 suite | 我用 git 數：30 天 177 次升版、176 個區間，19 個只動 .md 與版本檔。每次一輪約 5.3 到 7 分，約 1.7 到 2.2 h，佔 suite 總時數約 4%。假設每次都只跑一輪，沒有逐次核對。 |
| 「the parent runs the fast suite (`suite.js --fast`) before committing a group」；「When that round changes anything but `.md`, run `suite.js --fast` once more」；verify 再跑一次 fast；land「refuses it by name, and land runs the whole suite」 | `skills/fankeel-plan/SKILL.md:317`、`skills/fankeel-build/SKILL.md:537-547`、`skills/fankeel-verify/SKILL.md:79-85`、`skills/fankeel-land/SKILL.md:50-64` | 同一個小任務在幾乎同一棵樹上跑 2 次以上 fast，再跑 1 次完整 | `--fast` 前景 273 次，約 15.4 h。其中多少是同一棵樹重跑，本次沒量；要按 sha 分組才知道。 |
| 「run `npm test` once in the main checkout as the post-merge check」（同一句註明 nothing enforces it） | `skills/fankeel-land/SKILL.md:405`；memory `:28` | worktree 任務在同樣的內容上跑兩次完整 | 次數未量 |
| 每次 land 後 `claude plugin marketplace update` 與 `claude plugin update` | memory `:11` | 每次升版一次 | claude 指令 176 次、1.76 h，中位 34 秒。這是使用者要的，不算多跑。 |

結論：文字上最明確多跑的是第一條，但只值約 2 小時。較大的嫌疑是 fast 的重複，目前沒有任何東西在數。`docs/90-agent/judgements/2026-10-21-land-slow.md` 當時把第一條留給使用者選，memory `:17` 寫著「Until that is settled」，至今未決。

### 5. Prompt 1 套到 fankeel：清點結果

| 名稱 | 狀態存在哪 | 在哪推導 | 已顯式？ | 無意義的組合 | 歸因的 bug |
|---|---|---|---|---|---|
| await | inflight 標記、handoff／commit 檔、transcript 的 mtime | `lib/handoff.js:956-983` 一個純函式，回傳 commit、handoff、parked、stalled、lost；timeout 在 `:1039` | 是 | – | 無。brief 引的 `scripts/await.js:59` 已過時，那一行現在是 parseArgs 的 catch |
| todo | entry 的 state 欄 | `lib/todo.js:315-317`，未知值在 `:507` 拒絕 | 是 | 拒絕 | 無 |
| 子代理存活 | open、live、since | `lib/detail.js:1048-1060` | 是 | – | 無 |
| away | `leavingAt`、`awayAt`、`stopped`、`preanswer` | 沒有單一處。寫入在 `lib/registry.js:779`、`:788`、`:797`、`:870`；約 10 個檔各讀各的，例如 `hooks/gate.js:174` 只讀 leavingAt，`lib/stop.js:97` 與 `hooks/compact.ts:171` 只讀 awayAt | 否 | 有 awayAt 而沒有 leavingAt 可以表達，沒有檢查 | 無。`docs/90-agent/records/task-20261104T200130/survey.md:59` 判定改成狀態機屬架構級，之後決定保留欄位（`docs/03-decisions/2026-11-05-away-entrance.md:8`） |
| gate pending | `<stage>-pending.json`、answer 檔、`gateAt`、`preanswered` | 四個讀取函式：`lib/handoff.js:137-143`、`:148`、`:197`，`lib/station.js:657` | 否，中度 | 被殺掉的 hook 留下的舊檔靠過期處理（`lib/handoff.js:134-136`） | 無 |
| route／stage | `stage`、`route`、`moves`、`clock`、`floor` | `scripts/task.js:922-977` | 部分 | survey 直接跳 land、倒退都會通過；`moves` 有上限會丟歷史（`lib/registry.js:628`） | 09-02 報告四項：ratchet 部分修（`scripts/task.js:1663-1671`），重入時 clock 多算、note 不查 active、常見 route 沒名字三項未修 |

三個理由不選 D：

1. 這個 lens 在整個 repo 只會找到三處。一處十週前就在報告裡、還沒修完；一處一週前剛被有意識地決定保留；沒有任何 bug 歸因到它們。缺的是修，不是找。
2. 形狀不合。fankeel 的 reviewer lens 是看一段 diff；狀態散不散是整棵樹的性質，在一段 diff 裡幾乎看不出來。audit 的程式碼那一半只做刪減（`skills/fankeel-audit/SKILL.md:245-253`）。
3. 每個 lens 都要多付一位 reader 的錢（`docs/90-agent/reference/subagents.md:521-539`），而這個幾乎每次都會空手。

值得留下的只有一條可以失敗的準則，等真的要動 away 時用：列出條件欄位的每一種組合，每一種都要對到一個有名字的狀態；找得到兩個讀取點對同一組合判讀不同，就算成立。

### 6. 借來的做法

- **SRE 的 toil 量測**：借的是「把重複的工作分類、量它佔的比例、只處理最大的那一類」。套用後，測試佔指令等待約一半，就是那一類。
- **精實的 value stream mapping**：借的是「把每一步的處理時間和等待時間分開，並且數重工的次數」。套用後，主 session 分成等人（未封頂約 197 h）、等子代理（129 h）、等指令（22 h）；重工就是同一棵樹跑了幾次 suite。
- **編譯器的 profile-guided optimisation**：借的是「改之前先從真實執行取樣，改完再取一次，而且盡量在源頭埋點」。suite 自己記的 ms 與最慢十檔（`lib/suite.js:284-298`）是源頭的資料，比從 transcript 反推準。
- **測試領域的決策表**（Prompt 1 用）：借的是「窮舉條件欄位的組合，每個組合都要有名字」。

把名詞換成動詞後列出的候選：一次性報告（B）；`sessions.js --waits`；station 一頁（完整的 C）；在 suite 紀錄數每個 sha 跑幾次；retro 加一個「等待」面向靠閱讀；slimmer 加一個文字檢查。收斂到第二個並把第四個併入，理由是：需求已手量四次，原文算法在此會算錯所以只有程式能做對，而且它能重用現成的讀檔函式。後兩個靠閱讀，量不出時數。

### 7. 可以開的 TODO（候選，等討論後再決定）

1. **sessions.js 加 `--waits`：從紀錄量出每類指令的等待。** 完成條件：印出主 session 與子代理兩張表，每類有時數、次數、中位數、p90；背景指令用完成通知補回實際時間；等人另列一行，同時給封頂前後；第一行印紀錄實際涵蓋的起訖日；用 `lib/usage.js:400` 讀檔，不另寫 parser；測試用固定的假紀錄涵蓋前景、背景、等人三種情形；`scripts/sessions.js:4` 提到 measure-sessions.js 的註解一併更新。
2. **數同一棵樹跑了幾次 suite。** 完成條件：從 suite 紀錄算出近 30 天每個 sha 的執行次數，印出「重複執行幾次、共幾小時」與次數最多的五個 sha。這個數字出來之前，不改 fast 的規則。
3. **只改文件的 land 不該付一次完整 suite。** 完成條件：使用者在兩條路中選一條（讓只有版本號那幾行變動的版本檔不算 code，或只改文件的 land 不升版），memory 的 `:15` 與 `:17` 改寫成一條不互相打架的規則。
4. **stage 重入時，clock 不要把離開的時間也算進去。** 這是 09-02 報告的第二項（`:79-82`），reader 回報仍是一組首尾時間（`lib/registry.js:616-619`、`:639-653`），我沒有自己開這幾行。它會讓任何 stage 時數失真，包括第 1 項的輸出。完成條件：build、verify、再回 build 的測試裡，build 的時數等於兩段相加。
5. **（視使用者對第二個問題的回答）away 收成一個推導函式。** 完成條件：`lib/registry.js` 有一個函式回傳有名字的狀態，約十個讀取點都改呼叫它；一個測試窮舉 leavingAt、awayAt、stopped 的八種組合。

### 8. 抽查結果

- 量測：`C:/Users/user/.claude/projects/F--ymlab-fankeel/c238c175-99dd-466d-b0d8-200c3b1b2c44.jsonl:2161` 是一次前景的 `suite.js --session`，結果在第 2171 行，相差 611.856 秒，與 reader 的 612 秒相符。分類表另由我獨立重算，相符。
- 規則：memory `fankeel-release-every-change.md:11`、`:15`、`:17`、`:23`、`:28`、`:30` 與 reader 引的原文一致。
- route：`scripts/task.js:950-956` 確實只拒絕不在 route 上的 stage，取了 `from` 之後沒有拿來比先後（我讀到 `:963`）。
- 狀態清點：`lib/registry.js:779-802` 確認是三個各自的 setter 與一個一起清掉的 clearAway，註解寫明 preanswer 不是狀態。
- 現有量測：`lib/detail.js:689-705` 確認只配對 AskUserQuestion。
- 舊判決：`docs/90-agent/judgements/2026-11-03-suite-parallel.md:62-65` 的 pick 與數字逐字相符。
- lens：`agents/fankeel-reviewer.md:77-83` 與 reader 說的不完全一樣。原文講的是「追不到真實呼叫者的假設不報」，不是「寫不出 fails when 就不報」；`:87-92` 的 lens 名單相符。reader 引的 `:295-299` 我沒有開。
- 格式：`lib/judgepage.js:57-70` 確認第 n 個 chartroom 區塊取第 n 張圖，畫不出來就退回原文。

### 9. 沒查到或沒驗證的

- 背景補回的數字（await 128.91 h、suite 18.20 h 等）只有 reader 算過。
- reader 的走訪數到 164 個主檔，稍早 `find` 數到 170 個，差 6 個沒有釐清。
- 「先中先算」會把 `cd … && git … && node --test` 這種複合指令歸到最先比中的那一類；畫面擷取類也會比中任何含 chrome 的路徑。
- 19 次純 .md 升版是否每次都真的跑了一輪完整 suite，沒有逐次核對；另有 11 個區間只動了 docs 或 .fankeel 底下的非 .md 檔，沒有算進去。
- 09-02 報告後三項「未修」是 reader 讀程式得出的，沒有執行驗證。
- `cleanupPeriodDays` 只查了使用者層的設定檔，專案層沒查。

### 10. 順帶看到的兩個等待

這兩件不會出現在任何 Bash 時數裡：

- fankeel 的 hook 會改寫 Agent 呼叫的 description（前面加上模型與 effort），auto mode 因此不認第一次送出的八個 reader，整批要原樣重送一次，多花一輪。
- 唯讀代理的 Bash 寫入偵測把腳本裡的 `i>=0` 當成重導向擋下，改寫後才通過。

### 相關檔案

- `F:/ymlab/fankeel/.fankeel/build/ask/74-state-machines-time-waste-brief.md`
- `F:/ymlab/fankeel/.fankeel/build/task-20261110T131634/context.md`（我用 `context.js add` 寫入三條已驗證的事實，這是唯一的寫入）
- `F:/ymlab/fankeel/scripts/sessions.js`、`F:/ymlab/fankeel/lib/usage.js`、`F:/ymlab/fankeel/lib/detail.js`、`F:/ymlab/fankeel/lib/shells.js`、`F:/ymlab/fankeel/lib/suite.js`
- `F:/ymlab/fankeel/lib/registry.js`、`F:/ymlab/fankeel/lib/handoff.js`、`F:/ymlab/fankeel/scripts/task.js`、`F:/ymlab/fankeel/lib/stages.js`
- `F:/ymlab/fankeel/docs/90-agent/reports/2026-09-02-process-state-review.md`
- `C:/Users/user/.claude/projects/F--ymlab-fankeel/memory/fankeel-release-every-change.md`

## 人類的回答

answered: 2026-11-10T13:51:29.944Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 這個量測你想要常駐，還是量這一次就夠？ | 在 sessions.js 加 --waits | 可能之後會用到? 我不太確定 | 分支外 |
| 「離開／回來」的狀態，在你的畫面上出過錯嗎（例如人回來了還被當成離開、問題被扣住沒出現）？ | 沒有出過錯 | 最近有發生 VERIFY 回 BUILD 的時候 卻 GATE 問我 但是我前面確實用離開 | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-10T13:51:59.346Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

