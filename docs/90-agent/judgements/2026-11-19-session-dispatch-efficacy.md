---
judged: 2026-11-19T07:07:58.544Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: a108d7a4-4e39-4feb-8ea5-d0852e1b9262
stage: ask
human: no
---

# 近 200 個 session 的平行化 × 多模型派工：成效值不值這個價

## Question

# 近 200 個 session 的平行化 × 多模型派工：成效值不值這個價

## Question

看這台機器最近 200 個真實 Claude Code session（排除 `C--Users-user-AppData-Local-Temp-*` 底下 bench／eval 的拋棄式 session），fankeel 現行的派工方式——同一回應平行派多個 subagent（`dispatch.inflight unlimited`）、reader／implementer 用 sonnet 起跳（`dispatch.floor sonnet`）、architectural 抬到 opus、判官用 fable、站 agent（brain）多半 opus——**花下去的錢有沒有換到對應的成效**？哪裡該加碼、哪裡該砍、哪裡其實看不出來？

使用者明說：**不能只看數字下判斷**。同樣花 $5，一個 architectural 的 build 和一個 spike 的 survey 不能直接比；一個 session 花得少可能是因為它題目簡單，不是因為派工省。所以每個結論都要先把「任務難易度」和「任務型態」拉平，再談成效／價格。

## Options

- **A. 維持現行** —— 資料顯示平行化與模型配比大致划算，差異落在難度能解釋的範圍內。
- **B. 降模型** —— 某些角色／站（例如 survey 的 reader、bounded 任務的 implementer、verify 的 verifier）在拉平難度後，用較貴模型沒有換到可測的品質差，該降（sonnet→haiku，或 opus brain→sonnet）。要點名角色。
- **C. 收斂平行寬度** —— 寬扇出（同一回應很多 agent）在拉平難度後沒有換到品質或時間，反而推高 cache write／重讀成本或檔案衝突，該給 inflight 一個上限或按站設上限。要給數字。
- **D. 加碼** —— 某些難題（architectural、跨很多檔、被 gate 退回多次的）在便宜配置下返工率高，該往上抬模型或多派 reviewer。要點名條件。
- **E. 混合** —— 以上某幾項按角色／站／類別分開處理，列成一張「條件 → 動作」表。
- **F. 資料不足以判** —— 指出缺哪個指標（例如沒記錄任務成敗、沒有返工訊號），以及要先補哪個 instrument 才能判。

## Background

- 本 session id：`a108d7a4-4e39-4feb-8ea5-d0852e1b9262`；cwd `F:\ymlab\fankeel`（fankeel 的 source repo）；plugin 安裝在 `F:\ymlab\fankeel-dist`。
- 最近 200 個非 Temp 的主 transcript 大約從 2026-11-07 到今天 2026-11-19，分佈：`F--ymlab-fankeel` 約 108、`F--ymlab-SBIR-ProjectWorkspace` 約 34、其餘 fankeel worktree、Jussay-ASR、Quick-IME、claude-kit、MCIS-CRM 等少量。另外有大量 Temp 下的 fankeel-eval／bench session——**不計入 200，但** `bench`／`eval` 的結果可以當對照組（它們是同題不同模型的受控比較）。
- 現行 profile（`node F:/ymlab/fankeel-dist/scripts/task.js profile show`）：`dispatch.inflight unlimited`、`dispatch.floor sonnet`、`dispatch.workflow true`、`judge.model fable`、`design.mockup opus`、`stage.agents survey,plan,build,verify,audit`、`stage.model.*` 未設（survey/design/plan 預設 opus，其餘跟主對話）。
- 使用者的記憶規則：「Inflight is unlimited — never cap readers/judges at eight; agents choose workflow vs group」。所以若要選 C，證據門檻要高，而且要說清楚這是推翻一條使用者明說過的偏好。
- why.js 撈到的相關紀錄：
  - `docs/02-architecture/pipeline.md:850` —— build 每個 ready 任務同一回應派出，「dispatch.inflight in one response, eight by default」。
  - `docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:46` —— D. Fan-out 與一致性（SAFE 的 Fan-out budget）對應 `dispatch.inflight`。
  - `docs/90-agent/judgements/2026-11-02-cc-2-1-316.md:102` —— dispatch-gate.js 只在超過 inflight 時 ask，不碰 effort。

