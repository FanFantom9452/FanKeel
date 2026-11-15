---
judged: 2026-11-15T08:30:51.567Z
model: fable 5.2
agent: fankeel-judge
task: "分析平行化後近期 100–300 個 session 的拆解品質與成本"
session: 5e4b5f2e-0f3b-4950-87bb-9901c243e3da
stage: survey
human: no
---

# 平行化之後，拆解得好不好、品質有沒有掉、成本是升還是降

## Question

# 平行化之後，拆解得好不好、品質有沒有掉、成本是升還是降

## Question

使用者原話：「幫我分析近期 100 或是 300 之間，在我們把 skill 優化成每次都要平行處理後，他們拆解的好不好、品質有沒有下降、推算成本是變高了一些還是變少。」

要回答三件事，每件都要有數字、有前後對照：

1. **拆解好不好**：平行化之後，plan 拆成的組（group plan）、judge 派的 reader、build 派的 implementer，切得是否互不相交、粒度是否合理？有沒有「為了平行而硬切」的跡象（組太小、reader 讀重疊、implementer 撞同檔、多出一輪修補）？
2. **品質有沒有下降**：以可量測的代理指標對照前後，例如 reviewer 退回／fix 輪數、verify 找到的缺陷數、land 後 24–72 小時內的 `fix:` commit 比例、suite 紅燈次數、gate 被拒或重問次數、judgement 被 supersede 的比例。
3. **成本升還是降**：每個任務（或每站）的花費、token、agent 數、牆鐘時間，前後對照；分開主對話與 subagent。註明 cache read 佔比的變化（參考 2026-11-03 cache-read-quota 判決）。

「近期 100 或 300」：請以最近的 session（或任務）為樣本，樣本數落在 100–300 之間——能撐到 300 就用 300，資料不夠就用你實際讀得到的數，並寫出實際 n。以「平行化改動」為切點分成前後兩段。

**切點由你判定並寫明**。候選（commit 與日期）：
- 2026-10-18 `11a986198` feat: judge lists its reads and sends every reader at once（另有判決 `docs/90-agent/judgements/2026-10-18-plan-parallelism.md`）
- 2026-11-02 `bfb7f9ec5` docs: plan skill says when and how a plan splits into groups；同日使用者把 `dispatch.inflight` 定為 unlimited（記憶 inflight-unlimited-agents-decide）
- 2026-11-12 `61c2256db` docs: plan and build skills state group caps
若使用者說的「每次都要平行處理」對應的是別的改動，請指出是哪個 commit。

## Options

- **A. 拆得好、品質持平或更好、成本下降**（平行化純賺）
- **B. 拆得好、品質持平、成本上升但在合理範圍**（用錢換牆鐘時間，值得）
- **C. 拆解或品質有可量測的退化**（指出是哪一站、哪一類拆法，以及該調的旋鈕或 skill 文字）
- **D. 資料不足以下結論**（說明缺哪一種資料，以及要補什麼量測才夠）

## Background

- 本 session：`5e4b5f2e-0f3b-4950-87bb-9901c243e3da`，任務 task-20261115T080733（survey）。
- Transcript 目錄：`C:/Users/user/.claude/projects/F--ymlab-fankeel/`（約 430 個項目，`*.jsonl` 為主對話，`<id>/subagents/agent-*.jsonl` 為 subagent）。注意 `.fankeel/build/ask/measure-sessions.js` 裡寫死的是舊路徑 `C:/Users/Owner/...`，現在是 `C:/Users/user/...`。
- 可用的量測工具（在 `F:/ymlab/fankeel/scripts/`）：`spend.js`（含 `--main` 依模型與 effort 分組主對話花費）、`sessions.js`、`conversation.js`、`ledger.js`、`usage-compare.js`、`limits-series.js`、`bench.js`、`rejected.js`、`weekly.js`；`.fankeel/sessions/*.json` 為 registry 紀錄；`.fankeel/build/task-*/` 有各任務的 survey／design／plan／ledger。
- `dispatch.inflight` 現值 `unlimited`（project）；`dispatch.floor` sonnet；`stage.agents` survey,plan,build,verify,audit；`judge.model` fable。
- 既有相關材料（請先讀，避免重做）：
  - `docs/90-agent/reports/2026-11-11-build-parallelism.md`（結論：各組都跑到 plan 允許的寬度；等待來自 guard stall）
  - `docs/90-agent/reports/2026-10-16-inflight-4-6-8.md`（inflight 4/6/8 的牆鐘與花費）
  - `docs/90-agent/reports/2026-09-20-long-task-cost-composition.md`、`2026-09-07-reviewer-cost.md`
  - `docs/90-agent/judgements/2026-11-08-agent-fanout-worth.md`（fan-out 值不值得）
  - `docs/90-agent/judgements/2026-11-11-recent-quota-burn.md`、`2026-11-03-cache-read-quota.md`
  - `docs/90-agent/judgements/2026-10-18-plan-parallelism.md`
  - `docs/90-agent/judgements/2026-11-09-parallel-session-contention.md`、`2026-11-13-parallel-sessions-overlap.md`（多 session 共用 checkout 的碰撞——要和「單一任務內平行」的成本分開算）
  - `docs/90-agent/reference/sources.md`（`INFLIGHT-468-261016`、`BUILD-PARALLELISM-261111` 兩列）
- why.js 列（inflight 平行 parallel）摘要：
  - 2026-11-11 報告 `docs/90-agent/reports/2026-11-11-build-parallelism.md:60` 派工寬度沒有序列化，每列同時最多達到 plan 允許寬度
  - 2026-11-08 判決 `docs/90-agent/judgements/2026-11-08-agent-fanout-worth.md:23` 以 unlimited 來說 agent 數量划不划算、要不要調低
  - 2026-10-24 brief `.fankeel/build/ask/29-parallel-dispatch-design-brief.md:5` 近一個月有沒有可以平行卻沒平行的工作
  - 2026-10-31 紀錄 `docs/90-agent/records/2026-10.md:485` 停頓主因是主控自己停下，stage agent 都有交回
- 時間點注意：同一期間模型、方案配額、fankeel 版本（0.1xx → 0.19x）都在變，請盡量把「平行化」的效果和「模型換代、任務變大」分開，至少註明哪些差異無法歸因。

## What counts as an answer

- 寫明採用的切點 commit、前後各自的樣本數 n、期間。
- 三件事各給至少一個前後對照的數字（中位數優先，附 p75 或範圍），並寫出每個數字是用哪個指令或哪個檔讀出來的。
- 成本要給出「每任務」與「每站」兩層之一，並註明是 USD、token 還是配額百分比。
- 若選 C，指出最該改的一處（skill 檔案:行 或 profile 旋鈕）與改法；若選 D，列出要補的量測。
- 不接受只引用舊報告的結論；舊報告可作基準，但近期樣本要重新量。

## Answer shape

七個欄位，`ask human:` 最後（不需要問就寫 `nothing`），接著 `## 白話`（600 字以內，繁體中文，先給結論：成本升或降多少、品質有沒有掉），再接 `## Summary`（長度不限，含前後對照表；可用 chartroom fence 畫一張前後對照圖）。

## Answer

pick: B — 拆得好、品質持平、成本上升（每任務中位數 $15.0 → $21.6，約 +44%，USD 牌價）；但「換到時間」只在單次派工看得到，整件任務沒有變短。
why: 切點採 2026-11-02 `bfb7f9ec5`（plan 切組，同日 inflight 改 unlimited）；樣本 registry 300 件（前 210／後 90）、transcript 165 份（前 152／後 13）、plan 92 份（前 37／後 55）。
  拆解：reader 單獨派出 10% → 6%，兄弟讀檔重疊 p75 0.06 → 0；同時在跑的 implementer 667 對 + 78 對裡只有 1 對寫到同一路徑；過小的 implementer 28% → 17%。
  品質：每任務 `Fix:` 行中位數 2 → 2（p75 5 → 3）；feat 後 72 小時內同檔被 fix 82% → 73%；implementer 非成功 5% → 6%；判決被取代 0/69 → 1/88。
  成本：主對話持平（$10.9 → $9.9），漲的全在 subagent（佔花費 53% → 71%）；同期任務也變大（plan task 5 → 7、活躍分鐘 88 → 133），粗算每個 plan task 約 $3.0 → $3.1。
  查核不符：reader 引的 `skills/fankeel-plan/SKILL.md:44` 那句實際在 :46；registry 與 transcript 三支量測腳本沒存檔無法重跑（靠兩路互相佐證，後段都落在 $21–22）；「哪個 commit 把 inflight 設成 unlimited」未證實。