## Paths to read

資料：
- `C:/Users/user/.claude/projects/<project-slug>/<session>.jsonl` —— 主 transcript；每則 assistant 訊息帶 `message.model` 與 `message.usage`（input／output／cache_read／cache_creation）。
- `C:/Users/user/.claude/projects/<project-slug>/<session>/subagents/agent-*.jsonl` —— 每個 subagent 一份，有它自己的 model 與 usage；共約 348 個 subagents 目錄。
- `F:/ymlab/fankeel/.fankeel/sessions/`、`.fankeel/cards/`、`.fankeel/bundles/` 與 registry（`task.js` 讀的任務紀錄：任務類別 spike／bounded／architectural、route、各站 gate 結果）。

工具（優先用，不要自己重寫解析器）：
- `node F:/ymlab/fankeel-dist/scripts/spend.js [--root <dir>]` —— 每 session 的 requests、own vs agents 花費、input/output/cacheRead/cacheWrite、usd（`lib/spend.js`、`lib/prices.js` 是價表）。
- `node F:/ymlab/fankeel-dist/scripts/conversation.js --session <id> [--tools] [--sidechain] [--rewrites]` —— 讀一個 session 的對話；`--rewrites` 印 cache 重寫倍數（平行扇出常見的成本源）。
- `node F:/ymlab/fankeel-dist/scripts/usage-compare.js --before .. --after .. [--verdict]` —— 兩段日期 per-session 比較，含可否比較的判定。
- `node F:/ymlab/fankeel-dist/scripts/rejected.js`、`sessions.js --project <slug>`、`bench.js tally|report <batch dir>` —— gate 被退、session 清單、bench 結果。

既有結論（先讀，避免重做，也可能已被新資料推翻）：
- `docs/90-agent/reference/subagents.md`、`docs/90-agent/reference/model-choice.md`
- `docs/90-agent/reports/2026-11-11-build-parallelism.md`
- `docs/90-agent/reports/2026-10-08-haiku-bench.md`、`docs/90-agent/reports/2026-10-08-external-model-bench.md`、`docs/90-agent/reports/2026-09-29-subagent-model-env.md`

## What counts as an answer

不是一張花費排行榜。答案要做到：

1. **先分層再比**。至少用這些維度把 session 分桶：任務類別（spike／bounded／architectural，或沒有 fankeel 任務的自由對話）、主要站（survey／design／plan／build／verify／audit／land）、規模（改了幾個檔、幾行、plan 有幾個 task）、專案（fankeel 自身 vs 其他 repo）。同桶內才比配置。
2. **多個成效指標，不只花費**。至少涵蓋：
   - 成本：usd、per-agent usd、cache write／重寫倍數、主對話 vs subagent 佔比。
   - 產出品質：gate 第一次就過 vs 被退幾次、reviewer／adversary 抓到幾條、verify 失敗或 mutation 存活、land 後幾天內同一區域的 fix commit／revert（返工訊號）、TODO 被開出來的數量。
   - 效率：wall-clock、compaction 次數、主對話 context 峰值、同一回應平行寬度與實際有用的 reader 回報比例（有沒有 reader 回來的東西沒被用到）。
   - 難度代理：類別、檔案數、跨模組、design 被退次數、是否用過 /fankeel-ask。
3. **說清楚每個結論的信心**。樣本數、哪些桶太小不能下結論、哪些是相關不是因果（例如難題本來就派得寬又花得多）。若有 bench／eval 的受控對照，拿來校正觀察資料的偏差。
4. **最後收斂成一個 `pick:`**（A–F 之一），附「條件 → 動作」與要改的 profile key／檔案。

## 開放題的額外要求

這是開放題：先把題目裡的名詞換成動詞（例如「平行化」→「同時讀」「同時寫」「等待彙整」；「模型價格」→「每找到一個真問題花多少」），再從別的領域借一到兩個做法當候選、點名借的是哪個做法，例如：
- 醫療的 **case-mix adjustment**（依病例嚴重度調整後再比醫院成效），
- 營運的 **cost per defect found／cost of quality**，
- 臨床試驗的 **stratified / propensity matching** 處理觀察資料的選擇偏差。
借的是方法不是角色扮演；最後仍收斂成單一 `pick:`。

## Answer shape

照 fankeel-judge 的固定七欄（`ask human:` 最後，沒有就寫 `nothing`），`delegated:` 寫明哪個 reader 讀了哪一批 session／哪份文件；接著 `## 白話`（≤600 字，繁體中文，給使用者看的結論）；再接 `## Summary`（長度不限），裡面要有：分桶表（桶 × 配置 × 各指標 × n）、每個結論的信心等級、被排除的資料與理由、建議改動的「條件 → 動作」表。可用 chartroom fence 畫一張「拉平難度後的成本 vs 品質」圖。

## Answer

pick: E. 混合 — 平行寬度與 sonnet 的讀者／審查員維持不動（不設 inflight 上限）；opus 實作者與 opus mockup 兩格先做同題對照再決定；沒指定型別的 general-purpose agent 補上 model；先補三個量測欄位。
why: (1) 寬度：超過 8 的扇出只有 127/5,102（2.5%），其中 120 個在 SBIR 同一場；扣掉它只占 subagent 花費 0.35%。抽查 49 份 reader 回報 48 份被用到，扇出返回造成的 cache 重寫只占 cache-write 花費 0.3%，所以設上限省不到錢。
(2) 模型：sonnet 讀者只占 subagent 花費 2.7%，受控 bench 裡 haiku 讀者 36 題錯 4 題（3 題捏造），不降。sonnet 審查每條發現約 $0.09，是最便宜的品質來源。
(3) 看不出來的兩格：opus 實作者（$308，單價 3.9 倍，返工率沒有比較低，但它是依任務指派的，不能直接比）與 opus mockup（$519，最大一格，沒有成效欄位）。
(4) brief 兩個前提與資料不符：brain 有 1,002/1,071 個跑 sonnet，不是多半 opus；這 200 個 session 依 mtime 實際涵蓋 10-14 到 11-19，其中 119 個的 mtime 集中在 11-09 與 11-11。另外一位 reader 把 build／verify 的 brain 說成「跟主對話」，但 `lib/stages.js:878` 寫的是 `no model.`，資料顯示它們跑 agent 檔釘的 sonnet。
(5) 難度只拉平了一半：只有 38/104 個任務有類別，gate 紀錄沒有「退回＋理由」欄。
would flip if: 同一個 plan task 的對照顯示 sonnet 實作者在 architectural 任務的返工不高於 opus，則變 B（降 architectural 實作者）；若 sonnet 明顯較差則該格改為維持。
若把 Workflow 路徑的子 agent 補進寬度統計後，寬扇出占花費明顯上升且回報使用率下降，才重新考慮 C。
unread: `.fankeel/cards/`、`.fankeel/bundles/`（交給 per-task-table，回報只引用 `.fankeel/sessions/*.json`，看不出有開）；Temp 的 bench／eval transcript 只數了數量（11-07 後 45 個），內容沒讀；20 個 bench batch 目錄只 tally 最新 5 個；`sessions.js --project` 沒有 reader 回報用過；SBIR 的 verifier／mutator 沒讀；`stage.agents` 現值沒有重查（brief 寫 survey,plan,build,verify,audit，兩位 reader 讀到的是 survey,build,verify）。
delegated: model-rules-and-keys（sonnet）：`docs/90-agent/reference/subagents.md`、`model-choice.md`、`task.js profile show`、`.fankeel/profile.json`、`fankeel-dist/agents/*.md`、`lib/profile.js`、`lib/stages.js`。docs-parallelism（sonnet）：`reports/2026-11-11-build-parallelism.md`、`pipeline.md:810-890`、兩份 judgement 的引用段。docs-benches（sonnet）：`2026-10-08-haiku-bench.md`、`2026-10-08-external-model-bench.md`、`2026-09-29-subagent-model-env.md`。bench-control（sonnet）：`.fankeel/build/bench/` 最新 5 批的 `bench.js tally`、Temp slug 計數。natural-experiments（sonnet）：`.fankeel/profile.json` 的 git 歷史、`usage-compare.js --verdict` 兩段。per-task-table（opus）：`.fankeel/sessions/*.json` × fankeel* 的 125 個 transcript。other-repos（sonnet）：SBIR 等 75 個 transcript 與其 subagents。role-model-cost、width-dist、efficiency、brain-judge-cost（皆 sonnet）：200 個主 transcript 與約 8,600 個 `subagents/agent-*`。rewrites（sonnet）：20 個 session 經 `lib/rewrite.js`。fanout-speedup（sonnet）：fankeel* 125 個 session 的 651 個扇出。reader-yield（opus）：9 個 reader 扇出的子 agent 尾段與派工者產出。reviewer-yield（opus）：2,244 個 reviewer／render-reviewer。gates（sonnet）：`rejected.js`、`.fankeel/sessions/*.json` 的 gates。implementer-rework（sonnet）：1,705 個 implementer。verify-mutation（sonnet）：F--ymlab-fankeel 的 149 verifier、103 mutator。git-rework（sonnet）：`git log --since=2026-10-20`、`docs/90-agent/todo/`。
checklist: 1 model-rules-and-keys — answered（一處說法被 spot-check 更正）。2 docs-parallelism — answered。3 docs-benches — answered。4 bench-control — answered（沒有 opus 對照、沒有寬度對照）。5 natural-experiments — answered（沒有一個邊界可比）。6 per-task-table — 部分（類別只有 38/104，規模沒記錄）。7 other-repos — answered（不是可用的對照組）。8 role-model-cost — answered（未依類別分層）。9 width-dist — answered（它的掃描漏了 Workflow 子 agent）。10 rewrites — answered。11 fanout-speedup — 部分（回傳大小量不到）。12 reader-yield — answered（n=49）。13 reviewer-yield — answered（計數誤差約 ±10%，追蹤 n=15）。14 gates — 部分（紀錄沒有退回欄，理由是推斷）。15 implementer-rework — not answered（個別 implementer 的類別對不上，兩模型不能比）。16 verify-mutation — 部分（沒有依任務／類別／模型拆）。17 git-rework — 部分（release 對不到任務，返工指標飽和）。18 efficiency — answered（未依類別分層）。19 brain-judge-cost — answered（主對話 vs brain 沒有公平配對）。cold read: 不適用（ask human 為 nothing）。
ask human: nothing