would flip if: 11-12 之後（改成超過 3 個 task 就切組）累積到 30 份以上切組 plan，plan 站中位數仍在 $10 以上且四成的組還要等別組 → 變 C，旋鈕是 `lib/planindex.js` 的 `TASK_CAP`（`skills/fankeel-plan/SKILL.md:46`）。
  reviewer 回「乾淨」的比例 33% → 18% 若證實是缺陷變多、而不是回報格式換了 → 變 C（品質）。
unread: `scripts/conversation.js`（只當備用，沒用到）；`scripts/sessions.js`（查過用途是工具等待時間，沒跑）；`.fankeel/build/ask/measure-sessions.js`（交給 reader 重用，回報沒提有開，未確認）；`docs/90-agent/records/2026-10.md:485`（reader 讀了 470–500，內容是 Stop hook／Tailscale，與停頓無關，行號應已位移，沒追）。
delegated: R1 sonnet — `skills/`、`agents/`、`hooks/` 的 git 歷史、`.fankeel/profile.json`、`scripts/task.js profile show`、版本檔。
  R2 sonnet — `docs/90-agent/reports/2026-11-11-build-parallelism.md`、`2026-10-16-inflight-4-6-8.md`、`2026-09-20-long-task-cost-composition.md`、`2026-09-07-reviewer-cost.md`、`docs/90-agent/reference/sources.md:107,127`。
  R3 sonnet — `docs/90-agent/judgements/` 的 `2026-11-08-agent-fanout-worth.md`、`2026-10-18-plan-parallelism.md`、`2026-11-11-recent-quota-burn.md`、`2026-11-03-cache-read-quota.md`、`2026-11-09-parallel-session-contention.md`、`2026-11-13-parallel-sessions-overlap.md`；`.fankeel/build/ask/29-parallel-dispatch-design-brief.md:1-30`；`docs/90-agent/records/2026-10.md:470-500`。
  R4 opus — `C:/Users/user/.claude/projects/F--ymlab-fankeel/` 的 166 份主 transcript 與 subagents、`lib/prices.js`、`lib/usage.js`、`.fankeel/sessions/*.json`。
  R5a opus、R5b opus — 同一批 transcript 與 `agent-*.meta.json`。
  R6a sonnet — `.fankeel/build/task-*/` 的 plan 與 `*-index.md`、`skills/fankeel-plan/SKILL.md`。
  R6b sonnet — `.fankeel/sessions/*.json`（590 份）、各 plan 的 `progress.md`、`lib/prices.js`、`lib/ledger.js`、`scripts/ledger.js`／`bench.js`／`spend.js` 的說明。
  R7 opus — main 的 first-parent git log、`docs/90-agent/judgements/*.md`、`docs/90-agent/records/2026-10.md`、`2026-11.md`、`scripts/rejected.js`。
  R8 sonnet — `scripts/usage-compare.js`、`limits-series.js`、`spend.js`（含 `--main`）、`weekly.js`、`lib/compare.js`。
checklist: 1 切點 commit 與時間線 — answered（沒有單一「一律平行」commit，分九次到位；採 11-02）。
  2 build-parallelism 基準 — answered。3 inflight 4/6/8 基準 — answered。4 成本組成與 reviewer 成本基準 — answered。5 sources.md 兩列 — answered（只是轉述報告結論）。
  6 fan-out 值不值得與 plan 平行判決 — answered。7 cache read 與配額判決 — answered。8 多 session 碰撞 — answered（兩份都沒量出美元數，無法扣除）。
  9 brief 29、records 485、context.md — brief 29 answered；records 那一行 not answered；context.md 當時不存在。
  10 每 session 成本 — answered，但 transcript 只有 165 份、11-02 之後只有 13 份，達不到 300。
  11 reader 拆解 — answered。12 implementer 撞檔與修補輪 — answered（腳本我重跑過）。13 plan 切組粒度 — answered（n=92）。
  14 每任務／每站成本 — answered；reviewer 退回、verify 缺陷、suite 紅燈在 registry 沒有欄位，not answered。
  15 git 品質指標 — fix 跟進率、取代率 answered；gate 被拒「沒有可靠紀錄」，not answered。
  16 週花費與配額 — 部分 answered：配額讀數 10-27 才開始、沒有逐日輸出，無法做前後對照。
  cold read: 不適用（ask human 為 nothing，沒有題目可冷讀）。
ask human: nothing

## 白話