## 白話

結論：大方向不用改。「一次派很多人去讀」和「讀的人用中價模型」這兩件事錢花得值；真正看不出值不值的是兩筆貴的：難題用最貴模型寫程式，以及用最貴模型畫設計稿。
好比比醫院不能只看帳單，要先分輕症重症：把任務分成難、中、小之後，中位數大約是 40、10、3 美元，貴是因為題目大，不是派工浪費。
一次派超過 8 人的情況只占 2.5%，而且幾乎全在另一個專案的一場批次工作；抽查 49 份回報有 48 份被用到，所以設上限省不到錢。
負責挑錯的審查員每找到一條問題約 0.09 美元，是最划算的一筆；讀者若換最便宜的模型，對照測試 36 題錯 4 題、其中 3 題是編造，不建議。
要先補的是量尺：三分之二的任務沒標難度、關卡沒記「為什麼被退」，所以「貴模型寫程式有沒有比較少返工」現在答不出來，要同一題兩種模型各跑一輪才知道。

## Summary

### 0. 先講資料本身

- **樣本不是 brief 說的「11-07 到今天」。** 依 mtime 取最新 200 個非 Temp transcript（全部共 318 個），我重算的組成是 fankeel* 125、SBIR 70、其他 5。119 個的 mtime 落在 11-09（32）與 11-11（87）兩天；per-task-table 對 registry 後發現這批的任務起始日是 10-14 到 10-27。所以這 200 個實際涵蓋約五週（10-14 到 11-19）的工作。
- **花費總額**：主對話 $2,363（42%，幾乎全是 opus）＋ subagent $3,234（58%），合計約 $5,598。SBIR 占 subagent 花費 $1,692，fankeel $1,486。
- **讀者自己的掃描有一個共同漏洞**：Workflow 路徑的子 agent 放在 `subagents/workflows/wf_*/agent-*.jsonl`，width-dist 回報說「沒有逐子 transcript」是錯的。我列了本次這一輪的目錄，確實有逐子檔，而且 `lib/usage.js:201-213` 會讀它們。漏的是讀者的臨時掃描，不是 plugin。影響範圍是 25 次 workflow run（每次 6–16 個 agent，10 次寬於 8），以每個 reader 約 $0.15 估，不到 subagent 花費的 1%。
- **流程上的偏離**：19 個 reader 的 items 無法一次用 heredoc 送進 `fanout.js`（超過約 4K 字元的指令在這台機器被截斷），所以我把共用規則 `reader-rules.md` 與 `part-01..09.json` 寫進任務的 scratch 目錄再 pipe 進去。另外用 `context.js add` 記了兩條事實。除此之外沒有改任何檔。