結論：拆得好、品質沒有掉，每件任務的花費漲了約四成（中位數 15 美元變 21.6 美元），省時間的效果只在局部看得到。
好比把一個人做的家事分給幾個幫手。幫手之間幾乎不搶同一件事：負責讀資料的幫手讀到同一份檔的情況變成幾乎沒有；同時改程式的七百多組搭檔裡，只有一組改到同一個檔。
品質三個量法都沒變差：每件任務回頭修的次數一樣是 2 次；新功能上線三天內又被修的比例從 82% 降到 73%；幫手回報做不完的比例維持在 5% 上下。
多花的錢都在幫手身上，你直接對話的那一段沒有變貴。同一段期間任務本身也大了約四成，換算成每一小項工作，花費差不多（約 3 美元）。
時間：一批幫手一起做，比排隊做快 1.6 到 1.8 倍；但整件任務沒有變短，因為每件任務做的事變多了。
要盯一點：11 月 12 日之後計畫切得更細，規劃那一站的花費從約 3.5 美元跳到 14 美元，只有三天資料，還不能下定論。

## Summary

以下相對路徑都在 `F:/ymlab/fankeel/` 之下。金額一律是依 `F:/ymlab/fankeel/lib/prices.js` 牌價換算的 USD，不是配額百分比。

### 1. 切點與樣本

沒有哪一個 commit 一次規定「每次都要平行」，規則是分次到位的（R1）：

- 2026-10-09 `094cfad21`：一個回應派四個是預設。
- 2026-10-16 `f5cee3901`：出現 `dispatch.inflight`，內建值 4。
- 2026-10-18 23:37 `11a986198`：judge 一次派出所有 reader（只管 judge）。
- 2026-10-19 02:39 `121df92a5`：inflight 預設改 8。
- 2026-11-02 01:24 `bfb7f9ec5`、01:26 `c1f04927f`：plan 切組、build 一次跑一組；同日 19:23 `d58dd96f0`：judge 的 reader 數跟著 inflight。專案的 inflight 也在這天變成 unlimited。
- 2026-11-12 09:52 `61c2256db`：切組門檻從「同一檔案群超過 8 個 task」降到「超過 3 個 task」。

我採 **2026-11-02 `bfb7f9ec5`** 當主切點，理由是這天起「不設上限、plan 也切組」同時成立，最接近「每次都要平行」。另外兩個候選不採的原因：

- 10-18 只管 judge 一站，而且 transcript 在 10-11 之前已被清掉，前段只剩一週。
- 11-12 之後只有 3.2 天。

四段的記法：S0 是 10-18 之前，S1 是 10-18 到 11-02，S2 是 11-02 到 11-12，S3 是 11-12 之後。版本依序是 0.111.29、0.146.1、0.210.0，現在 0.226.0。

| 來源 | 實際 n | 期間 | 11-02 前 | 11-02 後 |
|---|---|---|---|---|
| registry `.fankeel/sessions/*.json`（一個 session 一件任務） | 300（有 spend 的 410 份取最新 300） | 09-26 到 11-15 | 210 | 90 |
| 主對話 transcript | 165（全部 166 份扣掉本 session） | 10-11 到 11-15 | 152 | 13 |
| plan | 92 | 09-30 到 11-15 | 37 | 55 |
| main 的 commit | 5,313 | 09-15 到 11-15 | 3,444 | 1,869 |

transcript 撐不到 300：11-02 之後 90 件任務只有 13 件留有 transcript。所以成本以 registry 為主、transcript 為輔；拆解品質只能用 transcript，後段樣本薄。

### 2. 拆解好不好

**reader（R5a，165 個 session）**

| 指標 | S0 | S1 | S2 | S3 | 11-02 前 | 11-02 後 |
|---|---|---|---|---|---|---|
| reader 單獨派出的比例 | 19% | 7% | 5% | 7% | 10% | 6% |
| 兄弟讀檔重疊，中位數／p75 | .09／.17 | 0／.05 | 0／0 | 0／0 | 0／.06 | 0／0 |
| 重疊超過 0.25 的批次 | 14% | 2% | 0% | 0% | 4% | 0% |
| 過小的 reader（工具呼叫 2 次以下） | 5% | 4% | 25% | 9% | 4% | 16% |
| 每個 reader 的 USD 中位數 | .077 | .078 | .092 | .143 | .078 | .114 |
| 一批的最大寬度 | 6 | 8 | 13 | 16 | 8 | 16 |
| 加速比中位數（排隊做 ÷ 一起做） | 1.53 | 1.58 | 1.71 | 2.02 | 1.57 | 1.81 |
| 每個 session 省下的分鐘，中位數 | 0 | 8.1 | 7.5 | 79.5 | 1.3 | 18.4 |