### 1. 把名詞換成動詞後量到什麼

| 動作 | 量到的 | n |
|---|---|---|
| 同時讀（reader 扇出） | 回報被用到 48/49，重複 0；每份被用到的回報 $0.11–0.15；寬 5–8 時 speedup 3.79 | 9 個扇出、49 個子 agent；速度 43 組 |
| 同時寫（implementer 扇出） | 兩個兄弟改到同一檔 1/357（0.3%）；speedup 寬 2–4 為 1.67、寬 5–8 為 3.58 | 357 組 |
| 等彙整（派工者吞回結果） | 每個子 agent 讓派工者下一次請求多 1.8k → 2.1k → 3.2k tokens；扇出返回造成的 cache 重寫 $2.3 | 649 組；20 個 session |
| 每找到一條問題花多少 | 全體 $0.093／條；約一半是真的且被處理，約 $0.19／條真問題 | 2,244 次審查、3,747 條；追蹤 15 條 |

借用的三個方法：case-mix adjustment（第 2 節的類別分桶）、cost per defect found（第 4 節）、stratified matching（第 5 節的同 session 配對與第 7 節的同活躍時數配對）。

### 2. 分桶表：任務類別 × 花費（fankeel*，125 個 session、104 個任務）

| 類別 | 任務數（有價格） | 中位 usd | 範圍 | agent 占比中位 | subagent 數中位 |
|---|---|---|---|---|---|
| architectural | 20（11） | 40.34 | 4.05–163.57 | 52% | 62 |
| bounded | 14（9） | 10.10 | 7.43–27.42 | 21% | 11 |
| spike | 4（4） | 3.34 | 0.92–5.06 | 21% | 3.5 |
| 未標類別 | 66（51） | 17.46 | 0.60–76.35 | 38% | 28 |
| 自由對話 | 21（3） | 0.63 | 0.59–4.71 | 0 | 0 |

- architectural 是 bounded 的 4 倍、spike 的 12 倍，subagent 數約 6 倍。類內差距（architectural 40 倍）主要由「走到哪一站」與範圍解釋：最便宜的只做 survey／design，最貴的是 station 重設計（115 個 subagent）。
- **品質指標在各類別持平**：使用者在 gate 退回或改口的比例，bounded 4/68（5.9%）、architectural 6/124（4.8%）、未分層 20/355（5.6%）。花費隨難度上升，退回率沒有。
- 信心：低到中。只有 38/104 個任務有類別，47/125 個 session 沒有 spend 欄，規模（改幾個檔、plan 幾個 task）紀錄裡沒有。

### 3. 分桶表：角色 × 模型（200 個 session，subagent $3,234）

| 角色／模型 | n | 總 usd | 中位 usd | 占 subagent 花費 |
|---|---|---|---|---|
| mockup／opus | 182 | 518.70 | 2.25 | 16.0% |
| brain／sonnet | 1,002 | 435.97 | 0.28 | 13.5% |
| general-purpose／opus | 680 | 358.71 | 0.12 | 11.1% |
| implementer／opus | 540 | 308.50 | 0.39 | 9.5% |
| reviewer／sonnet | 1,894 | 266.84 | 0.11 | 8.2% |
| brain／opus | 69 | 222.47 | 1.66 | 6.9% |
| planner／opus | 104 | 181.98 | 1.39 | 5.6% |
| implementer／sonnet | 1,143 | 177.53 | 0.11 | 5.5% |
| general-purpose／fable | 609 | 175.58 | 0.28 | 5.4% |
| judge／fable | 73 | 190.01 | 1.85–4.01 | 5.9% |
| reader／sonnet | 685 | 88.87 | 0.11 | 2.7% |
| reader／opus | 81 | 28.04 | 0.16 | 0.9% |