- 重疊只算 Read 工具，是下限。
- 過小 reader 在後段升到 16%，但後段只有 85 個 reader，其中 S2 的 25% 是 40 個裡的 10 個。這算是輕微的「硬切」跡象，樣本太薄，不下結論。
- 派工者事後重讀 reader 讀過的檔，10-18 後從 7% 升到 35%。這是 judge 規則要求的抽查，不算浪費。

**implementer（R5b，我重跑了 `r5b-measure2.js`，數字相符）**

| 指標 | S0 | S1 | S2 | S3 | 11-02 前 | 11-02 後 |
|---|---|---|---|---|---|---|
| 同時在跑的 implementer 上限，中位數／最大 | 2／6 | 3／8 | 4／5 | 5／5 | 2／8 | 4／5 |
| 同時在跑的 implementer 對數 | 118 | 549 | 26 | 52 | 667 | 78 |
| 其中寫到同一路徑 | 1 | 0 | 0 | 0 | 1 | 0 |
| 過小的 implementer（1 檔以下且 10 次工具以下） | 42% | 25% | 22% | 12% | 28% | 17% |
| 每個 implementer 配幾個 fixer（合計比） | .19 | .35 | .44 | .15 | .32 | .29 |
| 同一任務被重派 | .05 | .04 | 0 | 0 | .04 | 0 |

- 去掉 worktree 前綴後（合併時才會碰到）的同檔對數是前段 13 對（2%）、後段 1 對（1%）。這組數字來自 `r5b-measure3.js`，我沒有重跑。
- implementer 沒有越切越小，反而變大：工具呼叫中位數 11 → 19。

**plan 切組（R6a，92 份）**

| 指標 | S2 | S3 | 11-02 前 | 11-02 後 |
|---|---|---|---|---|
| 有切組的 plan | 10/44（23%） | 7/11（64%） | 1/37（3%） | 17/55（31%） |
| 每組 task 數中位數 | 4 | 3 | 4 | 3 |
| 只有 1 個 task 的組 | 4/65（6%） | 5/41（12%） | 0/5 | 9/106（8%） |
| 兩組寫到同一路徑的切組 plan | 3/10 | 0/7 | 1/1 | 3/17（18%） |
| 要等別組的組 | 13/65（20%） | 17/41（41%） | 2/5 | 30/106（28%） |
| 第一波可同時跑的組數中位數 | 5 | 4 | 3 | 4 |

- 組間寫到同一路徑的情況，在 11-12 加了 `owns` 規則後歸零。
- S3 要盯：7 份切組 plan 每一份都有要等別組的組，四成的組不能在第一波跑。

### 3. 品質有沒有下降

| 指標 | S0 | S1 | S2 | S3 | 11-02 前 | 11-02 後 | 來源 |
|---|---|---|---|---|---|---|---|
| 每任務 `Fix:` 行，中位數／p75 | 2／5 | 2／4 | 2／4 | 2／2 | 2／5（n=108） | 2／3（n=33） | 各 plan 的 `progress.md` |
| feat 後 24 小時內同檔被 fix | 68% | 71% | 67% | 60%* | 70% | 66% | `scratch/r7-q.js` |
| feat 後 72 小時內同檔被 fix | 82% | 82% | 75% | 60%* | 82% | 73% | 同上 |
| fix 數 ÷ feat 數 | 1.13 | 1.04 | 1.37 | 1.00 | 1.09 | 1.31 | git log |
| fix 佔全部 commit | 19.5% | 22.6% | 21.5% | 13.1% | 20.8% | 19.9% | git log |
| revert | 4 | 0 | 0 | 0 | 4 | 0 | git log |
| implementer 回報非成功 | 5% | 5% | 4% | 8% | 5% | 6% | R5b |
| reviewer 回「乾淨」 | 31% | 35% | 19% | 16% | 33% | 18% | R5b |
| 判決被取代 | 0/19 | 0/50 | 0/70 | 1/18 | 0/69 | 1/88 | frontmatter `superseded_by:` |
| land 時 suite 紅（records 條目） | 無紀錄 | 1/73 | 6/71 | 2/18 | — | — | `docs/90-agent/records/` |