- brain 依站：build／sonnet 565 個（自身 $0.32、子 agent $0.42）、verify／sonnet 236、survey／sonnet 145；opus 只出現在 plan（30 個，自身 $5.71、25 分鐘）、survey（21）、design（18）。
- 我用 meta 檔重數了各型別數量：reviewer 1,995、implementer 1,705、brain 1,072、reader 909、judge 73，與讀者回報相符。

### 4. 品質指標

**Gate（11-07 後 94 筆紀錄、549 個站 gate）**

| 站 | 問過 | 選建議項 | 使用者停留或改口 |
|---|---|---|---|
| survey | 39 | 19 | 13 |
| design | 86 | 37 | 11 |
| plan | 72 | 39 | 4 |
| build | 106 | 74 | 0 |
| verify | 103 | 71（其中 20 次是建議的「回 Build」） | 0 |
| audit | 17 | 11 | 0 |
| land | 96 | 60 | 0 |

- 30 次退回中約 24 次是使用者改變或講清楚需求，agent 做錯的只有 1 次。派工設定能動到的份額約 3%。
- 我用較寬的 header 規則重數得 558 個 gate、verify 回 build 20 次（相符），但在 land 多數到 8 次「停留／暫停」，讀者的嚴格規則算 0。結論不變：退回集中在 survey 與 design。
- 紀錄本身沒有退回旗標與理由，以上分類是從題目文字推斷的。

**審查（cost per defect found）**

| 種類／模型 | n | 零發現 | 中位條數 | 每次 usd | 每條 usd |
|---|---|---|---|---|---|
| build 逐 task／sonnet | 919 | 44% | 1 | 0.089 | 0.077 |
| build 逐 task／opus | 35 | 14% | 2 | 0.429 | 0.190 |
| plan／sonnet | 185 | 45% | 1 | 0.183 | 0.157 |
| verify 對手／sonnet | 216 | 29% | 1 | 0.119 | 0.100 |
| 整支 branch／sonnet | 64 | 19% | 3 | 0.178 | 0.077 |
| audit／opus | 15 | 20% | 4 | 0.460 | 0.127 |
| render／sonnet | 250 | 65% | 0 | 0.144 | 0.141 |
| 修後再審／sonnet | 187 | 58% | 0 | 0.084 | 0.103 |

- 追蹤 15 條：7 條確定被處理、1 條大概有、1 條轉 TODO、3 條只記錄、3 條不明。render 追蹤的 3 條都沒被處理。
- 信心：中。計數器約每 10 份錯 1 份；opus 審查員坐在較難的任務上，不能當模型比較。

**Verify 與返工**

- verifier 149 個（全 sonnet，中位 $0.075）：真正的失敗 7 件，全是文件、plan 用字、引用或弱測試，沒有一件是 build 留下的程式行為錯誤。
- mutator 103 個：殺掉 79、存活 8（有結果的 87 個裡 9.2%）、16 個因隔離 worktree 停在舊 commit 而沒結果。
- git：fix／feat 比 1.11（10-20..11-06）→ 1.19（11-07..11-19）；revert 1 次，是版本號碰撞。「minor 後三天同檔 fix」92% 都有，被熱門檔灌飽，分辨不出返工。TODO 新增 11.3 → 17.8 條／天。

### 5. 模型：哪裡該砍、該加、看不出來