\* S3 只有 3.2 天，72 小時視窗被截斷。

- 落地後的結果指標持平或略好：fix 跟進率下降、Fix 行不變、revert 歸零。
- 測試沒有被削薄：test 呼叫數 6,167（11-02）→ 8,629（現在）。
- 兩個變差但無法歸因的訊號：
  - reviewer 回「乾淨」的比例掉了一半。同期 reviewer 的回報格式從條列改成編號，分類規則吃到的格式不同；後段只有 137 個 reviewer，來自 7 個 session。
  - suite 紅燈 1 → 6 → 2 筆。`docs/90-agent/reports/2026-10-16-inflight-4-6-8.md` 量過，多份 suite 同時跑本來就會因 CPU 搶用而紅，所以不能直接算成品質下降。
- registry 裡 `picked` 為空的 gate 筆數，每任務 0.7 → 2.2 → 3.1 → 3.4。reader 沒能確認空值代表「被拒」還是「重畫」，我不當成品質訊號。
- reviewer 退回數、verify 缺陷數、gate 被拒數在 registry 沒有欄位，沒量到。

### 4. 成本升還是降

**每任務（R6b，registry 300 件，中位數／p75）**

| 指標 | S0 | S1 | S2 | S3 | 11-02 前 | 11-02 後 |
|---|---|---|---|---|---|---|
| USD／任務 | 14.0／24.0 | 17.5／27.4 | 22.3／33.4 | 19.2／51.5 | 15.0／24.9 | 21.6／35.9 |
| USD／任務（只算有 land 的） | 15.4／26.2 | 21.4／36.6 | 25.1／37.3 | 32.9／51.5 | 18.2／29.2 | 25.1／41.6 |
| agent 數／任務 | 25／43 | 28／48 | 35／54 | 29／72 | 26／46 | 34／59 |
| 牆鐘分鐘 | 104／246 | 157／274 | 152／324 | 159／657 | 123／264 | 152／364 |
| 活躍分鐘（扣掉等人回 gate） | 77／157 | 111／175 | 124／288 | 153／291 | 88／164 | 133／288 |

- 以 10-18 為切點：USD 14.0／24.0 → 19.2／30.7（+37%）。
- 相鄰兩段 S1 → S2：+27%。

**每站 USD 中位數（R6b）**

| 站 | S0 | S1 | S2 | S3 |
|---|---|---|---|---|
| survey | 1.4 | 1.9 | 5.7 | 8.5 |
| design | 1.3 | 3.6 | 1.8 | 1.5 |
| plan | 3.7 | 3.6 | 3.5 | 14.2 |
| build | 5.1 | 7.5 | 6.6 | 10.7 |
| verify | 2.6 | 2.3 | 1.4 | 2.5 |
| audit | 1.3 | 2.8 | 1.0 | 0.6 |
| land | 1.4 | 2.3 | 2.9 | 3.3 |

- 跨 11-02 漲最多的是 survey（1.9 → 5.7）。這一站有 judge（跑在最貴的模型上）和它派的 reader。`docs/90-agent/judgements/2026-11-11-recent-quota-burn.md:79-80` 已量到判決從每天 3.6 份升到 12.5 份，方向一致。
- build 跨 11-02 沒漲（7.5 → 6.6），verify 與 audit 略降。
- plan 站在 S3 跳到 14.2，見第 6 節。

**主對話與 subagent 分開（R4，有派 subagent 的 session，中位數）**

| 指標 | S0 | S1 | S2 | S3 | 11-02 前 | 11-02 後 |
|---|---|---|---|---|---|---|
| n | 39 | 62 | 8 | 5 | 101 | 13 |
| 總 USD | 14.2 | 18.2 | 20.9 | 42.0 | 18.0 | 21.3 |
| 主對話 USD | 10.7 | 11.2 | 8.1 | 9.9 | 10.9 | 9.9 |
| subagent USD | 2.2 | 8.4 | 13.3 | 27.4 | 5.8 | 16.2 |
| 每個 agent 的 USD | .11 | .24 | .29 | .54 | .19 | .31 |
| 主對話 cache read 佔 USD | 54% | 56% | 48% | 57% | 56% | 51% |
| subagent cache read 佔 USD | 19% | 24% | 21% | 16% | 22% | 18% |

- 兩路獨立量測的後段中位數吻合：registry $21.6，transcript $21.3。
- 我重跑 `node scripts/usage-compare.js --before 2026-10-18..2026-11-01 --after 2026-11-02..2026-11-15`：subagent 佔花費 53% → 71%，1 小時 cache 寫入佔 19% → 10%。它的 session 數（575／142）含大量極小的 session，所以每 session 中位數不能拿來比。
- cache read 佔全部 USD（R8 自算）：44% → 37% → 34% → 31%，11-02 前後是 39% → 33%。基準 `docs/90-agent/judgements/2026-11-03-cache-read-quota.md:68` 是 34.4%（主對話 47.6%、subagent 24.1%）。佔比下降是因為花費移到 subagent，而 subagent 的錢主要花在 cache 寫入與 output。以 token 算，主對話 cache read 一直是 98–99%。
- 平行派出的 reader 本身很便宜（每個 $0.08–0.14）。每個 agent 變貴主要是模型組合變了：implementer 中位數 $.07 → $.29，reviewer $.07 → $.17。

**粗算（我自己的算術，兩個樣本的中位數相除，只當方向參考）**

- 每個 plan task：$15.0 ÷ 5 = $3.0 → $21.6 ÷ 7 = $3.1。
- 每活躍分鐘：$0.17 → $0.16。
- 也就是每件任務貴了四成，但任務也大了四成，單位成本大致持平。

### 5. 時間

- 單次派工層級確實省時間：加速比 1.57 → 1.81，每個 session 省下的分鐘中位數 1.3 → 18.4。
- 任務層級沒有變短：registry 的活躍分鐘 88 → 133。transcript 那一路是 104 → 82，但後段只有 13 件，而且兩邊「活躍」的定義不同。
- `docs/90-agent/reports/2026-11-11-build-parallelism.md:8` 的結論仍成立：慢的不是平行寬度，而是等 gate 的 156.3 分鐘。

### 6. 要盯的一處（還不到選 C）

`F:/ymlab/fankeel/skills/fankeel-plan/SKILL.md:46-48`：11-12 起超過 `TASK_CAP`（3）個 task 就切組，之前是同一檔案群超過 8 個。S3 的現象：

- 64% 的 plan 被切組，41% 的組要等別組，12% 的組只有 1 個 task。
- plan 站中位數 $3.5 → $14.2。
- planner 佔 subagent 花費 20%（只有 5 個 session）。

樣本是 7 份切組 plan、23 件任務、3.2 天，而且同一天 survey 改用 opus（`91423e01a`），task 指定 opus 的比例也升高，所以現在不建議動。若持續，改法是把 `lib/planindex.js` 的 `TASK_CAP` 調回 5–8，或只在各組能同一波跑時才切。

### 7. 無法歸因的差異

- 模型：10-08 implementer 與 reader 改 haiku，10-09 reader 回 sonnet，10-15 architectural 任務用 opus high，judge 跑在 fable 上（花費佔比 4% → 19%），11-12 survey 改 opus。
- 任務大小：每份 plan 的 task 數 5 → 7，gate 數 12 → 14，agent 數 26 → 34。
- transcript 缺漏：11-02 後 90 件只有 13 件有 transcript，選樣偏差未知。
- 多 session 共用 checkout：`docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md:72-73` 記 109 個 session、11 起事件、每起重做幾分鐘，但沒有美元數，所以沒扣除。
- registry 有 23 件含未定價的模型，金額被低估。
- 每日總花費兩路對不上（registry 是 S1 $111／天 → S2 $179／天；transcript 因缺漏反而下降），所以不拿每日總額下結論。

### 8. 抽查結果

- R1：`git show -s` 確認三個切點的時刻；`.fankeel/profile.json:22` 是 `"dispatch.inflight": "unlimited"`。不符：reader 說專案值首見於 `16c37fc00`，該 commit 標題是 "docs: session shelf decision, stale 22.5 and registry lines"，reader 沒開 diff，所以「哪個 commit 設的」未證實；日期 11-02 與使用者記憶一致。
- R2：`docs/90-agent/reports/2026-10-16-inflight-4-6-8.md:28-30` 相符（167／137／118 秒，$0.412／$0.387／$0.355）。
- R3：`docs/90-agent/judgements/2026-11-11-recent-quota-burn.md:79,82` 相符。
- R4：`lib/prices.js:46` 是 opus-5-5 那列，相符；transcript 166 份相符。腳本沒存檔。
- R5a：三份 `meta.json` 都有 `toolUseId`、`parentAgentId`、`spawnDepth`，連結方式成立。腳本沒存檔。
- R5b：重跑腳本，各表相符（S3 的 implementer 59 對 58、reviewer 69 對 68，差 1）。
- R6a：TASK_CAP 那句在 `skills/fankeel-plan/SKILL.md:46`，reader 寫 :44，差兩行；:48 相符。
- R6b：`lib/prices.js:91`、`lib/ledger.js:81` 相符；registry 590 份相符。腳本沒存檔。
- R7：commit 數現在是 5,316（reader 量時 5,313）；`docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md:9` 的 `superseded_by:` 相符，全資料夾只有這 1 份。
- R8：重跑 usage-compare，575／142 個 session、53%／71%、$4,188.90／$1,646.51，相符。