| 格子 | 證據 | 判斷 | 信心 |
|---|---|---|---|
| reader 維持 sonnet | 10-09 受控 bench，各 36 題：haiku 32/36（3 題捏造），sonnet 36/36；單價差 12 倍。全換 haiku 最多省約 $80（總額 1.4%） | 不降 | 中高（題目小、六週前） |
| reviewer／verifier／fixer 維持 sonnet | 每條發現 $0.07–0.16 | 不動 | 中 |
| implementer／opus | 單價 3.9 倍；重派 20% vs 12%、後面跟 fixer 26% vs 15%。同時用兩種模型的 33 個 session 內：重派 19% vs 17%、fixer 27% vs 16% | 看不出來。opus 是依 plan 的 Dispatch 行指派給較難的 task，沒有對照 | 未定 |
| mockup／opus | 最大一格；design gate 的 11 次停留多是使用者調方向；沒有「重畫幾次」欄 | 看不出來 | 未定 |
| general-purpose／opus 與 fable | $534（總額 9.5%），沒帶 model 就跟主對話；SBIR 一場 02904325 就派了約 1,200 個 | 派工時帶 model；省錢確定，品質沒量 | 中 |
| 整支 branch 與 audit 審查加第二人 | 零發現率只有 19–20%、中位 3–4 條，代表一次審不完 | 可加，每次約 $0.18–0.46 | 低 |
| plan／survey／design 的 opus brain | survey 有 sonnet 145 個（$0.24）對 opus 21 個（$0.98），但沒有成效欄 | 看不出來；金額小（survey opus 全部約 $20） | 未定 |

現有 bench 沒有任何 opus 對照，也沒有扇出寬度對照（只有 bench 自己的 `--jobs 4/6/8`）。

### 6. 平行寬度

| 寬度 | 組數 | 說明 |
|---|---|---|
| 1 | 3,763（74%） | 每天的中位數都是 1（只有 11-08 是 2） |
| 2–4 | 950 | |
| 5–8 | 260 | judge 派 reader 占 54 組 |
| 9–19 | 127 | 120 組是 SBIR 02904325 一場（我重數：寬 10 有 119 組、寬 9 有 1 組） |
| 20+ | 0 | |

| 寬度 | n | speedup | speedup÷寬度 | 經過分鐘 |
|---|---|---|---|---|
| 2–4 | 511 | 1.68 | 0.72 | 1.59 |
| 5–8 | 135 | 3.49 | 0.56 | 2.02 |
| 9+ | 4–5 | 4.03 | 0.45 | 1.37（我含第 5 組算是 2.32） |

- 加寬換到的是同樣的牆鐘時間做完更多事，效率遞減但沒有變慢；牆鐘由最慢的那個子 agent 決定。
- cache-write 占 20 個貴 session 花費的 45%，其中 77% 是 subagent 自己冷啟動寫的。重寫事件只占 cache-write 的 7.0%：等 gate 或等人 3.6%、compaction 2.3%、扇出返回 0.3%（1 次）。這組數字我從 scratch 目錄重跑過，相符。
- 11-11 的 build 平行度報告結論一致：上限從沒綁到任何一場，慢的是預答 gate 的等待（156 分鐘）與 plan 的相依。
- 信心：高。三位讀者各自量到同方向，使用者明說的「inflight 不設上限」沒有被資料推翻。

### 7. 效率：委派有沒有讓主對話變輕

| 活躍時數 | 高 agent 占比 vs 低 | 主對話 context 峰值 | compaction 平均 | usd／活躍小時 |
|---|---|---|---|---|
| <1h | 31 vs 41 | 173K vs 216K | 0.03 vs 0.15 | 29.3 vs 14.7 |
| 1–3h | 40 vs 44 | 316K vs 317K | 1.43 vs 1.14 | 23.0 vs 15.2 |
| 3–8h | 17 vs 2 | 317K vs 417K | 3.35 vs 2.5 | 25.9 vs 15.0 |

- 超過一小時的 session 不論委派多少，峰值都貼著約 316K 的自動 compact 門檻，compaction 也沒有比較少。
- 主對話是最大的單一花費（42%）。這條不在派工設定裡，但它是下一個該看的地方。
- 信心：中。任務越大，委派、時數、花費一起變大，這不是因果。

### 8. 被排除或不能比的資料