派工說明：這個環境的 Agent 工具沒有 `run_in_background` 參數，十個 reader 的回報是以交回訊息送達。reader 的寫檔多數被 guard 擋下，所以只有 `r5b-measure*.js` 與 `r7-q.js` 留在 scratch。我已把四條事實寫進 `F:/ymlab/fankeel/.fankeel/build/task-20261115T080733/context.md`。

### 9. 與舊報告對照

- `2026-10-16-inflight-4-6-8.md`：寬度 4 → 8 牆鐘省 29%、花費差在雜訊內。這次量到平行 reader 單價沒變、加速 1.6–1.8 倍，一致。
- `2026-11-08-agent-fanout-worth.md:67`：41 個 reader 只花 $3.4。這次 reader 每個 $0.08–0.14，一致。
- `2026-11-11-recent-quota-burn.md:79`：每任務 $19.2 → $20.4（+6%，10-14..27 對 11-04..11）。這次用更長的前段，是 +27% 到 +44%，方向一致，幅度取決於基準期。
- `2026-09-20-long-task-cost-composition.md:58-64`：當時 fankeel 主對話佔 57.5%，現在 subagent 佔 65–71%，主從比例已經反過來。

```chartroom
{"chartroom":1,"title":"平行化前後對照（切點 2026-11-02）","root":"main"}
{"view":"main","title":"11-02 之前 → 11-02 之後 → 判讀","dir":"LR"}
{"node":"s1","in":"main","label":"之前：reader 重疊 p75 0.06；同時 implementer 667 對撞檔 1 對；過小 implementer 28%","lane":"拆解","to":["s2"]}
{"node":"s2","in":"main","label":"之後：reader 重疊 0；78 對撞檔 0 對；過小 implementer 17%","lane":"拆解","to":["s3"]}
{"node":"s3","in":"main","label":"拆得好；11-12 後 plan 切組四成要等別組，要盯","lane":"拆解","shape":"round"}
{"node":"q1","in":"main","label":"之前：每任務 Fix 2 次；feat 後 72 小時被 fix 82%；implementer 失敗 5%","lane":"品質","to":["q2"]}
{"node":"q2","in":"main","label":"之後：Fix 2 次；72 小時被 fix 73%；失敗 6%","lane":"品質","to":["q3"]}
{"node":"q3","in":"main","label":"持平；reviewer 回乾淨 33% → 18% 無法歸因","lane":"品質","shape":"round"}
{"node":"c1","in":"main","label":"之前：每任務 $15.0；主對話 $10.9；subagent 佔 53%；活躍 88 分","lane":"成本","to":["c2"]}
{"node":"c2","in":"main","label":"之後：每任務 $21.6；主對話 $9.9；subagent 佔 71%；活躍 133 分","lane":"成本","to":["c3"]}
{"node":"c3","in":"main","label":"每任務 +44%，每個 plan task 約 $3.0 → $3.1；任務沒變短","lane":"成本","shape":"round"}
```

相關檔案：

- `F:/ymlab/fankeel/.fankeel/build/ask/1-parallel-split-quality-cost-brief.md`
- `F:/ymlab/fankeel/.fankeel/build/task-20261115T080733/scratch/r5b-measure2.js`
- `F:/ymlab/fankeel/.fankeel/build/task-20261115T080733/scratch/r5b-measure3.js`
- `F:/ymlab/fankeel/.fankeel/build/task-20261115T080733/scratch/r7-q.js`
- `F:/ymlab/fankeel/.fankeel/build/task-20261115T080733/context.md`
- `F:/ymlab/fankeel/skills/fankeel-plan/SKILL.md`
- `F:/ymlab/fankeel/lib/prices.js`