- **其他 repo 不是對照組**：SBIR 70 個 session 裡 60 個有 6 個以上 subagent，用的是同一套 agent 與模型配比。
- **前後比較沒有一個成立**：11-11 邊界 57 對 14 個 session，工具判「無法測量」；11-16 邊界 14 對 15，大改動 session 8 對 3，各組都不到工具要的 20 個。我重跑時 after 視窗的中位數是 $24.14（讀者當時 $18.20），因為今天的 session 還在長。11-02 改成 unlimited 之前沒有 transcript 可比。
- **SBIR 02904325**（$291，cache-write 占 80%，12 次 compaction）是批次離群值，寬度結論已分開算。
- **`rejected.js` 不是 gate 退回紀錄**，它存的是 retro／slimmer 被拒的提案；`spend.js` 讀的是 registry 的 spend 欄，所以讀者多半直接用 `lib/prices.js` 計價，各讀者總額差約 1.5%。

### 9. 條件 → 動作

| 條件 | 動作 | 要改的 key／檔案 |
|---|---|---|
| 任何站的 reader、reviewer、implementer 扇出 | 不動 | `dispatch.inflight` 保持 `unlimited` |
| reader、reviewer、verifier、fixer 的模型 | 不動 | `agent.fankeel-reader.model` 保持 sonnet |
| architectural task 的 opus implementer | 先做對照：同一個 plan task，opus 與 sonnet 各 n≥20，看重派與 fixer 比例；出來前不動 | bench 新增 arm（`lib/bench.js` 與題庫）；之後才動 `lib/stages.js` 的 `dispatchFor` |
| opus mockup | 先在 design gate 記每張 mockup 被要求重畫幾次，再決定要不要試 sonnet | gate 紀錄欄位；`design.mockup` |
| 沒帶型別的 general-purpose agent | 派工時一律帶 model，批次工作用 sonnet | skill 文字；讀者回報 `dispatch.floor` 目前沒有程式強制（我沒有重查這一點） |
| 整支 branch 審查、audit 程式審查 | 可加第二位 reviewer | 需新程式（讀者指 `lib/stages.js:348` 目前只派一位） |
| 只想對單一站設寬度上限 | 目前不建議；真要做需新程式 | `dispatch.inflight` 是單一純量（`lib/profile.js:37`） |
| 量測缺口 | 每個任務都記類別；gate 記「退回＋理由」；任務記改了幾個檔與 plan task 數 | registry 的 session 紀錄與 gate 紀錄 |
| 文件 | `pipeline.md:850`、`:934`、`:990` 與幾份 skill 仍寫「預設 8」；8 是出廠預設，本 profile 覆寫為 unlimited，不算錯但容易誤讀 | 文件用字 |

### 10. Spot-check 結果

- 相符：`lib/stages.js:871-879`、build-parallelism 報告第 60 行、haiku-bench 第 176–177 與 195 行、bench tally 的 `reader: not haiku`、SET 組成、各型別 meta 數量、02904325 的寬度與 12 次 compaction、c4ec5cd5 的類別與 build→verify→build→verify、gate 的 94／74／34／20、verifier 149 與 mutator 103、git 的 872／755／1、implementer 表、rewrites 表、speedup 中位數、reader-yield 引用的那句話。
- 不符或需更正：model-rules-and-keys 的「跟主對話」說法（見 why 第 4 點）；width-dist 的「Workflow 沒有逐子 transcript」（見第 0 節）；gates 在 land 的停留次數（見第 4 節）；rewrites 引用的指令要在 scratch 目錄下才跑得起來；natural-experiments 的 after 數字已漂移。
- 沒有重算的：reviewer 的條數計數、reader-yield 的逐份判定、per-task 的分桶中位數、efficiency 的三分位表。

相關檔案：
- F:\ymlab\fankeel\.fankeel\build\ask\1-session-dispatch-efficacy-brief.md
- F:\ymlab\fankeel\.fankeel\build\task-20261119T061929\workflow-ask-1.js
- F:\ymlab\fankeel\.fankeel\build\task-20261119T061929\scratch\（reader-rules.md、part-01..09.json，以及讀者留下的分析腳本與 per-task-table.tsv）
- F:\ymlab\fankeel\.fankeel\build\task-20261119T061929\context.md
- C:\Users\user\AppData\Local\Temp\claude\7dd3b0b6717570b4\a108d7a4-4e39-4feb-8ea5-d0852e1b9262\tasks\wsu8b08sb.output（19 位讀者的原始回報）
